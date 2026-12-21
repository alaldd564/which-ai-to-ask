import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { slimData } from '../lib/guide.js';
import {
  biggestGaps, soloBrands, agreement, similarity, rankOneMatch, mentionVolume, rankOneMap, buildFindings,
} from '../lib/findings.js';

const S = ['chatgpt', 'claude', 'gemini', 'google-aio', 'naver-briefing', 'naver-aitab'];
const b = (id, m, choice = true) => ({ id, label: id, url: `https://g/e/${id}`, choice, m });
const cat = (key, attempts, pool) => ({ key, label: key, url: `https://g/c/${key}`, attempts, pool });
const SLIM = {
  surfaces: S,
  categories: [
    // 모두 a 가 1위 → 합의
    cat('same', 10, [b('a', [9, 9, 9, 9, 9, 9]), b('x', [1, 1, 1, 1, 1, 1])]),
    // 표면마다 1위가 다름, solo 는 claude 혼자
    cat('split', 20, [
      b('p', [8, 0, 0, 0, 0, 0]), b('q', [0, 9, 0, 0, 0, 0]), b('r', [0, 0, 7, 0, 0, 0]),
      b('s', [0, 0, 0, 6, 0, 0]), b('t', [0, 0, 0, 0, 5, 0]), b('u', [0, 0, 0, 0, 0, 4]),
    ]),
    cat('empty', 0, [b('z', [0, 0, 0, 0, 0, 0])]),
  ],
};

test('agreement: 갈린 카테고리와 합의 카테고리', () => {
  const ag = agreement(SLIM);
  assert.deepEqual(ag.split.map((r) => r.category.key), ['split']);
  assert.equal(ag.split[0].spread, 6);
  assert.ok(ag.same.some((r) => r.category.key === 'same'));
});

test('biggestGaps: 답변 수 대비 차이, 답변 0 카테고리 제외', () => {
  const g = biggestGaps(SLIM, 5);
  assert.equal(g[0].category.key, 'split');
  assert.equal(g[0].brand.id, 'q');
  assert.equal(g[0].hi.surface, 'claude');
  assert.equal(g[0].lo.mentions, 0);
  assert.ok(!g.some((x) => x.category.key === 'empty'));
  assert.ok(!g.some((x) => x.category.key === 'same')); // 차이 0
});

test('soloBrands: 한 AI만 기준 이상, 나머지는 거의 0', () => {
  const s = soloBrands(SLIM, { minMentions: 5, limit: 10 });
  assert.deepEqual(s.map((x) => x.brand.id), ['q', 'p', 'r', 's', 't']);
  assert.equal(s[0].surface, 'claude');
  assert.equal(s[0].others.length, 5);
});

test('similarity: 15쌍, 0~1, 닮은 순, 같은 회사 쌍 포함', () => {
  const { pairs, sameMaker } = similarity(SLIM);
  assert.equal(pairs.length, 15);
  for (let k = 1; k < pairs.length; k++) assert.ok(pairs[k - 1].sim >= pairs[k].sim);
  assert.ok(pairs.every((p) => p.sim >= 0 && p.sim <= 1 + 1e-12));
  assert.deepEqual(sameMaker.map((x) => x.maker), ['google', 'naver']);
});

test('rankOneMatch / mentionVolume', () => {
  const r = rankOneMatch(SLIM, { same: 'a', split: 'q' });
  assert.equal(r.n, 2);
  assert.equal(r.rows[0].surface, 'claude'); // same + split 둘 다
  assert.equal(r.rows[0].hits, 2);
  const v = mentionVolume(SLIM);
  assert.equal(v[0].surface, 'claude');
});

test('실제 데이터: 발견마다 제목·근거·링크 형식이 맞다', () => {
  const data = JSON.parse(readFileSync(new URL('../data/genrank.json', import.meta.url), 'utf8'));
  const slim = slimData(data);
  const list = buildFindings(slim, rankOneMap(data));
  assert.ok(list.length >= 5);
  assert.equal(new Set(list.map((f) => f.id)).size, list.length);
  for (const f of list) {
    assert.ok(f.title && f.body, f.id);
    assert.ok(f.rows.length >= 2, f.id);
    for (const l of f.links) assert.ok(l.external ? l.href.startsWith('https://www.genrank.com/') : l.href.startsWith('/'), l.href);
    assert.ok(!/undefined|NaN/.test(f.title + f.body + JSON.stringify(f.rows)), f.id);
  }
});

test('빈 데이터에도 죽지 않는다', () => {
  assert.deepEqual(buildFindings({ surfaces: S, categories: [] }, {}), []);
});
