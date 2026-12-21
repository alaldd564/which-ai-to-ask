import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { slimData } from '../lib/guide.js';
import { buildQuiz, whoCandidates, whatCandidates, seedOf, rng, shareText, scoreLine, QUIZ_SIZE } from '../lib/quiz.js';

const S = ['chatgpt', 'claude', 'gemini', 'google-aio', 'naver-briefing', 'naver-aitab'];
const b = (id, m) => ({ id, label: id, url: `https://g/e/${id}`, choice: true, m });
const cat = (key, pool) => ({ key, label: key, url: `https://g/c/${key}`, attempts: 30, pool });

test('who: 뚜렷한 1등 AI만 출제하고 정답은 언급이 가장 많은 AI', () => {
  const slim = { surfaces: S, categories: [cat('c', [
    b('clear', [1, 9, 2, 0, 0, 3]),   // claude 9, 2등 3 → 출제
    b('close', [8, 7, 0, 0, 0, 0]),   // 근소한 차이 → 제외
    b('tie', [6, 6, 0, 0, 0, 0]),     // 동점 → 제외
    b('small', [0, 0, 4, 0, 0, 0]),   // 표본 적음 → 제외
  ])] };
  const qs = whoCandidates(slim);
  assert.equal(qs.length, 1);
  assert.equal(qs[0].brand.id, 'clear');
  assert.equal(qs[0].options[qs[0].answer].key, 'claude');
  assert.equal(qs[0].options.length, 6);
  assert.deepEqual(qs[0].rows.map((r) => r.n), [1, 9, 2, 0, 0, 3]);
});

test('what: 보기 4개에 정답이 들어 있고 정답이 그 AI의 최다 언급 브랜드', () => {
  const slim = { surfaces: S, categories: [cat('c', [
    b('a', [10, 0, 1, 1, 1, 1]), b('b', [2, 1, 1, 1, 1, 1]), b('c', [3, 1, 1, 1, 1, 1]), b('d', [1, 1, 1, 1, 1, 1]), b('e', [0, 0, 0, 0, 0, 0]),
  ])] };
  const qs = whatCandidates(slim, rng(1));
  assert.equal(qs.length, 1);
  const q = qs[0];
  assert.equal(q.surface, 'chatgpt');
  assert.equal(q.options.length, 4);
  assert.equal(q.options[q.answer].key, 'a');
  assert.ok(!q.options.some((o) => o.key === 'e'), '언급 없는 브랜드는 보기에 넣지 않음');
  const max = Math.max(...q.rows.map((r) => r.n));
  assert.equal(q.rows[q.answer].n, max);
});

test('what: 언급된 브랜드가 4개보다 적으면 출제하지 않음', () => {
  const slim = { surfaces: S, categories: [cat('c', [b('a', [9, 0, 0, 0, 0, 0]), b('b', [1, 0, 0, 0, 0, 0]), b('c', [1, 0, 0, 0, 0, 0])])] };
  assert.equal(whatCandidates(slim, rng(1)).length, 0);
});

test('씨앗: 같은 글자는 같은 수열, 다른 글자는 다른 수열', () => {
  const a = rng(seedOf('x')); const a2 = rng(seedOf('x')); const c = rng(seedOf('y'));
  const xs = [a(), a(), a()];
  assert.deepEqual(xs, [a2(), a2(), a2()]);
  assert.notDeepEqual(xs, [c(), c(), c()]);
  assert.ok(xs.every((v) => v >= 0 && v < 1));
});

test('빈 데이터면 빈 퀴즈 (오류 없음)', () => {
  assert.deepEqual(buildQuiz({ surfaces: S, categories: [] }, '2026-12-20'), []);
});

test('실데이터: 5문제, 같은 주는 같은 문제, 카테고리 중복 없음, 정답이 근거와 맞음', () => {
  const data = JSON.parse(readFileSync(new URL('../data/genrank.json', import.meta.url), 'utf8'));
  const slim = slimData(data);
  const q1 = buildQuiz(slim, data.week);
  const q2 = buildQuiz(slim, data.week);
  assert.equal(q1.length, QUIZ_SIZE);
  assert.deepEqual(q1.map((q) => q.id), q2.map((q) => q.id));
  assert.equal(new Set(q1.map((q) => q.category.key)).size, q1.length);
  assert.deepEqual(q1.map((q) => q.type), ['who', 'what', 'who', 'what', 'who']);
  for (const q of q1) {
    const max = Math.max(...q.rows.map((r) => r.n));
    assert.equal(q.rows[q.answer].n, max, q.id);
    assert.equal(q.rows.filter((r) => r.n === max).length, 1, `${q.id} 동점 없음`);
  }
  assert.notDeepEqual(buildQuiz(slim, '2099-01-01').map((q) => q.id), q1.map((q) => q.id), '주가 바뀌면 문제도 바뀜');
});

test('공유 문구: 맞힘·틀림 칸과 점수, 주소', () => {
  const t = shareText({ week: '2026-12-20', weekLabel: '12월 20일 주', results: [true, false, true, true, false], url: 'https://x/play/' });
  assert.equal(t, '이 답은 어느 AI가 했을까? 12월 20일 주\n🟩🟥🟩🟩🟥 3/5\nhttps://x/play/');
  assert.equal(scoreLine(0, 0), '');
  assert.ok(scoreLine(5, 5) && scoreLine(0, 5));
});
