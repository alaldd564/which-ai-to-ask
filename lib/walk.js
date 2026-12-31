// 어딘지 모르는 카페로 걷기: AI가 부른 카페 가운데 지도에서 위치를 찾은 곳을, 이름을 가린 채 방향과 거리만으로 안내한다.
import { distance } from './near.js';

/** 이 거리 안에 들어오면 도착. GPS 오차가 크면 그만큼 넓히되 80m를 넘기지 않는다 */
export const ARRIVE_M = 40;
/** 오차가 이보다 크면 다른 골목일 수 있어 화살표도 도착도 바꾸지 않는다 */
export const BLUR_M = 100;
export const blurred = (accuracy) => (accuracy || 0) > BLUR_M;
export const arrived = (d, accuracy = 0) => !blurred(accuracy) && d <= Math.max(ARRIVE_M, Math.min(accuracy || 0, 80));

/** 걷는 시간 어림: 직선거리 × 1.3(길이 돌아가는 만큼) ÷ 분속 70m */
export const walkMinutes = (m) => Math.max(1, Math.ceil((m * 1.3) / 70));
export const reachMeters = (min) => (min * 70) / 1.3;
export const WALK_MINUTES = [10, 20, 30];

const rad = (d) => (d * Math.PI) / 180;
/** a에서 b를 보는 방위각. 북 0, 동 90 */
export function bearing(a, b) {
  const y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat));
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon));
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}
export const dirName = (deg) => ['북', '북동', '동', '남동', '남', '남서', '서', '북서'][Math.round((((deg % 360) + 360) % 360) / 45) % 8];

/** 시간 안에 걸어갈 수 있는 카페. 이미 코앞(80m 안)인 곳은 걷는 재미가 없어 뺀다 */
export function walkable(cafes, here, minutes) {
  const max = reachMeters(minutes);
  return cafes.map((c) => ({ ...c, d: distance(here, c) })).filter((c) => c.d > 80 && c.d <= max).sort((a, b) => a.d - b.d);
}
export function nearestCafe(cafes, here) {
  return cafes.map((c) => ({ ...c, d: distance(here, c) })).sort((a, b) => a.d - b.d)[0] ?? null;
}
/** 하나 뽑기. 방금 본 곳은 다른 후보가 있으면 피한다 */
export function pickWalk(list, lastId = null, rand = Math.random) {
  const pool = list.length > 1 ? list.filter((c) => c.id !== lastId) : list;
  return pool.length ? pool[Math.floor(rand() * pool.length)] : null;
}

const clean = (s) => String(s ?? '').toLowerCase().normalize('NFC').replace(/\([^)]*\)/g, '').trim();
const squash = (s) => s.replace(/[\s·.,'"’\[\]\-_/&]+/g, '');
/** 비교용 이름들: 붙여 쓴 이름, 앞뒤 '카페'·'커피'를 뗀 이름, 끝의 지점 이름(○○점)을 뗀 이름 */
export function nameKeys(name) {
  const c = clean(name);
  const forms = [c, c.replace(/\s+\S+점$/, '')];
  const out = new Set();
  for (const f of forms) {
    const q = squash(f);
    for (const k of [q, q.replace(/^(카페|cafe)/, '').replace(/(카페|cafe|커피|coffee)$/, '')]) if (k.length >= 2) out.add(k);
  }
  return [...out];
}

/**
 * GenRank.com 가게 이름을 지도 가게와 맞춘다. 다른 곳으로 안내하면 안 되므로 이름이 똑같고, 후보가 한 곳(60m 안에 모인 것은 한 곳)일 때만.
 * @param places [{ n, ko, en, la, lo }]
 * @returns [{ id, la, lo }]
 */
export function matchPlaces(shops, places) {
  const idx = new Map();
  for (const p of places) {
    if (!Number.isFinite(p.la) || !Number.isFinite(p.lo)) continue;
    for (const k of new Set([p.n, p.ko, p.en].filter(Boolean).flatMap(nameKeys))) idx.set(k, [...(idx.get(k) ?? []), p]);
  }
  const out = [];
  for (const s of shops) {
    const exact = [s.name, ...(s.aka ?? [])].map((n) => squash(clean(n)));
    const keys = [s.name, ...(s.aka ?? [])].flatMap(nameKeys);
    const cands = [...new Set(keys.flatMap((k) => idx.get(k) ?? []))];
    const same = cands.filter((p) => exact.includes(squash(clean(p.n))));
    const use = same.length ? same : cands;
    if (!use.length) continue;
    const a = use[0];
    if (use.some((p) => distance({ lat: a.la, lon: a.lo }, { lat: p.la, lon: p.lo }) > 60)) continue;
    out.push({ id: s.id, la: +a.la.toFixed(5), lo: +a.lo.toFixed(5) });
  }
  return out;
}

/** 저장해 둔 좌표 + 이번 주 동네 질문 → 걷기에 쓰는 카페. 이번 주에 이름이 안 나온 곳은 빠지고, 두 동네에 같은 가게가 있으면 AI가 더 많이 부른 쪽 하나만 */
export function walkCafes(regionals, placesBySpot, surfaces) {
  const all = [];
  for (const [spot, r] of Object.entries(regionals ?? {})) {
    const at = new Map((placesBySpot?.[spot] ?? []).map((p) => [p.id, p]));
    for (const s of r.shops ?? []) {
      const p = at.get(s.id);
      const ais = surfaces.filter((k) => s.m[k] > 0).sort((a, b) => s.m[b] - s.m[a]);
      if (p && ais.length) all.push({ id: s.id, spot, name: s.name, url: s.url, lat: p.la, lon: p.lo, ais, times: s.m[ais[0]], trials: r.trials?.[ais[0]] ?? null });
    }
  }
  all.sort((a, b) => b.ais.length - a.ais.length);
  return all.filter((c, i) => !all.slice(0, i).some((x) => distance(x, c) < 30));
}

/** 걸어가 점수를 매긴 카페 id들 (기록 열쇠 "walk:<id>") */
export const openedWalks = (log) => Object.keys(log ?? {}).filter((k) => k.startsWith('walk:')).map((k) => k.slice(5));
/** 뽑을 후보: 아직 안 연 곳이 하나라도 있으면 그중에서만 */
export function unopenedFirst(list, opened) {
  const fresh = list.filter((c) => !opened.includes(c.id));
  return fresh.length ? fresh : list;
}
/** 카페 벽: 동네별로 묶고 많은 동네부터. 연 카페가 줄 앞에 온다 */
export function wallRows(cafes, opened) {
  const by = new Map();
  for (const c of cafes) by.set(c.region, [...(by.get(c.region) ?? []), { ...c, open: opened.includes(c.id) }]);
  return [...by].map(([region, list]) => ({ region, qurl: list[0].qurl, open: list.filter((c) => c.open).length, cafes: list.sort((a, b) => b.open - a.open) }))
    .sort((a, b) => b.cafes.length - a.cafes.length);
}

/** 걸어가 연 카페 기록, 최근 순. 이름과 날짜를 함께 저장해 두어 새 측정에서 빠진 카페도 남는다. 예전 기록(이름 없음)은 이번 주 카페에서 찾는다 */
export function visits(log, cafes = []) {
  return Object.entries(log ?? {}).filter(([k, e]) => k.startsWith('walk:') && e && typeof e === 'object').flatMap(([k, e]) => {
    const id = k.slice(5); const c = cafes.find((x) => x.id === id); const v = e.visit ?? {};
    const name = v.name ?? c?.name;
    if (!name) return [];
    const url = String(v.url ?? c?.url ?? '');
    return [{ id, name: String(name), url: url.startsWith('https://www.genrank.com/') ? url : null, region: e.region, spot: v.spot ?? c?.spot ?? null, at: Number(v.at) || 0, meet: Boolean(v.meet), r: e.cafes?.[0]?.r ?? 0, ai: e.cafes?.[0]?.ais?.[0] ?? null }];
  }).sort((a, b) => b.at - a.at);
}
/** "12월 25일" (이 휴대폰의 시간대) */
export const visitDay = (at) => { const d = new Date(at); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
