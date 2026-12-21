import Link from 'next/link';
import { notFound } from 'next/navigation';
import data from '@/data/genrank.json';
import SourceNote from '@/components/SourceNote';
import TourClient from '@/components/TourClient';
import WeeklyReminder from '@/components/WeeklyReminder';
import { buildTour, tourSpots, spotByKey } from '@/lib/tour';
import { formatWeek } from '@/lib/site';

const surfaces = data.surfaces.map((s) => s.key);
const regionals = data.regional ?? {};

function tourFor(key) {
  const spot = spotByKey(key);
  if (!spot || !regionals[key]) return null;
  const tour = buildTour(regionals[key], surfaces, { seed: data.week });
  return tour ? { spot, tour } : null;
}

export const dynamicParams = false;
export function generateStaticParams() {
  return tourSpots(regionals).filter((s) => tourFor(s.key)).map((s) => ({ spot: s.key }));
}

export async function generateMetadata({ params }) {
  const { spot: key } = await params;
  const r = tourFor(key);
  if (!r) return {};
  const title = `${r.tour.region} 카페 블라인드 투어: AI 6곳이 한 곳씩 고른 카페`;
  const description = `“${r.tour.question.text}”에 AI 6곳이 각자 고른 카페 ${r.tour.stops.length}곳(${r.tour.stops.map((s) => s.shop.name).join(', ')}). 어느 AI가 골랐는지 가리고 다녀온 뒤 점수를 매기면, ${r.tour.region}에서 내 입맛에 맞는 AI를 알려 드려요. 데이터 GenRank.com.`;
  return {
    title, description,
    alternates: { canonical: `/tour/${key}/` },
    openGraph: { title, description, url: `/tour/${key}/`, images: [{ url: `/og/tour-${key}.png`, width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image', images: [`/og/tour-${key}.png`] },
  };
}

export default async function TourSpotPage({ params }) {
  const { spot: key } = await params;
  const r = tourFor(key);
  if (!r) notFound();
  return (
    <main id="main" className="wrap tour-page">
      <p className="small muted"><Link href="/tour/">AI 블라인드 카페 투어</Link> · {r.spot.area} · {formatWeek(data.week)} 측정</p>
      <h1 className="display cat-title">{r.tour.region} 카페,<br />이름표 가리고<br />AI 고르기</h1>
      <p className="cat-lede">
        AI 6곳에게 &ldquo;{r.tour.question.text}&rdquo;라고 물었을 때 <strong>각자 한 곳씩 고른 카페</strong>예요.
        어느 AI가 고른 곳인지는 가려 뒀어요. 두 곳 이상 다녀와서 점수를 매기면, {r.tour.region}에서 <strong>내 입맛에 맞는 AI</strong>를 열어 보여 드려요.
      </p>
      <TourClient spot={{ key, name: r.spot.name }} tour={r.tour} week={data.week} />
      <WeeklyReminder title={`${r.tour.region} 카페 투어: AI가 고른 카페가 바뀌었는지 확인`} path={`/tour/${key}/`} label="매주 월요일 새 측정 알림 받기" />
      <SourceNote />
    </main>
  );
}
