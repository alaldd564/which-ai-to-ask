import { checkAnswer } from './check.js';

/**
 * 내 주변: 휴대폰 위치(또는 고른 동네) 반경 안의 실제 카페·은행 매장(OpenStreetMap)을
 * GenRank.com이 측정한 AI별 브랜드 언급과 겹쳐 본다.
 *  - AI마다 단골 브랜드(그 AI가 가장 자주 꺼내는 3개)의 매장이 이 동네에 몇 곳인지 (AI마다 보이는 동네가 다름)
 *  - 그 AI가 가장 자주 꺼내는 브랜드의 가장 가까운 매장까지 거리
 *  - AI가 자주 꺼내는 브랜드 10개 밖의 동네 가게
 * 지도 데이터 © OpenStreetMap 기여자 (ODbL). GenRank.com 데이터는 data/genrank.json 에서.
 */

export const NEAR_RADIUS = 500;
/** AI마다 "단골 브랜드"로 보는 개수 */
export const TOP_N = 3;

export const NEAR_KINDS = {
  cafe: { key: 'cafe', category: 'places-cafes', label: '카페', unit: '곳', tag: '["amenity"="cafe"]', ask: '{spot} 근처 카페 추천해 줘' },
  bank: { key: 'bank', category: 'services-financial-banks', label: '은행', unit: '곳', tag: '["amenity"="bank"]', ask: '{spot} 근처 은행 어디가 좋아?' },
};

/** GenRank.com 이름과 지도 이름이 다른 브랜드의 별칭 (지도 → GenRank 이름) */
export const MAP_ALIAS = {
  // 지도에는 공식 이름 "메가MGC커피"로 많이 올라 있다. GenRank.com에는 '메가커피'와 '메가엠지씨커피'가 따로 있어,
  // 언급이 더 많은 '메가커피'로 맞춘다 (흔히 부르는 이름)
  메가커피: ['메가MGC커피', '메가엠지씨커피', '메가엠지씨', 'MEGA MGC COFFEE', 'MEGA COFFEE'],
  투썸플레이스: ['A TWOSOME PLACE', 'twosome'],
  스타벅스: ['Starbucks'],
  이디야: ['EDIYA'],
  빽다방: ['PAIK\'S COFFEE'],
  컴포즈커피: ['COMPOSE COFFEE'],
  더벤티: ['THE VENTI'],
  KB국민은행: ['국민은행', 'KB Kookmin'],
  NH농협은행: ['농협은행'],
  IBK기업은행: ['기업은행'],
  하나은행: ['KEB하나', 'Hana Bank'],
  신한은행: ['Shinhan Bank'],
  우리은행: ['Woori Bank'],
};

/** 미리 만들어 둔 동네 (정적 페이지 /near/{key}/). region = GenRank.com 지역 질문 "○○ 카페 추천해 줘"의 지역 키 */
export const SPOTS = [
  { key: 'gangnam', name: '강남역', area: '서울 강남구', lat: 37.4979, lon: 127.0276, region: 'seoul-gangnam' },
  { key: 'hongdae', name: '홍대입구역', area: '서울 마포구', lat: 37.5572, lon: 126.9245, region: 'seoul-mapo' },
  { key: 'seongsu', name: '성수역', area: '서울 성동구', lat: 37.5446, lon: 127.0559, region: 'seoul-seongdong' },
  { key: 'yeouido', name: '여의도역', area: '서울 영등포구', lat: 37.5216, lon: 126.9243, region: 'seoul-yeongdeungpo' },
  { key: 'gwanghwamun', name: '광화문역', area: '서울 종로구', lat: 37.5710, lon: 126.9768, region: 'seoul-jongno' },
  { key: 'jamsil', name: '잠실역', area: '서울 송파구', lat: 37.5133, lon: 127.1001, region: 'seoul-songpa' },
  { key: 'sinchon', name: '신촌역', area: '서울 서대문구', lat: 37.5552, lon: 126.9369, region: 'seoul-seodaemun' },
  { key: 'pangyo', name: '판교역', area: '경기 성남시', lat: 37.3948, lon: 127.1112, region: 'gg-bundang' },
  { key: 'seomyeon', name: '서면역', area: '부산 부산진구', lat: 35.1578, lon: 129.0600, region: 'busan-seomyeon' },
  { key: 'dongseongro', name: '동성로', area: '대구 중구', lat: 35.8690, lon: 128.5960, region: 'daegu' },
  { key: 'daejeon-city-hall', name: '대전 시청역', area: '대전 서구', lat: 36.3507, lon: 127.3870, region: 'daejeon-dunsan' },
  { key: 'geumnamro', name: '금남로4가역', area: '광주 동구', lat: 35.1490, lon: 126.9180, region: 'gwangju' },
  { key: 'jeju-city-hall', name: '제주시청', area: '제주 제주시', lat: 33.4996, lon: 126.5312, region: 'jeju' },
];
/** AI에게 넘길 질문 */
export const nearPrompt = (kind, spot) => (NEAR_KINDS[kind.key]?.ask ?? '{spot} 근처 추천해 줘').replace('{spot}', spot);
export const spotByKey = (k) => SPOTS.find((s) => s.key === k) ?? null;

/** Overpass API 질의 (반경 r m 안의 카페·은행, 건물로 그린 곳은 중심점) */
export function overpassQuery(lat, lon, r = NEAR_RADIUS) {
  const parts = Object.values(NEAR_KINDS).map((k) => `nwr${k.tag}(around:${r},${lat},${lon});`).join('');
  return `[out:json][timeout:20];(${parts});out center tags;`;
}
export const OVERPASS_ENDPOINTS = ['https://overpass.openstreetmap.fr/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];

/** Overpass 응답 → 가벼운 장소 목록 [{ n: 이름, k: 'cafe'|'bank', la, lo }] */
export function parseOverpass(json) {
  const seen = new Set();
  const out = [];
  for (const e of json?.elements ?? []) {
    const t = e.tags ?? {};
    const k = Object.values(NEAR_KINDS).find((x) => t.amenity === x.key)?.key;
    const la = e.lat ?? e.center?.lat;
    const lo = e.lon ?? e.center?.lon;
    if (!k || la == null || lo == null) continue;
    const n = [t['name:ko'] ?? t.name, t.brand && !(t.name ?? '').includes(t.brand) ? t.brand : null].filter(Boolean).join(' ').trim();
    const id = `${k}:${n}:${la.toFixed(4)}:${lo.toFixed(4)}`;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ n, k, la: +la.toFixed(5), lo: +lo.toFixed(5) });
  }
  return out;
}

/** 두 점 사이 거리(m) */
export function distance(a, b) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLa = rad(b.lat - a.lat);
  const dLo = rad(b.lon - a.lon);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function withAlias(category) {
  return { ...category, pool: category.pool.map((b) => ({ ...b, alias: [...b.alias, ...(MAP_ALIAS[b.label] ?? [])] })) };
}

/**
 * 장소 목록 + 점검 색인 → 종류별 결과
 * @returns { center, kinds:[{ kind, category, total, branded:[{place, brand, dist}], local:[{place, dist}],
 *   bySurface:[{ surface, top:[brand], regular, visible, share, favorite:{brand, place, dist, n}|null }], best, worst, brandCounts:[{brand, count, nearest}] }] }
 */
export function buildNear(index, places, center, { regional = null } = {}) {
  const kinds = [];
  for (const kind of Object.values(NEAR_KINDS)) {
    const raw = index.categories.find((c) => c.key === kind.category);
    if (!raw) continue;
    const category = withAlias(raw);
    const here = places.filter((p) => p.k === kind.key && p.n)
      .map((p) => ({ place: p, dist: Math.round(distance(center, { lat: p.la, lon: p.lo })) }))
      .sort((a, b) => a.dist - b.dist);
    const branded = [];
    const local = [];
    for (const h of here) {
      const r = checkAnswer({ ...index, categories: [category] }, h.place.n, { categoryKey: category.key });
      const brand = r.status === 'ok' ? r.found[0] : null;
      if (brand) branded.push({ ...h, brand });
      else local.push(h);
    }
    const counts = new Map();
    for (const b of branded) {
      const c = counts.get(b.brand.id) ?? { brand: b.brand, count: 0, nearest: b };
      c.count += 1;
      counts.set(b.brand.id, c);
    }
    const brandCounts = [...counts.values()].sort((a, b) => b.count - a.count || a.nearest.dist - b.nearest.dist);
    const total = (b) => b.m.reduce((x, y) => x + y, 0);
    const bySurface = index.surfaces.map((s, i) => {
      // 이 AI의 단골 브랜드: 이 카테고리 답에서 가장 자주 꺼낸 3위까지
      // 3위와 같은 횟수인 브랜드는 함께 넣는다 (임의로 자르지 않게)
      const ranked = [...category.pool].filter((b) => b.m[i] > 0)
        .sort((a, b) => b.m[i] - a.m[i] || total(b) - total(a) || category.pool.indexOf(a) - category.pool.indexOf(b));
      const cut = ranked[TOP_N - 1]?.m[i] ?? 0;
      const top = ranked.filter((b, j) => j < TOP_N || b.m[i] === cut);
      const topIds = new Set(top.map((b) => b.id));
      const regular = branded.filter((b) => topIds.has(b.brand.id));
      const visible = branded.filter((b) => b.brand.m[i] > 0).length;
      const fav = top.map((b) => counts.get(b.id)).find(Boolean);
      return {
        surface: s, top: top.map((b) => ({ id: b.id, label: b.label, url: b.url, path: b.path, n: b.m[i] })),
        regular: regular.length, visible, share: here.length ? regular.length / here.length : 0,
        favorite: fav ? { brand: fav.brand, place: fav.nearest.place, dist: fav.nearest.dist, n: fav.brand.m[i] } : null,
      };
    });
    const sorted = [...bySurface].sort((a, b) => b.regular - a.regular);
    kinds.push({
      regional: kind.key === 'cafe' && regional ? regionalNear(regional, here.map((h) => h.place), center, index.surfaces, category) : null,
      kind: { key: kind.key, label: kind.label, category: kind.category }, category, total: here.length, branded, local, brandCounts, bySurface,
      best: sorted[0], worst: sorted[sorted.length - 1],
      // 이 동네에 지점이 없는데 AI들이 가장 자주 꺼내는 브랜드 (예: 인터넷은행)
      absentTop: [...category.pool].sort((a, b) => b.m.reduce((x, y) => x + y, 0) - a.m.reduce((x, y) => x + y, 0))
        .filter((b) => !counts.has(b.id)).slice(0, 2),
    });
  }
  return { center, kinds };
}

const sq = (s) => String(s ?? '').toLowerCase().normalize('NFC').replace(/[\s·.,'"()\[\]\-_/&]+/g, '');

/**
 * 동네 질문(예: "종로 카페 추천해 줘")에서 AI들이 부른 가게를 지도 위 매장과 맞춘다.
 * 지도 이름이 가게 이름을 품거나(스타벅스 종로R점 ⊃ 스타벅스 종로R점), 가게 이름이 지도 이름을 품되
 * 지도 이름이 브랜드 이름만 있는 경우(그냥 "스타벅스")는 맞추지 않는다.
 * @returns { question:{text,url,week,window}, trials, total, shared, shops:[{...shop, ais, place, dist}], bySurface:[{surface, named, solo, near, shops}] }
 */
export function regionalNear(regional, places, center, surfaces, category = null) {
  if (!regional?.shops?.length) return null;
  const generic = new Set(['카페', '커피', 'cafe', 'coffee', ...(category?.pool ?? []).flatMap((b) => b.alias.map(sq))]);
  const cafes = places.map((p) => ({ p, b: sq(p.n) })).filter((x) => x.b.length >= 2);
  const shops = regional.shops.map((s) => {
    const names = [s.name, ...(s.aka ?? [])].map(sq);
    let best = null;
    for (const c of cafes) {
      const ok = names.some((a) => (a.length >= 2 && c.b.includes(a)) || (c.b.length >= 3 && !generic.has(c.b) && a.includes(c.b)));
      if (!ok) continue;
      const d = Math.round(distance(center, { lat: c.p.la, lon: c.p.lo }));
      if (!best || d < best.dist) best = { place: c.p, dist: d };
    }
    const ais = surfaces.filter((k) => s.m[k] > 0);
    return { ...s, ais, place: best?.place ?? null, dist: best?.dist ?? null };
  }).filter((s) => s.ais.length);
  const bySurface = surfaces.map((k) => {
    const mine = shops.filter((s) => s.m[k] > 0).sort((a, b) => b.m[k] - a.m[k] || b.ais.length - a.ais.length);
    return { surface: k, named: mine.length, solo: mine.filter((s) => s.ais.length === 1).length, near: mine.filter((s) => s.place).length, shops: mine };
  });
  return {
    question: { text: regional.text, url: regional.url, week: regional.week, window: regional.window },
    trials: regional.trials, total: shops.length, shared: shops.filter((s) => s.ais.length >= 2).length, shops, bySurface,
  };
}

/** 동네 질문 합계: AI들이 부른 가게 가운데 한 AI만 부른 곳이 얼마나 되나 */
export function regionalSummary(regionals, surfaces) {
  const sum = { questions: 0, total: 0, shared: 0, solo: 0, bySurface: Object.fromEntries(surfaces.map((k) => [k, 0])) };
  for (const spot of SPOTS) {
    const r = regionals?.[spot.key];
    if (!r) continue;
    const near = regionalNear(r, [], { lat: spot.lat, lon: spot.lon }, surfaces);
    if (!near) continue;
    sum.questions += 1; sum.total += near.total; sum.shared += near.shared; sum.solo += near.total - near.shared;
    for (const x of near.bySurface) sum.bySurface[x.surface] += x.named;
  }
  return sum;
}

/** 지금 있는 곳에서 가장 가까운 미리 본 동네(4km 안)의 동네 질문 */
export function nearestRegional(regionals, center, maxDist = 4000) {
  let best = null;
  for (const s of SPOTS) {
    if (!regionals?.[s.key]) continue;
    const d = distance(center, s);
    if (d <= maxDist && (!best || d < best.d)) best = { spot: s, d };
  }
  return best ? regionals[best.spot.key] : null;
}

/** 미리 받아 둔 동네 전체 합계: 카페 몇 곳 중 AI 단골 브랜드 매장이 AI마다 몇 곳인지 */
export function nearSummary(index, spots, kindKey = 'cafe') {
  const sum = { spots: 0, total: 0, branded: 0, local: 0, bySurface: Object.fromEntries(index.surfaces.map((s) => [s, 0])) };
  for (const spot of SPOTS) {
    if (!spots[spot.key]) continue;
    const k = buildNear(index, spots[spot.key], spot).kinds.find((x) => x.kind.key === kindKey);
    if (!k) continue;
    sum.spots += 1; sum.total += k.total; sum.branded += k.branded.length; sum.local += k.local.length;
    for (const x of k.bySurface) sum.bySurface[x.surface] += x.regular;
  }
  sum.order = index.surfaces.slice().sort((a, b) => sum.bySurface[b] - sum.bySurface[a]);
  return sum;
}

/** 카카오맵에서 그 자리 열기 (공식 링크 형식 /link/map/이름,위도,경도) */
export const kakaoMapLink = (p) => `https://map.kakao.com/link/map/${encodeURIComponent(p.n)},${p.la},${p.lo}`;

/** 지도 그림용: 중심 기준 반경 r을 -1~1로 */
export function project(center, p, r = NEAR_RADIUS) {
  const dy = ((p.la - center.lat) * Math.PI * 6371000) / 180;
  const dx = ((p.lo - center.lon) * Math.PI * 6371000 * Math.cos((center.lat * Math.PI) / 180)) / 180;
  return { x: dx / r, y: -dy / r };
}
