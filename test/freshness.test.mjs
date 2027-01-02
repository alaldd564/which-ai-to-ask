import test from 'node:test';
import assert from 'node:assert/strict';
import { dataNotice, daysSince, noticeExamples, reasonText, STALE_DAYS } from '../lib/freshness.js';

const at = (s) => Date.parse(s);

test('daysSince: KST 자정 기준', () => {
  assert.equal(daysSince('2026-12-20', at('2026-12-20T00:30:00+09:00')), 0);
  assert.equal(daysSince('2026-12-20', at('2026-12-29T12:00:00+09:00')), 9);
  assert.equal(daysSince('엉망', at('2026-12-29T00:00:00Z')), null);
});

test('reasonText: 알려진 코드, HTTP 코드, 모르는 코드', () => {
  assert.match(reasonText('QUOTA_EXCEEDED'), /한도/);
  assert.match(reasonText('HTTP_503'), /서버.*503/);
  assert.match(reasonText('HTTP_401'), /거절.*401/);
  assert.equal(reasonText('WHATEVER'), 'API 오류가 났어요');
  assert.equal(reasonText(undefined), 'API 오류가 났어요');
});

test('dataNotice: 정상이면 null', () => {
  assert.equal(dataNotice({ week: '2026-12-20', status: { ok: true }, now: at('2026-12-25T00:00:00+09:00') }), null);
  assert.equal(dataNotice({ week: '2026-12-20', status: null, now: at('2026-12-29T00:00:00+09:00') }), null); // 9일째까지 정상
});

test('dataNotice: 갱신 실패 기록이 있으면 error, 이유와 보여 주는 주차', () => {
  const n = dataNotice({ week: '2026-12-20', status: { ok: false, code: 'HTTP_503', checkedAt: '2026-12-28T03:05:00Z' }, now: at('2026-12-28T13:00:00+09:00') });
  assert.equal(n.level, 'error');
  assert.match(n.title, /12월 28일 주간 갱신에 실패/);
  assert.match(n.detail, /503/);
  assert.match(n.detail, /2026년 12월 20일 주/);
});

test('dataNotice: 실패 기록 없이 오래되면 warn', () => {
  const n = dataNotice({ week: '2026-12-20', status: { ok: true }, now: at('2026-12-31T00:00:00+09:00') });
  assert.equal(n.level, 'warn');
  assert.ok(daysSince('2026-12-20', at('2026-12-31T00:00:00+09:00')) > STALE_DAYS);
  assert.match(n.title, /4일째/);
});

test('dataNotice: 주차를 못 읽으면 error', () => {
  assert.equal(dataNotice({ week: null, status: null }).level, 'error');
});

test('noticeExamples: 어느 주차가 들어와도 예시 세 개가 모두 나온다 (12-28 갱신 실패 재발 방지)', () => {
  for (const week of ['2026-12-20', '2026-12-27', '2027-01-03', '2027-01-10', '2027-06-06']) {
    const x = noticeExamples(week);
    assert.equal(x.failed.level, 'error');
    assert.equal(x.quota.level, 'error');
    assert.equal(x.stale.level, 'warn');
  }
  assert.match(noticeExamples('2026-12-27').failed.title, /1월 4일 주간 갱신에 실패/);
  assert.equal(noticeExamples(null).stale.level, 'error');
});

test('API가 제때 답하지 않은 실패도 이유를 알린다', async () => {
  const { dataNotice: notice } = await import('../lib/freshness.js');
  const n = notice({ week: '2026-12-27', status: { ok: false, code: 'TIMEOUT', checkedAt: '2027-01-04T03:05:00Z' } });
  assert.equal(n.level, 'error');
  assert.match(n.detail, /제때 답하지 않았어요/);
});
