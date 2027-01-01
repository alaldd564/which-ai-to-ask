'use client';

import { useEffect, useRef, useState } from 'react';
import { TYPES, formatWeek } from '@/lib/site';
import { distance } from '@/lib/near';
import { bearing } from '@/lib/walk';
import { halves, otherSide } from '@/lib/meet';

const PLAY_MS = 6000;
const CX = 180; const CY = 106; const RX = 136; const RY = 50;
const round = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${Math.max(10, Math.round(m / 10) * 10)}m`);

/** 이름표: 화살표가 위아래에 가까우면 바깥 옆에 붙여 그림 높이를 줄인다. 첫 화면에 '숨기기' 버튼까지 들어가야 한다 */
function label({ x, y }) {
  if (Math.abs(x - CX) < Math.abs(y - CY) * 2.04) return x < CX ? { x: -25, y: 5, textAnchor: 'end' } : { x: 25, y: 5, textAnchor: 'start' };
  return { y: y < CY ? -29 : 38, textAnchor: 'middle' };
}

/** 출발한 방향(카페에서 본 방위각)을 무대 위 자리로. near 1이면 처음 자리, 0이면 카페 앞 */
function place(from, near) {
  const t = (from * Math.PI) / 180; const r = 0.5 + near * 0.5;
  const x = CX + Math.sin(t) * RX * r; const y = CY - Math.cos(t) * RY * r;
  return { x, y, turn: (Math.atan2(CX - x, y - CY) * 180) / Math.PI };
}

/**
 * 지도 없는 지도: 가운데 검은 펜 자국이 카페, 두 화살표가 나와 친구.
 * sample이 있으면 그 동네 실제 카페의 방향과 거리로 그리고 6초 미리 보기를 할 수 있다. 없으면 숨긴 약속이라 방향을 알려 주지 않는다.
 */
export default function MeetStage({ sample = null, week, onSeen }) {
  const [k, setK] = useState(0);
  const raf = useRef(0);
  useEffect(() => { setK(0); return () => cancelAnimationFrame(raf.current); }, [sample?.id]);

  function play() {
    onSeen?.(sample.id);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setK(1); return; }
    const t0 = performance.now();
    const step = (t) => { const p = Math.min(1, (t - t0) / PLAY_MS); setK(p); if (p < 1) raf.current = requestAnimationFrame(step); };
    raf.current = requestAnimationFrame(step);
  }

  const from = sample ? [sample.station, otherSide(sample, sample.station)] : null;
  const people = ['나', '친구'].map((who, i) => ({ who, ...place(from ? bearing(sample, from[i]) : [285, 75][i], 1 - k), d: from ? distance(from[i], sample) * (1 - k) : null }));
  const done = k >= 1; const moving = k > 0 && !done;
  const parts = sample ? halves(sample.name) : null;
  const ai = sample ? TYPES[sample.ais[0]].name : '';

  return (
    <div className={`st${done ? ' st-done' : ''}${moving ? ' st-moving' : ''}`}>
      {done ? (
        <div className="st-open" role="status">
          <p className="small">같은 문 앞, 이름은 휴대폰마다 반쪽씩</p>
          <p className="display st-pair" style={{ '--n': [...sample.name].length }}><a href={sample.url} target="_blank" rel="noopener" aria-label={sample.name}><span className="st-ph st-l">{parts[0]}</span><span className="st-ph st-r">{parts[1]}</span></a></p>
          <p className="small"><span className="mark mark-sweep" data-ai={sample.ais[0]}>{ai}</span>만 {sample.trials ? `${sample.trials}번 중 ` : ''}{sample.times}번 불렀어요. <a href={sample.qurl} target="_blank" rel="noopener">GenRank.com &ldquo;{sample.question}&rdquo;</a> {formatWeek(week)} 측정</p>
        </div>
      ) : (
        <svg viewBox={sample ? '0 22 360 168' : '0 30 360 132'} role="img" aria-label={sample ? `${sample.region}의 가려진 카페 하나를 나와 친구의 화살표가 함께 가리켜요. 나는 ${round(people[0].d)}, 친구는 ${round(people[1].d)} 남았어요.` : '가려진 카페 하나를 나와 친구의 화살표가 함께 가리켜요.'}>
          {people.map((p) => <line key={p.who} className="st-line" x1={p.x} y1={p.y} x2={CX} y2={CY} />)}
          <path key={sample?.id ?? 'hidden'} className="st-pen" pathLength="1" d="M104 98 C140 91 176 102 257 94 M107 114 C160 106 200 118 254 110" />
          {people.map((p) => (
            <g key={p.who} className="st-who" style={{ transform: `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)` }}>
              <path className="st-arrow" d="M0 -21 L17 16 L0 7 L-17 16 Z" style={{ transform: `rotate(${p.turn.toFixed(1)}deg)` }} />
              <text {...label(p)}>{p.who}{p.d === null ? '' : ` ${round(p.d)}`}</text>
            </g>
          ))}
        </svg>
      )}
      {sample && <button type="button" className="st-play" onClick={play} disabled={moving}>{done ? '다시 보기' : moving ? '걸어가는 중' : '6초 만에 만나 보기'}</button>}
    </div>
  );
}
