'use client';

import { useEffect, useRef, useState } from 'react';
import Dial from '@/components/Dial';
import { TYPES, formatWeek } from '@/lib/site';
import { distance } from '@/lib/near';
import { bearing, dirName, walkMinutes } from '@/lib/walk';
import { otherSide } from '@/lib/meet';

const STEPS = 80; // 0.1초씩 8초
const round = (m) => `${Math.max(10, Math.round(m / 10) * 10)}m`;

/** 두 사람이 다른 자리에서 같은 카페로 걸어오는 8초. 실제 카페와 측정값, 친구 자리만 예시 */
export default function MeetScene({ cafe, week }) {
  const [i, setI] = useState(0);
  const timer = useRef(null);
  useEffect(() => () => clearInterval(timer.current), []);
  function play() {
    clearInterval(timer.current); setI(0);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setI(STEPS); return; }
    let n = 0;
    timer.current = setInterval(() => { n += 1; setI(n); if (n >= STEPS) clearInterval(timer.current); }, 100);
  }
  const done = i >= STEPS; const k = i / STEPS;
  const people = [['나', cafe.station], ['친구', otherSide(cafe, cafe.station)]].map(([who, from]) => ({ who, deg: bearing(from, cafe), d: distance(from, cafe) * (1 - k) }));
  const ai = TYPES[cafe.ais[0]].name;
  return (
    <div className="ms">
      <div className="ms-pair">
        {people.map((p) => (
          <figure key={p.who} className="ms-phone">
            <figcaption>{p.who}</figcaption>
            <Dial deg={p.deg} done={k} />
            <p className="display ms-left">{done ? '도착' : round(p.d)}</p>
            <p className="small">{done ? '같은 문 앞' : `${dirName(p.deg)}쪽, ${walkMinutes(p.d)}분`}</p>
          </figure>
        ))}
      </div>
      <p className="ms-door" aria-live="polite">{done ? <span className="wk-open display">{cafe.name}</span> : <span className="tape ms-tape" role="img" aria-label="도착하면 카페 이름이 열려요" />}</p>
      {done && <p className="ms-why">{ai}만 부른 카페예요. <a href={cafe.qurl} target="_blank" rel="noopener">GenRank.com 질문 &ldquo;{cafe.question}&rdquo;</a>에 <span className="mark mark-sweep" data-ai={cafe.ais[0]}>{ai}</span> 답변 {cafe.trials ? `${cafe.trials}번 중 ` : ''}{cafe.times}번. {formatWeek(week)} 측정</p>}
      <button type="button" className="btn btn-ghost ht-go" onClick={play} disabled={i > 0 && !done}>{done ? '다시 보기' : i ? '걸어가는 중' : '8초 만에 만나 보기'}</button>
    </div>
  );
}
