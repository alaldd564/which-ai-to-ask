import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { slimData } from '../lib/guide.js';
import { buildMoments, MOMENTS } from '../lib/moments.js';

const slim = {
  surfaces: ['chatgpt', 'claude'],
  categories: [{ key: 'k', label: 'K', pool: [
    { id: '1', label: 'A', m: [9, 1] },
    { id: '2', label: 'B', m: [5, 5] },
    { id: '3', label: 'C', m: [1, 1] },
  ] }],
};

test('buildMoments: 데이터로 물어볼 AI를 계산', () => {
  const [m] = buildMoments(slim, [{ category: 'k', brand: 'A', who: 'w', ask: 'q' }]);
  assert.equal(m.guide.ask, 'chatgpt');
  assert.equal(m.category.label, 'K');
});

test('buildMoments: 없는 브랜드·카테고리, 차이 작은 장면은 뺀다', () => {
  assert.equal(buildMoments(slim, [{ category: 'k', brand: 'Z' }, { category: 'x', brand: 'A' }]).length, 0);
  const even = { surfaces: ['chatgpt', 'claude'], categories: [{ key: 'e', label: 'E', pool: [
    { id: '1', label: 'A', m: [3, 3] }, { id: '2', label: 'B', m: [3, 3] },
  ] }] };
  assert.equal(buildMoments(even, [{ category: 'e', brand: 'A' }]).length, 0);
});

test('실제 데이터: 장면 3개가 모두 나온다', () => {
  const data = JSON.parse(readFileSync(new URL('../data/genrank.json', import.meta.url)));
  const out = buildMoments(slimData(data));
  assert.equal(out.length, MOMENTS.length);
});
