import Link from 'next/link';
import { TYPES, josa } from '@/lib/site';
import { TOUR_SCALE, tourResult } from '@/lib/tour';

/** 다녀오기 전에도 끝 화면을 볼 수 있게: 실제 이번 주 투어에 예시 점수를 넣은 결과. 카페마다 GenRank.com 가게 페이지를 붙인다 */
export default function SampleResult({ spot, tour, ratings, weekLabel }) {
  const result = tourResult(tour, ratings);
  if (result.status !== 'ok') return null;
  const best = result.best[0];
  return (
    <div className="sample">
      <p className="sample-top">
        {tour.region} 카페 {result.visited}곳을 다녀온 사람이라면: <span className="mark" data-ai={best}>{TYPES[best].name}</span>에게 물어보세요
      </p>
      <ul className="sample-list">
        {tour.stops.map((st, i) => ratings[i] > 0 && (
          <li key={st.label}>
            <span className="sample-shop"><a href={st.shop.url} target="_blank" rel="noopener">{st.shop.name}</a> <span className="small muted">GenRank.com</span></span>
            <span className="sample-score">{TOUR_SCALE.find((s) => s.v === ratings[i]).label}</span>
            <span className="small sample-ai"><span className="mark" data-ai={st.surface}>{TYPES[st.surface].name}</span>{josa(TYPES[st.surface].name, '이가').slice(TYPES[st.surface].name.length)} {st.trials}번 중 {st.mentions}번 부름</span>
          </li>
        ))}
      </ul>
      <p className="small muted">
        점수는 예시이고, 카페와 부른 횟수는 {weekLabel} 측정 그대로예요 (<a href={tour.question.url} target="_blank" rel="noopener">GenRank.com 질문 &ldquo;{tour.question.text}&rdquo;</a>). {tour.region} 투어를 할 분에겐 스포일러예요. <Link href={`/tour/${spot.key}/`}>{tour.region} 투어</Link>
      </p>
    </div>
  );
}
