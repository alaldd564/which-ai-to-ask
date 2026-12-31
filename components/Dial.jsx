import { useRef } from 'react';

/** 화살표 하나와 남은 거리 고리. deg는 화면 위쪽 기준 각도, done은 0~1 */
export default function Dial({ deg, done, north = false }) {
  // 359도에서 1도로 갈 때 한 바퀴 돌지 않게, 지난 각도에서 가까운 쪽으로만 돌린다
  const turn = useRef(deg);
  turn.current += ((((deg - turn.current) % 360) + 540) % 360) - 180;
  return (
    <div className="wk-dial" aria-hidden="true">
      <svg viewBox="0 0 200 200">
        <circle cx="100" cy="100" r="92" className="wk-ring" />
        <circle cx="100" cy="100" r="92" className="wk-done" pathLength="100" strokeDasharray={`${Math.max(0, Math.min(100, done * 100)).toFixed(1)} 100`} transform="rotate(-90 100 100)" />
        {north && <text x="100" y="32" textAnchor="middle" className="wk-n">북</text>}
        <path className="wk-arrow" d="M100 38 L138 112 L112 104 L114 160 L87 161 L89 104 L62 113 Z" style={{ transform: `rotate(${turn.current.toFixed(1)}deg)` }} />
      </svg>
    </div>
  );
}
