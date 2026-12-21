import test from 'node:test';
import assert from 'node:assert/strict';
import { blindSpots, buildFindings } from '../lib/findings.js';

const surfaces = ['chatgpt', 'claude', 'gemini', 'google-aio'];
const slim = {
  surfaces,
  categories: [{ key: 'cafe', label: '카페', url: 'u', attempts: 32, pool: [
    { id: 'a', label: '스타벅스', url: 'ua', choice: true, m: [0, 10, 5, 6] },   // ChatGPT만 0, 나머지 고르게 → 해당
    { id: 'b', label: '메가커피', url: 'ub', choice: true, m: [0, 1, 1, 9] },    // 다른 AI도 적게 → 아님
    { id: 'c', label: '상위', url: 'uc', choice: false, m: [0, 9, 9, 9] },       // 보기 브랜드가 아님 → 아님
  ] }],
};

test('blindSpots: 한 AI만 0번이고 다른 AI 대부분이 꺼낸 보기 브랜드', () => {
  const b = blindSpots(slim);
  assert.equal(b.rows.length, 1);
  assert.equal(b.rows[0].brand.id, 'a');
  assert.equal(b.rows[0].surface, 'chatgpt');
  assert.equal(b.bySurface.chatgpt, 1);
});

test('buildFindings: 혼자만 빠뜨린 이름이 맨 앞 발견', () => {
  const f = buildFindings(slim);
  assert.equal(f[0].id, 'blind');
  assert.match(f[0].title, /ChatGPT는 카페 추천 답 32번에서 스타벅스를 한 번도/);
  assert.ok(f[0].links.some((l) => l.href === '/check/'));
});
