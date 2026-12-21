// 미리 만들어 둘 동네(lib/near.js SPOTS)의 카페·은행 위치를 OpenStreetMap(Overpass API)에서 받아
// data/osm-spots.json 에 저장한다. 키가 필요 없는 공개 API. 지도 데이터 © OpenStreetMap 기여자 (ODbL)
// 실행: node scripts/fetch-osm.mjs   (실패한 동네는 이전 값을 유지)
import { readFile, writeFile } from 'node:fs/promises';
import { SPOTS, overpassQuery, parseOverpass, OVERPASS_ENDPOINTS, NEAR_RADIUS } from '../lib/near.js';

const OUT = new URL('../data/osm-spots.json', import.meta.url);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let prev = { spots: {} };
try { prev = JSON.parse(await readFile(OUT, 'utf8')); } catch { /* 처음 */ }

async function fetchSpot(s) {
  // 공개 서버가 자주 붐벼서(502·"at capacity") 서버를 돌아가며 점점 길게 기다렸다 다시 시도
  for (let round = 0; round < 4; round += 1) {
    for (const ep of OVERPASS_ENDPOINTS) {
      try {
        const res = await fetch(ep, {
          method: 'POST',
          headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'which-ai-to-ask (static site build)' },
          body: new URLSearchParams({ data: overpassQuery(s.lat, s.lon) }),
          signal: AbortSignal.timeout(40000),
        });
        const text = await res.text();
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        if (!text.trimStart().startsWith('{')) throw new Error(text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(-90));
        return parseOverpass(JSON.parse(text));
      } catch (e) {
        console.warn(`  ${s.key} @ ${new URL(ep).host}: ${e.message}`);
      }
    }
    await sleep(8000 * 2 ** round);
  }
  return null;
}

const spots = { ...prev.spots };
let ok = 0;
for (const s of SPOTS) {
  const places = await fetchSpot(s);
  if (places) { spots[s.key] = places; ok += 1; console.log(`${s.key}: ${places.length}곳`); }
  else console.warn(`${s.key}: 실패, 이전 값 유지`);
  await sleep(4000);
}
if (ok) {
  await writeFile(OUT, `${JSON.stringify({ fetchedAt: new Date().toISOString(), radius: NEAR_RADIUS, source: 'OpenStreetMap (Overpass API), ODbL', spots }, null, 0)}\n`);
  console.log(`저장: ${ok}/${SPOTS.length}곳 갱신`);
} else process.exitCode = 1;
