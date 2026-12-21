import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { computeResult, categoryShares } from '../lib/score.js';
import { encodePicks, decodePicks } from '../lib/picks.js';

const S = [
  { key: 'chatgpt', name: 'ChatGPT' },
  { key: 'claude', name: 'Claude' },
  { key: 'gemini', name: 'Gemini' },
];
const cell = (m) => ({ mentions: m, attempts: 32 });
const cat = (key, rows) => ({
  key, label: key, url: `u/${key}`,
  brands: Object.keys(rows).map((id) => ({ id, label: id.toUpperCase(), url: `e/${id}` })),
  matrix: Object.fromEntries(Object.entries(rows).map(([id, ms]) => [id, Object.fromEntries(S.map((s, i) => [s.key, cell(ms[i])]))])),
});
// a: chatgpt 가 많이 언급, b: claude 가 많이 언급
const DATA = {
  surfaces: S,
  categories: [
    cat('c1', { a: [9, 1, 5], b: [1, 9, 5] }),
    cat('c2', { a: [8, 2, 5], b: [2, 8, 5] }),
  ],
};
const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-9, `${x} != ${y}`);

test('share: α=0 이면 원식, 분모 0 → 0', () => {
  const c = cat('z', { a: [3, 0, 0], b: [1, 0, 0] });
  close(categoryShares(c, 'chatgpt', 0).a, 0.75);
  assert.deepEqual(categoryShares(c, 'claude', 0), { a: 0, b: 0 });
});

test('share: α=1 이면 평활, 언급 0 표면은 1/n 중립', () => {
  const c = cat('z', { a: [3, 0, 0], b: [1, 0, 0] });
  close(categoryShares(c, 'chatgpt', 1).a, 4 / 6);
  close(categoryShares(c, 'claude', 1).a, 0.5);
});

test('share: 표면 데이터 없으면 null', () => {
  const c = cat('z', { a: [1, 1, 1], b: [1, 1, 1] });
  delete c.matrix.a.gemini;
  assert.equal(categoryShares(c, 'gemini'), null);
});

test('결과 유형: 고른 브랜드를 많이 언급한 표면', () => {
  assert.equal(computeResult(DATA, { c1: 'a', c2: 'a' }).type, 'chatgpt');
  assert.equal(computeResult(DATA, { c1: 'b', c2: 'b' }).type, 'claude');
});

test('score = 카테고리 share 평균, rate 는 0~100 이고 순위와 일치', () => {
  const r = computeResult(DATA, { c1: 'a', c2: 'a' }, { alpha: 0 });
  close(r.ranking[0].score, (0.9 + 0.8) / 2);
  assert.equal(r.ranking[0].rate, 100); // 매번 chatgpt 1위 브랜드를 고름
  for (let i = 1; i < r.ranking.length; i++) {
    assert.ok(r.ranking[i - 1].score >= r.ranking[i].score);
    assert.ok(r.ranking[i - 1].rate >= r.ranking[i].rate);
  }
  assert.ok(r.ranking.every((x) => x.rate >= 0 && x.rate <= 100));
});

test('카테고리별 그 브랜드를 가장 많이 언급한 표면(동점이면 모두)', () => {
  const r = computeResult(DATA, { c1: 'a', c2: 'b' });
  assert.deepEqual(r.categories[0].topSurfaces, ['chatgpt']);
  assert.deepEqual(r.categories[1].topSurfaces, ['claude']);
  assert.equal(r.categories[0].brandLabel, 'A');
  const tied = computeResult({ surfaces: S, categories: [cat('t', { a: [5, 5, 1], b: [5, 5, 9] })] }, { t: 'a' });
  assert.deepEqual(tied.categories[0].topSurfaces, ['chatgpt', 'claude']);
});

test('동점: top pick 횟수 → surfaces 순서, tie 플래그', () => {
  // 대칭 데이터에서 c1 a(chatgpt) + c2 b(claude): chatgpt·claude 점수 같음, top 횟수 1:1 → 순서상 chatgpt
  const sym = { surfaces: S, categories: [cat('c1', { a: [9, 1, 5], b: [1, 9, 5] }), cat('c2', { a: [9, 1, 5], b: [1, 9, 5] })] };
  const r = computeResult(sym, { c1: 'a', c2: 'b' });
  assert.equal(r.tie, true);
  assert.equal(r.type, 'chatgpt');
  // 완전 동일 데이터 → 순서상 첫 표면
  const flat = computeResult({ surfaces: S, categories: [cat('f', { a: [2, 2, 2], b: [2, 2, 2] })] }, { f: 'a' });
  assert.equal(flat.type, 'chatgpt');
  assert.equal(flat.tie, true);
});

test('누락: 없는 카테고리·브랜드는 건너뜀, 유효 선택 0이면 null', () => {
  const r = computeResult(DATA, { c1: 'a', nope: 'x', c2: 'zzz' });
  assert.equal(r.answered, 1);
  assert.deepEqual(r.skipped.sort(), ['c2', 'nope']);
  assert.equal(computeResult(DATA, { nope: 'x' }), null);
  assert.equal(computeResult(DATA, {}), null);
  assert.equal(computeResult(null, { c1: 'a' }), null);
  assert.equal(computeResult({ surfaces: [], categories: [] }, { c1: 'a' }), null);
});

test('누락: 한 카테고리에 표면 데이터가 없으면 그 표면 평균에서만 제외', () => {
  const d = structuredClone(DATA);
  delete d.categories[1].matrix.a.gemini;
  const r = computeResult(d, { c1: 'a', c2: 'a' }, { alpha: 0 });
  const g = r.ranking.find((x) => x.key === 'gemini');
  close(g.score, 0.5); // c1 만으로 평균
});

test('picks 인코딩 왕복, 잘못된 p 는 null', () => {
  const picks = { c1: 'b', c2: 'a' };
  const p = encodePicks(DATA, picks);
  assert.equal(p, '110');
  assert.deepEqual(decodePicks(DATA, p), picks);
  for (const bad of [null, '', '10', '1100', '2100', '1x0', '119', 'abc', 123]) {
    assert.equal(decodePicks(DATA, bad), null, String(bad));
  }
  assert.equal(encodePicks(DATA, { c1: 'a' }), null); // 일부만 고르면 인코딩 안 함
});

test('실제 data/genrank.json: 모든 조합 첫·마지막 선택으로 결과 생성', () => {
  const data = JSON.parse(readFileSync(new URL('../data/genrank.json', import.meta.url), 'utf8'));
  for (const pickIndex of [0, -1]) {
    const picks = Object.fromEntries(data.categories.map((c) => [c.key, c.brands.at(pickIndex).id]));
    const r = computeResult(data, picks);
    assert.ok(r);
    assert.equal(r.answered, data.categories.length);
    assert.equal(r.ranking.length, data.surfaces.length);
    assert.ok(data.surfaces.some((s) => s.key === r.type));
    assert.deepEqual(decodePicks(data, encodePicks(data, picks)), picks);
  }
});
