import test from 'node:test';
import assert from 'node:assert/strict';

test('weeklyIcs: 다음 월요일 12:30 KST, 매주 반복', async () => {
  // 'use client' 컴포넌트 파일에서 순수 함수만 가져온다 (JSX 없이 평가 가능한 부분만 사용)
  const src = (await import('node:fs')).readFileSync(new URL('../components/WeeklyReminder.jsx', import.meta.url), 'utf8');
  const body = src.slice(src.indexOf('export function weeklyIcs'), src.indexOf('export default'));
  const SITE = { url: 'https://which-ai-to-ask.vercel.app' };
  const weeklyIcs = new Function('SITE', `${body.replace('export function', 'return function')}`)(SITE);
  const ics = weeklyIcs({ title: '새 측정', path: '/near/', now: new Date('2026-12-22T01:00:00Z') }); // 화요일
  assert.match(ics, /DTSTART:20261228T033000Z/);
  assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=MO/);
  assert.match(ics, /URL:https:\/\/which-ai-to-ask\.vercel\.app\/near\//);
  const mon = weeklyIcs({ title: 'x', path: '/', now: new Date('2026-12-28T02:00:00Z') }); // 월요일 11시 KST
  assert.match(mon, /DTSTART:20261228T033000Z/);
});
