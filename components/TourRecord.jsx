'use client';

import { useEffect, useState } from 'react';
import { TYPES } from '@/lib/site';
import { TALLY_MIN, readTourLog, tallyTourLog } from '@/lib/tour';

const verdict = (t) => {
  if (t.best) return <>지금까지는 <span className="mark" data-ai={t.best}>{TYPES[t.best].name}</span>의 고르는 눈이 가장 잘 맞아요.</>;
  if (t.cafes < TALLY_MIN) return `${TALLY_MIN}곳부터 어느 AI의 눈이 내 입맛에 맞는지 견줘 드려요.`;
  if (t.order[0].avg < 2) return '아직 마음에 든 곳이 없었네요. 다른 카페로 더 걸어 보세요.';
  return '아직 어느 한 AI가 앞서지 않아요. 다른 카페로 더 걸어 보세요.';
};

/** 내 카페 기록: 이름표를 연 투어의 점수를 동네와 주를 넘어 모아 AI별 평균으로 보여 준다. 기록이 없으면 아무것도 그리지 않는다 */
export default function TourRecord({ version = 0, min = 1, as: H = 'h2' }) {
  const [t, setT] = useState(null);
  useEffect(() => { setT(tallyTourLog(readTourLog())); }, [version]);
  if (!t || !t.cafes || t.tours < min) return null;
  return (
    <section className="trec" aria-label="내 카페 기록">
      <H className="trec-h">내 카페 기록</H>
      <p>동네 {t.regions}곳에서 카페 {t.cafes}곳. {verdict(t)}</p>
      <ol className="bars" aria-label="AI별 누적 평균 점수 (3점 만점)">
        {t.order.map((x) => (
          <li key={x.surface} className="bar" data-top={String(x.surface === t.order[0].surface)}>
            <span className="bar-name">{TYPES[x.surface].name}</span>
            <span className="bar-track" aria-hidden="true"><span className="bar-fill" style={{ width: `${(x.avg / 3) * 100}%`, '--hl': TYPES[x.surface].color }} /></span>
            <span className="bar-rate">{x.avg.toFixed(1)}점</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
