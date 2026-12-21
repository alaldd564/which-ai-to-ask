'use client';

import { useState } from 'react';
import { SITE } from '@/lib/site';

/**
 * 다시 찾아올 이유: 매주 월요일 새 측정이 반영되는 시각에 맞춰 휴대폰 캘린더에 알림을 넣는다.
 * 서버 없이 브라우저에서 .ics 파일을 만들어 내려받게 한다 (매주 반복, 30분 전 알림).
 */
export function weeklyIcs({ title, path, now = new Date() }) {
  // 다음 월요일 12:30 KST (= 03:30 UTC)
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 3, 30));
  while (d.getUTCDay() !== 1 || d <= now) d.setUTCDate(d.getUTCDate() + 1);
  const f = (x) => x.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const end = new Date(d.getTime() + 15 * 60000);
  const url = `${SITE.url}${path}`;
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//which-ai-to-ask//ko', 'BEGIN:VEVENT',
    `UID:weekly-${path.replace(/[^a-z0-9]/gi, '')}@which-ai-to-ask`, `DTSTAMP:${f(now)}`, `DTSTART:${f(d)}`, `DTEND:${f(end)}`,
    'RRULE:FREQ=WEEKLY;BYDAY=MO', `SUMMARY:${title}`, `DESCRIPTION:GenRank.com 새 주차 측정이 반영됐어요. ${url}`, `URL:${url}`,
    'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}

export default function WeeklyReminder({ title, path, label = '매주 월요일 새 측정 알림 받기' }) {
  const [done, setDone] = useState(false);
  function save() {
    const blob = new Blob([weeklyIcs({ title, path })], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'which-ai-to-ask-weekly.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setDone(true);
  }
  return (
    <p className="small reminder">
      <button type="button" className="btn btn-ghost btn-sm" onClick={save}>{label}</button>{' '}
      <span className="muted" aria-live="polite">{done ? '캘린더 파일을 내려받았어요. 열면 매주 월요일 12:30에 알려 드려요.' : '캘린더 앱에 매주 반복 일정으로 들어가요.'}</span>
    </p>
  );
}
