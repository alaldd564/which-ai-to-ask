import Link from 'next/link';
import data from '@/data/genrank.json';
import SourceNote from '@/components/SourceNote';
import HomeTour from '@/components/HomeTour';
import TourFacts from '@/components/TourFacts';
import { buildTour, tourSpots, regionalFacts } from '@/lib/tour';
import { regionalSummary } from '@/lib/near';
import { formatWeek } from '@/lib/site';

const surfaces = data.surfaces.map((s) => s.key);
const regionals = data.regional ?? {};
const tours = tourSpots(regionals).map((s) => ({ spot: s, tour: buildTour(regionals[s.key], surfaces, { seed: data.week }) })).filter((x) => x.tour);

// 어느 AI가 골랐는지는 화면으로 넘기지 않는다
const pickTours = tours.map(({ spot, tour }) => ({ key: spot.key, name: spot.name, region: tour.region, lat: spot.lat, lon: spot.lon, question: tour.question.text, url: tour.question.url, stops: tour.stops.map((st) => ({ label: st.label, name: st.shop.name })) }));
const facts = regionalFacts(regionals, surfaces);
const rsum = regionalSummary(regionals, surfaces);

export const metadata = {
  title: 'AI 블라인드 카페 투어: 어느 AI가 고른 카페인지 가리고 다녀오기',
  description: `“○○ 카페 추천해 줘”에 AI 6곳이 각자 한 곳씩 고른 동네 카페를, 어느 AI가 골랐는지 가린 채 다녀와 점수를 매기면 내 입맛에 맞는 AI를 알려 드려요. ${tours.length}개 동네, GenRank.com 측정 데이터.`,
  alternates: { canonical: '/tour/' },
  openGraph: { title: 'AI 블라인드 카페 투어', url: '/tour/', images: [{ url: '/og/tour.png', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image', images: ['/og/tour.png'] },
};

export default function TourIndex() {
  return (
    <main id="main" className="wrap tour-page">
      <h1 className="display cat-title">AI 이름표를<br />가린 카페 투어</h1>
      <p className="cat-lede">
        같은 &ldquo;종로 카페 추천해 줘&rdquo;에도 AI마다 고르는 가게가 달라요. AI 6곳이 한 곳씩 고른 카페를
        <strong> 어느 AI가 골랐는지 모른 채</strong> 다녀오고 점수를 매기면, 그 동네에서 <strong>내 입맛에 맞는 AI</strong>가 드러나요.
        블라인드 테스트를 AI 추천에 해 보는 거예요.
      </p>
      <HomeTour tours={pickTours} week={data.week} initial="gwanghwamun" />
      <h2 className="display section-title">동네별 투어</h2>
      <ul className="tour-list">
        {tours.map(({ spot, tour }) => (
          <li key={spot.key}>
            <Link href={`/tour/${spot.key}/`} className="tour-list-link">
              <span className="tour-list-name">{tour.region}</span>
              <span className="small muted">{spot.name} 근처 · 카페 {tour.stops.length}곳 · {tour.stops.slice(0, 2).map((s) => s.shop.name).join(', ')} …</span>
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="display section-title">AI끼리 이렇게 안 겹쳐요</h2>
      <TourFacts facts={facts} questions={rsum.questions} soloTotal={rsum.solo} week={data.week} />
      <p className="small muted">{formatWeek(data.week)} 측정 · 가게는 GenRank.com 지역 질문에서 AI가 최근 4주 이름을 부른 곳이에요. 매주 새 측정으로 바뀌어요.</p>
      <SourceNote />
    </main>
  );
}
