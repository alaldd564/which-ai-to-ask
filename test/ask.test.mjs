import test from 'node:test';
import assert from 'node:assert/strict';
import { askPrompt, askLink, ASK_SURFACES } from '../lib/ask.js';
import { TYPE_KEYS } from '../lib/site.js';

test('askPrompt: 받침에 맞는 조사, 브랜드 없으면 카테고리만', () => {
  assert.equal(askPrompt('카페', '스타벅스'), '스타벅스를 좋아하는 사람에게 맞는 카페 추천해 줘.');
  assert.equal(askPrompt('라면', '신라면'), '신라면을 좋아하는 사람에게 맞는 라면 추천해 줘.');
  assert.equal(askPrompt('여행지', ''), '여행지 추천해 줘.');
  assert.equal(askPrompt('', '스타벅스'), '');
});

test('askLink: 6개 AI 모두 지원, 질문은 URL 인코딩', () => {
  assert.deepEqual([...ASK_SURFACES].sort(), [...TYPE_KEYS].sort());
  const q = '카페 추천해 줘. A&B?';
  for (const s of ASK_SURFACES) {
    const l = askLink(s, q);
    assert.ok(l.href.startsWith('https://'), s);
    assert.doesNotThrow(() => new URL(l.href));
    if (l.prefill) assert.ok(l.href.includes(encodeURIComponent(q)), s);
    else assert.ok(l.hint, `${s}: 붙여 넣기 안내 필요`);
  }
  assert.equal(new URL(askLink('chatgpt', q).href).searchParams.get('q'), q);
  assert.equal(new URL(askLink('naver-briefing', q).href).searchParams.get('query'), q);
});

test('askLink: 모르는 표면·빈 질문은 null', () => {
  assert.equal(askLink('unknown', '질문'), null);
  assert.equal(askLink('chatgpt', '  '), null);
});

test('wasIt: 받침에 따라 이었어요/였어요', async () => {
  const { wasIt } = await import('../lib/site.js');
  assert.equal(wasIt('신라면'), '신라면이었어요');
  assert.equal(wasIt('스타벅스'), '스타벅스였어요');
});
