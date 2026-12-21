import test from 'node:test';
import assert from 'node:assert/strict';
import { snapshot, diffSnapshots, advanceRecord, recordStatus } from '../lib/changes.js';

const item = (key, b, ask, even = false) => ({ category: { key }, guide: { brand: { id: b }, ask, even } });

test('snapshot: 물어볼 AI, 차이 작으면 even', () => {
  const s = snapshot('W1', { items: [item('cafe', 'sb', 'claude'), item('ramen', 'sh', 'gemini', true)] });
  assert.deepEqual(s, { week: 'W1', asks: { cafe: { b: 'sb', a: 'claude' }, ramen: { b: 'sh', a: 'even' } } });
  assert.deepEqual(snapshot('W1', null), { week: 'W1', asks: {} });
});

test('diffSnapshots: 같은 브랜드에서 AI가 바뀐 곳만, 같은 주는 비교 안 함', () => {
  const prev = { week: 'W1', asks: { cafe: { b: 'sb', a: 'claude' }, ramen: { b: 'sh', a: 'gemini' }, ott: { b: 'nf', a: 'chatgpt' } } };
  const curr = { week: 'W2', asks: { cafe: { b: 'sb', a: 'chatgpt' }, ramen: { b: 'jin', a: 'claude' }, ott: { b: 'nf', a: 'chatgpt' }, new: { b: 'x', a: 'claude' } } };
  assert.deepEqual(diffSnapshots(prev, curr), [{ key: 'cafe', brand: 'sb', before: 'claude', after: 'chatgpt' }]);
  assert.deepEqual(diffSnapshots(prev, { ...curr, week: 'W1' }), []);
  assert.deepEqual(diffSnapshots(null, curr), []);
});

test('advanceRecord: 처음 → 기록만, 새 주 → 변화 계산, 같은 주 다시 보기 → 변화 유지', () => {
  const w1 = { week: 'W1', asks: { cafe: { b: 'sb', a: 'claude' } } };
  const w2 = { week: 'W2', asks: { cafe: { b: 'sb', a: 'gemini' } } };
  const first = advanceRecord(null, w1);
  assert.equal(first.last, null);
  assert.deepEqual(first.next, w1);

  const moved = advanceRecord(first.next, w2);
  assert.deepEqual(moved.last, { from: 'W1', to: 'W2', changes: [{ key: 'cafe', brand: 'sb', before: 'claude', after: 'gemini' }] });

  const again = advanceRecord(moved.next, w2);
  assert.deepEqual(again.last, moved.last);
  assert.equal(again.next.last.to, 'W2');

  // 다음 주가 오면 지난 변화는 버리고 새로 계산
  const w3 = { week: 'W3', asks: { cafe: { b: 'sb', a: 'gemini' } } };
  assert.deepEqual(advanceRecord(again.next, w3).last.changes, []);
});

test('recordStatus: 홈 안내', () => {
  assert.deepEqual(recordStatus(null, 'W2'), { seen: false, newWeek: false, changed: 0 });
  assert.deepEqual(recordStatus({ week: 'W1', asks: {} }, 'W2'), { seen: true, newWeek: true, changed: 0 });
  assert.deepEqual(recordStatus({ week: 'W2', asks: {}, last: { from: 'W1', to: 'W2', changes: [{}, {}] } }, 'W2'), { seen: true, newWeek: false, changed: 2 });
});
