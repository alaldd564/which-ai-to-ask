import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildCheckIndex, findBrands, detectCategory, checkAnswer, secondPrompt } from '../lib/check.js';

const index = {
  week: '2026-12-20',
  surfaces: ['chatgpt', 'claude', 'gemini'],
  categories: [
    { key: 'cafe', label: '카페', pool: [
      { id: 'a', label: '스타벅스', alias: ['스타벅스'], m: [10, 1, 1] },
      { id: 'b', label: '메가커피', alias: ['메가커피', '메가MGC커피'], m: [1, 10, 1] },
      { id: 'c', label: '투썸플레이스', alias: ['투썸플레이스', '투썸'], m: [1, 1, 10] },
      { id: 'd', label: '빽다방', alias: ['빽다방'], m: [5, 5, 0] },
    ] },
    { key: 'conv', label: '편의점', pool: [
      { id: 'x', label: 'CU', alias: ['CU'], m: [3, 3, 3] },
      { id: 'y', label: 'GS25', alias: ['GS25'], m: [3, 3, 3] },
    ] },
  ],
};
const cafe = index.categories[0];
const conv = index.categories[1];

test('findBrands: 별칭·띄어쓰기 무시, 나온 순서대로', () => {
  const got = findBrands(cafe, '1. 투썸 플레이스는 케이크가… 2. 스타벅스 3. 메가 MGC 커피');
  assert.deepEqual(got.map((b) => b.id), ['c', 'a', 'b']);
});

test('findBrands: 영문 이름은 단어 경계로만 (cup 안의 cu 는 무시)', () => {
  assert.deepEqual(findBrands(conv, 'a cup of coffee'), []);
  assert.deepEqual(findBrands(conv, 'CU나 GS25').map((b) => b.id), ['x', 'y']);
});

test('detectCategory: 맞는 브랜드가 가장 많은 카테고리', () => {
  assert.equal(detectCategory(index, '스타벅스, 투썸, 그리고 CU 커피').key, 'cafe');
  assert.equal(detectCategory(index, '아무 이름도 없음'), null);
});

test('checkAnswer: 빈 글, 못 찾음', () => {
  assert.equal(checkAnswer(index, '   ').status, 'empty');
  assert.equal(checkAnswer(index, '맛있는 곳 아무 데나').status, 'none');
});

test('checkAnswer: 닮은 AI, 빠진 이름, 두 번째로 물어볼 AI', () => {
  const r = checkAnswer(index, '스타벅스와 빽다방을 추천해요');
  assert.equal(r.status, 'ok');
  assert.deepEqual(r.found.map((b) => b.id), ['a', 'd']);
  assert.equal(r.like.surface, 'chatgpt');
  // 빠진 이름: 메가커피(12), 투썸(12)
  assert.deepEqual(r.missing.map((x) => x.brand.id).sort(), ['b', 'c']);
  assert.equal(r.missing.find((x) => x.brand.id === 'b').ask, 'claude');
  assert.notEqual(r.second, 'chatgpt');
  assert.match(secondPrompt(r.category, r.missing), /카페 추천해 줘\. .+도 함께 비교해 줘\./);
});

test('checkAnswer: 답을 준 AI 를 알면 그 AI 가 평소 꺼내는데 빠진 이름', () => {
  const r = checkAnswer(index, '메가커피, 투썸', { from: 'chatgpt' });
  assert.equal(r.fromMissing[0].brand.id, 'a');
  assert.notEqual(r.second, 'chatgpt');
});

test('실제 데이터: 카페 답에서 브랜드를 찾고 결과를 낸다', () => {
  const data = JSON.parse(readFileSync(new URL('../data/genrank.json', import.meta.url)));
  const idx = buildCheckIndex(data);
  const r = checkAnswer(idx, '추천드리는 곳은 투썸플레이스, 스타벅스, 그리고 메가커피입니다.');
  assert.equal(r.status, 'ok');
  assert.equal(r.category.key, 'places-cafes');
  assert.equal(r.found.length, 3);
  assert.ok(r.missing.length > 0 && r.second);
});
