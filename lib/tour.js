// AI 블라인드 카페 투어: 동네 질문("종로 카페 추천해 줘")에서 AI마다 한 곳씩 고른 카페를
// 어느 AI가 골랐는지 가린 채 다녀오고 점수를 매기면, 이 동네에서 내 입맛에 맞는 AI를 알려 준다.
import { SPOTS, spotByKey } from './near.js';

const SURFACE_KEYS = ['chatgpt', 'claude', 'gemini', 'google-aio', 'naver-briefing', 'naver-aitab'];
export const TOUR_LABELS = ['가', '나', '다', '라', '마', '바'];
export const TOUR_SCALE = [
  { v: 3, label: '또 갈래요' },
  { v: 2, label: '괜찮았어요' },
  { v: 1, label: '아쉬웠어요' },
];

/** 문자열 → 32비트 시드 (같은 동네·같은 주차면 같은 순서) */
function hash(s) {
  let h = 2166136261;
  for (const ch of String(s)) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return h >>> 0;
}
function shuffle(arr, seed) {
  const a = [...arr];
  let x = hash(seed) || 1;
  for (let i = a.length - 1; i > 0; i--) {
    x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0;
    const j = x % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** "종로 카페 추천해 줘" → "종로" */
export const regionWord = (text) => String(text ?? '').split(' ')[0];

export const kakaoSearchLink = (region, name) => `https://map.kakao.com/link/search/${encodeURIComponent(`${region} ${name}`)}`;

/**
 * AI마다 그 AI의 대표 가게 하나: 그 AI만 부른 곳 → 많이 부른 곳 → 다른 AI가 적게 부른 곳 순.
 * 후보가 적은 AI부터 골라 여섯 곳이 겹치지 않게 한다. 부른 가게가 하나도 없는 AI는 빠진다.
 * @returns { region, question, week, stops:[{label, surface, shop, ais, mentions, trials}] } | null
 */
export function buildTour(regional, surfaces, { seed = '' } = {}) {
  if (!regional?.shops?.length) return null;
  const shops = regional.shops.map((s) => ({ ...s, ais: surfaces.filter((k) => s.m[k] > 0) })).filter((s) => s.ais.length);
  const cands = Object.fromEntries(surfaces.map((k) => [k, shops
    .filter((s) => s.m[k] > 0)
    .sort((a, b) => (a.ais.length === 1 ? 0 : 1) - (b.ais.length === 1 ? 0 : 1) || b.m[k] - a.m[k] || a.ais.length - b.ais.length || a.name.localeCompare(b.name, 'ko'))]));
  const used = new Set();
  const picks = [];
  for (const k of [...surfaces].sort((a, b) => cands[a].length - cands[b].length || surfaces.indexOf(a) - surfaces.indexOf(b))) {
    const shop = cands[k].find((s) => !used.has(s.id));
    if (!shop) continue;
    used.add(shop.id);
    picks.push({ surface: k, shop, ais: shop.ais, mentions: shop.m[k], trials: regional.trials?.[k] ?? null });
  }
  if (picks.length < 2) return null;
  const stops = shuffle(picks, `${seed}:${regional.slug}`).map((p, i) => ({ label: TOUR_LABELS[i], ...p }));
  return { region: regionWord(regional.text), question: { text: regional.text, url: regional.url }, week: regional.week, window: regional.window, stops };
}

/** 공유 주소의 점수 문자열 "320130" → [3,2,0,1,3,0]. 길이·글자가 틀리면 null */
export function parseRatings(str, n) {
  if (typeof str !== 'string' || str.length !== n || !/^[0-3]+$/.test(str)) return null;
  return [...str].map(Number);
}
export const encodeRatings = (ratings) => ratings.map((r) => (r >= 0 && r <= 3 ? r : 0)).join('');

/**
 * 점수(0 = 안 가 봄)로 AI 순위. AI 점수 = 그 AI가 부른 가게 중 다녀온 곳의 평균 점수.
 * 두 곳 이상 다녀와야 결과를 낸다.
 * @returns { status:'ok'|'need-more', visited, need, order:[{surface, avg, n, own}], best:[surface...] }
 */
export function tourResult(tour, ratings) {
  const visited = tour.stops.filter((_, i) => ratings[i] > 0).length;
  if (visited < 2) return { status: 'need-more', visited, need: 2 - visited };
  const by = {};
  tour.stops.forEach((st, i) => {
    const r = ratings[i];
    if (!(r > 0)) return;
    for (const k of st.ais) (by[k] ??= []).push(r);
  });
  const order = tour.stops.map((st) => st.surface).map((k) => {
    const rs = by[k] ?? [];
    const own = ratings[tour.stops.findIndex((st) => st.surface === k)] ?? 0;
    return { surface: k, n: rs.length, avg: rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : 0, own };
  }).filter((x) => x.n > 0).sort((a, b) => b.avg - a.avg || b.own - a.own || b.n - a.n);
  const top = order[0];
  const best = order.filter((x) => x.avg === top.avg && x.own === top.own).map((x) => x.surface);
  return { status: 'ok', visited, order, best };
}

/**
 * 같은 카페 여섯 곳에 매긴 두 사람의 점수 비교. 둘 다 다녀온 곳만 견준다.
 * @returns { both, same, rows:[{label, name, mine, friend}], mineBest, friendBest, common } common = 둘 모두의 입맛에 맞는 AI
 */
export function compareTours(tour, mine, friend) {
  const rows = tour.stops.map((st, i) => ({ label: st.label, name: st.shop.name, mine: mine[i], friend: friend[i] })).filter((x) => x.mine > 0 && x.friend > 0);
  const a = tourResult(tour, mine);
  const b = tourResult(tour, friend);
  const mineBest = a.status === 'ok' ? a.best : [];
  const friendBest = b.status === 'ok' ? b.best : [];
  return { both: rows.length, same: rows.filter((x) => x.mine === x.friend).length, rows, mineBest, friendBest, common: mineBest.filter((k) => friendBest.includes(k)) };
}

/** 공유 주소의 주차 "20261220". 투어 카페는 매주 바뀌므로 다른 주의 점수는 이번 주 카페에 붙이지 않는다 */
export const weekToken = (week) => String(week ?? '').replace(/[^0-9]/g, '');

/** 아직 안 간 카페 중 하나를 뽑는다. 방금 뽑은 곳은 다른 후보가 있으면 피한다. 다 갔으면 -1 */
export function drawStop(ratings, last = -1, rand = Math.random) {
  const left = ratings.map((r, i) => (r > 0 ? -1 : i)).filter((i) => i >= 0);
  const pool = left.length > 1 ? left.filter((i) => i !== last) : left;
  return pool.length ? pool[Math.floor(rand() * pool.length)] : -1;
}

/** 측정 주(일요일) 다음 주 월요일 = 카페가 새로 뽑히는 날. "12월 28일" */
export function nextDrawDate(week) {
  const d = new Date(`${week}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return '';
  d.setUTCDate(d.getUTCDate() + 8);
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`;
}

const LOG_KEY = 'tour-log';
/** 이름표를 연 투어만 남긴 기록 { "주:동네": { region, cafes:[{ ais:[surface], r }] } }. 깨졌으면 빈 기록 */
export function readTourLog(store = globalThis.localStorage) {
  try {
    const v = JSON.parse(store.getItem(LOG_KEY) ?? '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch { return {}; }
}
export function writeTourLog(id, tour, ratings, store = globalThis.localStorage) {
  const log = readTourLog(store);
  if (tour) log[id] = { region: tour.region, ...(tour.visit && { visit: tour.visit }), cafes: tour.stops.map((st, i) => ({ ais: st.ais, r: ratings[i] })).filter((x) => x.r > 0) };
  else delete log[id];
  try { store.setItem(LOG_KEY, JSON.stringify(log)); } catch { /* 저장소를 못 쓰면 이번 화면에서만 */ }
}
/** 기록 전체의 AI별 평균. 평균이 같으면 더 많이 가 본 AI가 앞 */
/** 한두 곳으로는 잘 맞는 AI를 말하지 않는다. 이만큼 다녀오고 평균이 혼자 앞설 때만 best를 준다 */
export const TALLY_MIN = 3;
export function tallyTourLog(log) {
  const entries = Object.values(log).filter((e) => Array.isArray(e?.cafes));
  const by = {};
  let cafes = 0;
  for (const e of entries) for (const c of e.cafes) {
    if (!(c?.r >= 1 && c.r <= 3) || !Array.isArray(c.ais)) continue;
    cafes += 1;
    for (const k of c.ais) if (SURFACE_KEYS.includes(k)) (by[k] ??= []).push(c.r);
  }
  const order = Object.entries(by).map(([surface, rs]) => ({ surface, n: rs.length, avg: rs.reduce((a, b) => a + b, 0) / rs.length })).sort((a, b) => b.avg - a.avg || b.n - a.n);
  const best = cafes >= TALLY_MIN && order.length > 1 && order[0].avg >= 2 && order[0].avg > order[1].avg ? order[0].surface : null;
  return { best, tours: entries.length, regions: new Set(entries.map((e) => e.region)).size, cafes: order.length ? cafes : 0, order };
}

/** 투어가 있는 동네 */
export function tourSpots(regionals) {
  return SPOTS.filter((s) => regionals?.[s.key]);
}
export { spotByKey };

const SURFACE_PAIRS_SAME_COMPANY = [['naver-briefing', 'naver-aitab'], ['gemini', 'google-aio']];

/**
 * 13개 동네 질문을 합쳐 이 서비스만 계산하는 사실:
 * AI 6곳이 모두 부른 카페, 같은 회사 AI끼리 겹치는 비율, AI마다 혼자만 부른 비율, 1순위 카페가 전부 다른 동네.
 */
export function regionalFacts(regionals, surfaces) {
  let total = 0;
  const all = [];
  const named = {}; const solo = {};
  const pair = SURFACE_PAIRS_SAME_COMPANY.filter(([a, b]) => surfaces.includes(a) && surfaces.includes(b)).map(([a, b]) => ({ a, b, both: 0, either: 0 }));
  const allTopsDiffer = [];
  const always = [];
  for (const spot of SPOTS) {
    const r = regionals?.[spot.key];
    if (!r?.shops?.length) continue;
    const shops = r.shops.map((s) => ({ ...s, ais: surfaces.filter((k) => s.m[k] > 0) })).filter((s) => s.ais.length);
    total += shops.length;
    for (const s of shops) {
      if (s.ais.length === surfaces.length) all.push({ spot, region: regionWord(r.text), name: s.name, url: s.url });
      const only = s.ais.length === 1 ? s.ais[0] : null;
      if (only && r.trials?.[only] >= 2 && s.m[only] === r.trials[only]) always.push({ region: regionWord(r.text), name: s.name, url: s.url, surface: only, times: s.m[only] });
      for (const k of s.ais) { named[k] = (named[k] ?? 0) + 1; if (s.ais.length === 1) solo[k] = (solo[k] ?? 0) + 1; }
      for (const p of pair) { const x = s.m[p.a] > 0; const y = s.m[p.b] > 0; if (x && y) p.both += 1; if (x || y) p.either += 1; }
    }
    const tops = surfaces.map((k) => shops.filter((s) => s.m[k] > 0).sort((a, b) => b.m[k] - a.m[k])[0]?.id).filter(Boolean);
    if (tops.length === surfaces.length && new Set(tops).size === tops.length) allTopsDiffer.push({ spot, region: regionWord(r.text), url: r.url });
  }
  const soloShare = surfaces.filter((k) => named[k]).map((k) => ({ surface: k, named: named[k], solo: solo[k] ?? 0, share: (solo[k] ?? 0) / named[k] })).sort((a, b) => b.share - a.share);
  return { total, all, pairs: pair.map((p) => ({ ...p, share: p.either ? p.both / p.either : 0 })), soloShare, allTopsDiffer, always };
}

/**
 * 두 사람이 서로 다른 AI에게 같은 동네 카페를 묻고, 나온 이름 가운데 하나씩 고르면 같은 카페일 확률.
 * 자주 부른 카페일수록 고를 가능성이 크다고 보고(언급 수 비례), AI 두 곳씩 모든 짝의 평균을 낸다. 전체 값은 동네 평균.
 */
export function samePick(regionals, surfaces) {
  const rows = [];
  for (const [spot, r] of Object.entries(regionals ?? {})) {
    const sum = Object.fromEntries(surfaces.map((k) => [k, (r?.shops ?? []).reduce((n, s) => n + (s.m[k] ?? 0), 0)]));
    const ps = [];
    surfaces.forEach((a, i) => surfaces.slice(i + 1).forEach((b) => {
      if (sum[a] && sum[b]) ps.push(r.shops.reduce((n, s) => n + (s.m[a] ?? 0) * (s.m[b] ?? 0), 0) / (sum[a] * sum[b]));
    }));
    if (ps.length) rows.push({ spot, region: regionWord(r.text), text: r.text, url: r.url, p: ps.reduce((x, y) => x + y, 0) / ps.length });
  }
  rows.sort((a, b) => a.p - b.p);
  return { mean: rows.length ? rows.reduce((n, x) => n + x.p, 0) / rows.length : null, rows };
}
export const pct1 = (p) => `${(p * 100).toFixed(1)}%`;
