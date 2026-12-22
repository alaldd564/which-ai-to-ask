// AI가 부른 동네 카페의 위치를 OpenStreetMap(Overpass API)에서 찾아 data/cafe-places.json 에 저장한다 (걷기 /walk 용).
// 키가 필요 없는 공개 API. 지도 데이터 © OpenStreetMap 기여자 (ODbL). 실패한 동네는 이전 값을 유지한다.
// 실행: node scripts/fetch-cafe-places.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { SPOTS, OVERPASS_ENDPOINTS } from '../lib/near.js';
import { matchPlaces } from '../lib/walk.js';

const OUT = new URL('../data/cafe-places.json', import.meta.url);
const RADIUS = 3000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { regional = {} } = JSON.parse(await readFile(new URL('../data/genrank.json', import.meta.url), 'utf8'));
let prev = { spots: {} };
try { prev = JSON.parse(await readFile(OUT, 'utf8')); } catch { /* 처음 */ }

const query = (s) => `[out:json][timeout:40];(nwr["amenity"~"^(cafe|restaurant|ice_cream)$"]["name"](around:${RADIUS},${s.lat},${s.lon});nwr["shop"~"^(bakery|coffee|tea|confectionery|pastry)$"]["name"](around:${RADIUS},${s.lat},${s.lon}););out center tags;`;

async function places(s, i) {
  for (let t = 0; t < 8; t += 1) {
    const ep = OVERPASS_ENDPOINTS[(i + t) % OVERPASS_ENDPOINTS.length];
    try {
      const res = await fetch(ep, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'which-ai-to-ask (static site build)' },
        body: new URLSearchParams({ data: query(s) }), signal: AbortSignal.timeout(30000),
      });
      const text = await res.text();
      if (!res.ok || !text.trimStart().startsWith('{')) throw new Error(`HTTP ${res.status}`);
      return JSON.parse(text).elements.map((e) => ({ n: e.tags.name, ko: e.tags['name:ko'], en: e.tags['name:en'], la: e.lat ?? e.center?.lat, lo: e.lon ?? e.center?.lon }));
    } catch (e) { console.warn(`  ${s.key} @ ${new URL(ep).host}: ${e.message}`); }
    await sleep(1500 * (t + 1));
  }
  return null;
}

const spots = { ...prev.spots };
const todo = [...SPOTS.entries()].filter(([, s]) => regional[s.key]);
let ok = 0;
await Promise.all([0, 1, 2].map(async () => {
  while (todo.length) {
    const [i, s] = todo.shift();
    const got = await places(s, i);
    if (got?.length) { spots[s.key] = matchPlaces(regional[s.key].shops, got); ok += 1; console.log(`${s.key}: 지도 ${got.length}곳 → ${spots[s.key].length}/${regional[s.key].shops.length}곳 위치 확인`); }
    else console.warn(`${s.key}: 실패, 이전 값 유지`);
    await sleep(800);
  }
}));
if (ok) {
  const sorted = Object.fromEntries(SPOTS.filter((s) => spots[s.key]).map((s) => [s.key, spots[s.key]]));
  if (JSON.stringify(sorted) === JSON.stringify(prev.spots)) console.log('바뀐 위치 없음');
  else await writeFile(OUT, `${JSON.stringify({ fetchedAt: new Date().toISOString(), radius: RADIUS, source: 'OpenStreetMap (Overpass API), ODbL', spots: sorted })}\n`);
} else process.exitCode = 1;
