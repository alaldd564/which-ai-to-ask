'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { usePicks } from '@/lib/usePicks';
import { summarize, cleanPicks } from '@/lib/guide';
import { TYPES } from '@/lib/site';
import { recordStatus } from '@/lib/changes';
import { readRecord } from '@/lib/record';

/** 홈: 이미 고른 취향이 있으면 내 길잡이로 바로 가는 줄 (새 주차가 나왔거나 바뀐 곳이 있으면 먼저 알림) */
export default function HomeStatus({ slim }) {
  const [stored, , ready] = usePicks();
  const result = useMemo(() => (ready ? summarize(slim, cleanPicks(slim, stored)) : null), [slim, stored, ready]);
  const [rec, setRec] = useState(null);
  useEffect(() => { if (ready) setRec(recordStatus(readRecord(), slim.week)); }, [ready, slim.week, stored]);
  if (!result) return null;
  const news = rec?.newWeek ? '새 측정이 나왔어요. 바뀐 곳 확인하기' : rec?.changed ? `이번 주 물어볼 AI가 바뀐 곳 ${rec.changed}개` : null;
  return (
    <Link href="/me/" className="home-status">
      {news && <span className="home-news">{news}</span>}
      <span>내 길잡이 · {result.count}개 고름</span>
      <span>가장 잘 맞는 AI <span className="mark" data-ai={result.top}>{TYPES[result.top].name}</span></span>
    </Link>
  );
}
