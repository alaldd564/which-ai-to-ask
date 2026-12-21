import test from 'node:test';
import assert from 'node:assert/strict';
import { parseOverpass, buildNear, distance, overpassQuery, project, kakaoMapLink, nearSummary } from '../lib/near.js';

const surfaces = ['chatgpt', 'claude'];
const index = {
  week: '2026-12-20', surfaces,
  categories: [
    { key: 'places-cafes', label: '카페', name: '카페', url: 'u', attempts: 32, sources: [], pool: [
      { id: 's', label: '스타벅스', url: 'us', path: '/b/s/', m: [0, 10], alias: ['스타벅스'] },
      { id: 't', label: '투썸플레이스', url: 'ut', path: null, m: [8, 12], alias: ['투썸플레이스', '투썸'] },
      { id: 'g', label: '메가커피', url: 'ug', path: null, m: [3, 4], alias: ['메가커피'] },
    ] },
    { key: 'services-financial-banks', label: '은행', name: '은행', url: 'ub', attempts: 30, sources: [], pool: [
      { id: 'k', label: '카카오뱅크', url: 'uk', path: null, m: [12, 24], alias: ['카카오뱅크'] },
      { id: 'w', label: '우리은행', url: 'uw', path: null, m: [4, 6], alias: ['우리은행'] },
    ] },
  ],
};
const center = { lat: 37.5, lon: 127.0 };
const overpass = { elements: [
  { type: 'node', lat: 37.5001, lon: 127.0, tags: { amenity: 'cafe', name: '스타벅스 강남점', brand: '스타벅스' } },
  { type: 'way', center: { lat: 37.502, lon: 127.0 }, tags: { amenity: 'cafe', name: '투썸플레이스' } },
  { type: 'node', lat: 37.5005, lon: 127.0005, tags: { amenity: 'cafe', name: '메가MGC커피 강남점' } },
  { type: 'node', lat: 37.5003, lon: 127.0, tags: { amenity: 'cafe', name: '골목다방' } },
  { type: 'node', lat: 37.5003, lon: 127.0, tags: { amenity: 'cafe', name: '골목다방' } }, // 중복
  { type: 'node', lat: 37.501, lon: 127.0, tags: { amenity: 'bank', name: '우리은행 강남지점' } },
  { type: 'node', lat: 37.501, lon: 127.0, tags: { amenity: 'pharmacy', name: '약국' } },
] };

test('parseOverpass: 카페·은행만, 건물은 중심점, 중복 제거', () => {
  const p = parseOverpass(overpass);
  assert.equal(p.length, 5);
  assert.equal(p.filter((x) => x.k === 'cafe').length, 4);
  assert.deepEqual(p[1], { n: '투썸플레이스', k: 'cafe', la: 37.502, lo: 127 });
  assert.deepEqual(parseOverpass(null), []);
});

test('distance / project / query / 지도 링크', () => {
  assert.ok(Math.abs(distance(center, { lat: 37.509, lon: 127.0 }) - 1001) < 5);
  const pr = project(center, { la: 37.5, lo: 127.0 });
  assert.equal(Math.abs(pr.x) + Math.abs(pr.y), 0);
  assert.match(overpassQuery(37.5, 127), /amenity"="cafe"\]\(around:500,37.5,127\)/);
  assert.match(kakaoMapLink({ n: '스타벅스', la: 37.5, lo: 127 }), /^https:\/\/map\.kakao\.com\/link\/map\/%EC/);
});

test('buildNear: AI마다 이름이 나올 수 있는 매장 수가 다르다', () => {
  const r = buildNear(index, parseOverpass(overpass), center);
  const cafe = r.kinds.find((k) => k.kind.key === 'cafe');
  assert.equal(cafe.total, 4);
  assert.equal(cafe.branded.length, 3); // 메가MGC커피 → 메가커피 (지도 별칭)
  assert.equal(cafe.local.length, 1);
  assert.equal(cafe.local[0].place.n, '골목다방');
  const gpt = cafe.bySurface.find((s) => s.surface === 'chatgpt');
  const cl = cafe.bySurface.find((s) => s.surface === 'claude');
  assert.equal(gpt.visible, 2); // ChatGPT는 스타벅스 0번
  assert.equal(cl.visible, 3);
  assert.equal(gpt.regular, 2); // 단골(투썸·메가커피, 스타벅스는 0번이라 빠짐)
  assert.deepEqual(gpt.top.map((b) => b.label), ['투썸플레이스', '메가커피']);
  assert.equal(cl.regular, 3);
  assert.equal(cafe.best.surface, 'claude');
  assert.equal(gpt.favorite.brand.label, '투썸플레이스');
  assert.equal(cl.favorite.brand.label, '투썸플레이스');
  const bank = r.kinds.find((k) => k.kind.key === 'bank');
  assert.equal(bank.absentTop[0].label, '카카오뱅크'); // 지점 없는 인터넷은행
});

test('buildNear: 장소가 없으면 0곳', () => {
  const r = buildNear(index, [], center);
  assert.equal(r.kinds[0].total, 0);
  assert.equal(r.kinds[0].bySurface[0].visible, 0);
  assert.equal(r.kinds[0].bySurface[0].regular, 0);
  assert.equal(r.kinds[0].bySurface[0].favorite, null);
});

test('nearSummary: 받아 둔 동네를 합친다', () => {
  const sum = nearSummary(index, { gangnam: parseOverpass(overpass), hongdae: parseOverpass(overpass) });
  assert.equal(sum.spots, 2);
  assert.equal(sum.total, 8);
  assert.equal(sum.branded, 6);
  assert.equal(sum.bySurface.claude, 6);
  assert.equal(sum.order[0], 'claude');
});
