import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  slimData, poolShares, categoryGuide, topBrandBySurface, summarize,
  encodeShare, decodeShare, cleanPicks, EVEN_LIFT,
} from '../lib/guide.js';

const S = ['chatgpt', 'claude', 'gemini'];
const cat = (key, pool) => ({ key, label: key, pool });
const b = (id, m) => ({ id, label: id, url: `u/${id}`, m });
const SLIM = {
  surfaces: S,
  categories: [
    cat('cafe', [b('a', [10, 0, 5]), b('b', [0, 10, 5]), b('c', [0, 0, 0])]),
    cat('ramen', [b('x', [3, 3, 3]), b('y', [3, 3, 3])]),
  ],
};

test('poolShares: α=1 스무딩, 합이 1', () => {
  const sh = poolShares(SLIM.categories[0], 0);
  assert.deepEqual(sh.map((v) => +v.toFixed(4)), [11 / 13, 1 / 13, 1 / 13].map((v) => +v.toFixed(4)));
  assert.ok(Math.abs(sh.reduce((a, v) => a + v, 0) - 1) < 1e-12);
});

test('categoryGuide: 가장 큰 비중의 AI, 동점은 고정 순서, 차이 작으면 even', () => {
  const g = categoryGuide(SLIM, SLIM.categories[0], 'a');
  assert.equal(g.ask, 'chatgpt');
  assert.equal(g.order[0], 'chatgpt');
  assert.ok(g.lift > EVEN_LIFT && !g.even);
  const flat = categoryGuide(SLIM, SLIM.categories[1], 'x');
  assert.equal(flat.ask, 'chatgpt'); // 모두 같으면 첫 표면
  assert.equal(flat.even, true);
  assert.equal(categoryGuide(SLIM, SLIM.categories[0], 'nope'), null);
});

test('topBrandBySurface: AI마다 언급 최다 브랜드', () => {
  const t = topBrandBySurface(SLIM, SLIM.categories[0]);
  assert.deepEqual(t.map((x) => x.brand.id), ['a', 'b', 'a']);
});

test('summarize: 비율 평균, 0~100, wins, 아무것도 안 고르면 null', () => {
  assert.equal(summarize(SLIM, {}), null);
  const r = summarize(SLIM, { cafe: 'b', ramen: 'x' });
  assert.equal(r.count, 2);
  assert.equal(r.top, 'claude');
  assert.equal(r.ranking[0].rate, 100);
  assert.equal(r.ranking.find((x) => x.surface === 'claude').wins, 1);
  for (const x of r.ranking) assert.ok(x.rate >= 0 && x.rate <= 100);
  // 없는 카테고리·브랜드는 무시
  assert.equal(summarize(SLIM, { nope: 'a', cafe: 'zzz' }), null);
});

test('encodeShare/decodeShare: 왕복, 일부만 골라도 됨, 잘못된 코드는 null', () => {
  const picks = { cafe: 'c' };
  const code = encodeShare(SLIM, picks);
  assert.equal(code, '22-');
  assert.deepEqual(decodeShare(SLIM, code), picks);
  assert.equal(encodeShare(SLIM, {}), null);
  for (const bad of [null, '', '2', '1-0', '2--', '29-', '2z-', '22-0', '22~']) assert.equal(decodeShare(SLIM, bad), null, String(bad));
});

test('cleanPicks: 지금 풀에 없는 선택 제거', () => {
  assert.deepEqual(cleanPicks(SLIM, { cafe: 'a', ramen: 'gone', old: 'x' }), { cafe: 'a' });
});

test('slimData: 실제 데이터 — 선택지 먼저, top 중복 제거, 풀 36개 이하', () => {
  const data = JSON.parse(readFileSync(new URL('../data/genrank.json', import.meta.url), 'utf8'));
  const slim = slimData(data);
  assert.equal(slim.categories.length, data.categories.length);
  assert.equal(slim.surfaces.length, 6);
  for (const [i, c] of slim.categories.entries()) {
    const src = data.categories[i];
    assert.deepEqual(c.pool.slice(0, src.brands.length).map((x) => x.id), src.brands.map((x) => x.id));
    assert.equal(new Set(c.pool.map((x) => x.id)).size, c.pool.length);
    assert.ok(c.pool.length <= 36 && c.pool.length >= src.brands.length);
    assert.ok(c.pool.every((x) => x.m.length === 6 && x.url.startsWith('https://www.genrank.com/ko-kr/e/')));
  }
  // 모든 카테고리·브랜드에서 길잡이가 계산된다
  for (const c of slim.categories) for (const p of c.pool) assert.ok(categoryGuide(slim, c, p.id));
});

test('surfaceFavorites·leaderSpread', async () => {
  const { surfaceFavorites, leaderSpread } = await import('../lib/guide.js');
  const fav = surfaceFavorites(SLIM, 'claude');
  assert.equal(fav[0].category.key, 'cafe');
  assert.equal(fav[0].brand.id, 'b');
  assert.ok(fav[0].lift > 1);
  assert.deepEqual(surfaceFavorites(SLIM, 'nope'), []);
  assert.equal(leaderSpread(SLIM, SLIM.categories[0]), 2);
  assert.equal(leaderSpread(SLIM, SLIM.categories[1]), 1);
});

test('categoryGuide: 어느 AI도 언급 안 한 브랜드는 noData + even', async () => {
  const { hasData } = await import('../lib/guide.js');
  const g = categoryGuide(SLIM, SLIM.categories[0], 'c');
  assert.equal(g.noData, true);
  assert.equal(g.even, true);
  assert.equal(categoryGuide(SLIM, SLIM.categories[0], 'a').noData, false);
  assert.equal(hasData({ attempts: 10, pool: [b('a', [0, 1, 0])] }), true);
  assert.equal(hasData({ attempts: 0, pool: [b('a', [3, 1, 0])] }), false);
  assert.equal(hasData({ attempts: 10, pool: [b('a', [0, 0, 0])] }), false);
});
