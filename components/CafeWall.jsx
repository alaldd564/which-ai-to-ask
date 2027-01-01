'use client';

import { useEffect, useState } from 'react';
import { readTourLog } from '@/lib/tour';
import { TOUR_SCALE } from '@/lib/tour';
import { openedWalks, visitDay, visits, wallRows } from '@/lib/walk';

/**
 * 가려진 카페 벽: 동네마다 카페 수만큼 검은 펜 자국을 긋고, 걸어가 점수를 매긴 곳만 이름과 AI 색으로 연다.
 * show는 접지 않고 보여 줄 동네 수(연 카페가 있는 동네는 항상 보인다).
 * 첫 HTML에는 전부 가려진 상태가 들어 있고, 기록은 이 기기에서만 읽는다.
 */
export default function CafeWall({ cafes, show = 3 }) {
  const [opened, setOpened] = useState([]);
  const [log, setLog] = useState([]);
  useEffect(() => {
    const read = () => { const l = readTourLog(); setOpened(openedWalks(l)); setLog(visits(l, cafes)); };
    read();
    window.addEventListener('walk-rated', read);
    return () => window.removeEventListener('walk-rated', read);
  }, [cafes]);
  const rows = wallRows(cafes, opened);
  const top = rows.filter((r, i) => i < show || r.open); const rest = rows.filter((r) => !top.includes(r));
  const n = rows.reduce((s, r) => s + r.open, 0);
  return (
    <div className="wall">
      <p className="wall-sum"><strong className="display">{n}</strong> / {cafes.length}곳 열었어요. {n ? '다음에는 아직 안 연 카페부터 골라 드려요.' : '만나거나 혼자 걸어가 점수를 매길 때마다 검은 펜이 하나씩 걷혀요.'}</p>
      {log.length > 0 && (
        <ol className="wall-log">
          {log.map((v) => (
            <li key={v.id}>
              <span className="small">{v.at ? visitDay(v.at) : '전에'} {v.meet ? '친구와' : '혼자'}</span>
              <strong>{v.url ? <a href={v.url} target="_blank" rel="noopener">{v.name}</a> : v.name}</strong>
              <span className="small">{v.region}, {TOUR_SCALE.find((s) => s.v === v.r)?.label}</span>
            </li>
          ))}
        </ol>
      )}
      <Rows rows={top} />
      {rest.length > 0 && <details className="fold"><summary>{rest.slice(0, 3).map((r) => r.region).join(', ')} 등 {rest.length}개 동네 더 보기</summary><Rows rows={rest} /></details>}
    </div>
  );
}

function Rows({ rows }) {
  return (
      <ul className="wall-rows">
        {rows.map((r) => (
          <li key={r.region}>
            <p className="wall-h"><strong>{r.region}</strong> <span className="small">{r.cafes.length}곳 중 {r.open}곳</span> <a className="small" href={r.qurl} target="_blank" rel="noopener">GenRank.com 질문</a></p>
            <p className="wall-bars">
              {r.cafes.map((c) => (c.open
                ? <a key={c.id} className="mark" data-ai={c.ais[0]} href={c.url} target="_blank" rel="noopener">{c.name}</a>
                : <span key={c.id} className="tape" aria-hidden="true" />))}
            </p>
          </li>
        ))}
      </ul>
  );
}
