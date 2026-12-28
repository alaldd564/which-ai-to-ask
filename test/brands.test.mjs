import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { slimData } from '../lib/guide.js';
import { listBrands, brandPathMap } from '../lib/brands.js';

const surfaces = ['chatgpt', 'claude'];
const mk = (key, pool) => ({ key, label: key, pool });
const slim = {
  surfaces,
  categories: [
    mk('a', [{ id: 'aaaaaaaa-1', label: 'A1', url: 'u1', choice: true, m: [5, 1] }, { id: 'bbbbbbbb-2', label: 'B', url: 'u2', choice: true, m: [1, 5] }]),
    mk('b', [{ id: 'bbbbbbbb-2', label: 'B', url: 'u2', choice: true, m: [3, 0] }]),
  ],
};

test('listBrands: 브랜드마다 하나, 여러 카테고리는 entries로', () => {
  const list = listBrands(slim);
  assert.equal(list.length, 2);
  const b = list.find((x) => x.label === 'B');
  assert.deepEqual(b.entries.map((e) => e.category.key), ['a', 'b']);
  assert.equal(b.entries[0].guide.ask, 'claude');
});

test('listBrands: 앞 8자가 겹치면 주소를 늘린다', () => {
  const s = { surfaces, categories: [mk('a', [
    { id: '12345678-aaaa', label: 'X', url: '', choice: true, m: [1, 0] },
    { id: '12345678-bbbb', label: 'Y', url: '', choice: true, m: [0, 1] },
  ])] };
  const keys = listBrands(s).map((b) => b.key);
  assert.equal(new Set(keys).size, 2);
  assert.ok(keys.every((k) => k.length > 8));
});

test('brandPathMap: id → /b/key/', () => {
  const map = brandPathMap(listBrands(slim));
  assert.equal(map['aaaaaaaa-1'], '/b/aaaaaaaa/');
});

test('실제 데이터: 주소가 모두 다르고 URL에 안전하다', () => {
  const data = JSON.parse(readFileSync(new URL('../data/genrank.json', import.meta.url)));
  const list = listBrands(slimData(data));
  assert.ok(list.length > 200);
  assert.equal(new Set(list.map((b) => b.key)).size, list.length);
  assert.ok(list.every((b) => /^[0-9a-f-]+$/.test(b.key)));
});

test('slimData: 줄인 이름이 다른 브랜드와 겹치면 원래 이름을 쓴다', () => {
  const s = slimData({ week: '2026-12-27', surfaces: [{ key: 'chatgpt' }], categories: [{
    key: 'water', label: '생수', matrix: {},
    brands: [{ id: '1', name: '아이시스 8.0', label: '아이시스', url: 'u1' }, { id: '2', name: '제주 삼다수', label: '삼다수', url: 'u2' }],
    top: [{ id: '3', name: '아이시스', url: 'u3', mentions: {}, attempts: 19 }],
  }] });
  assert.deepEqual(s.categories[0].pool.map((b) => b.label), ['아이시스 8.0', '삼다수', '아이시스']);
});
