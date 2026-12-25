'use client';

import { useEffect, useState } from 'react';
import MeetClient from '@/components/MeetClient';
import WalkClient from '@/components/WalkClient';

/** 홈 첫 화면: 친구와 만나기 / 혼자 걷기. 혼자 걷던 카페가 남아 있으면 그쪽을 바로 연다 */
export default function HomeMeet({ cafes, spots, starts, week }) {
  const [solo, setSolo] = useState(false);
  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem('walk-now') ?? 'null'); if (s && !s.meet && Date.now() - s.at < 3 * 3600 * 1000) setSolo(true); } catch { /* 깨진 기록은 무시 */ }
  }, []);
  return (
    <div className="mt">
      <div className="mt-tabs" role="group" aria-label="누구와 걷나요">
        <button type="button" aria-pressed={!solo} onClick={() => setSolo(false)}>친구와 만나기</button>
        <button type="button" aria-pressed={solo} onClick={() => setSolo(true)}>혼자 걷기</button>
      </div>
      {solo ? <WalkClient cafes={cafes} starts={starts} week={week} /> : <MeetClient cafes={cafes} spots={spots} week={week} initial="gwanghwamun" resume />}
    </div>
  );
}
