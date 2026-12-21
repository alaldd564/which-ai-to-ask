'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { usePicks } from '@/lib/usePicks';
import { summarize, cleanPicks } from '@/lib/guide';
import { TYPES } from '@/lib/site';

/** 홈: 이미 고른 취향이 있으면 내 길잡이로 바로 가는 줄 */
export default function HomeStatus({ slim }) {
  const [stored, , ready] = usePicks();
  const result = useMemo(() => (ready ? summarize(slim, cleanPicks(slim, stored)) : null), [slim, stored, ready]);
  if (!result) return null;
  return (
    <Link href="/me/" className="home-status">
      <span>내 길잡이 · {result.count}개 고름</span>
      <span>가장 잘 맞는 AI <span className="mark" data-ai={result.top}>{TYPES[result.top].name}</span></span>
    </Link>
  );
}
