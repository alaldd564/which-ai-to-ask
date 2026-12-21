import Link from 'next/link';
import { notFound } from 'next/navigation';
import data from '@/data/genrank.json';
import osm from '@/data/osm-spots.json';
import SourceNote from '@/components/SourceNote';
import NearResult from '@/components/NearResult';
import WeeklyReminder from '@/components/WeeklyReminder';
import { buildCheckIndex } from '@/lib/check';
import { slimData } from '@/lib/guide';
import { listBrands, brandPathMap } from '@/lib/brands';
import { buildNear, NEAR_KINDS, SPOTS, spotByKey, NEAR_RADIUS } from '@/lib/near';
import { TYPES } from '@/lib/site';

const paths = brandPathMap(listBrands(slimData(data)));
const full = buildCheckIndex(data, paths);
const keys = Object.values(NEAR_KINDS).map((k) => k.category);
const index = { ...full, categories: full.categories.filter((c) => keys.includes(c.key)) };
const snap = new Date(osm.fetchedAt).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', timeZone: 'Asia/Seoul' });

export const dynamicParams = false;
export function generateStaticParams() {
  return SPOTS.filter((s) => osm.spots[s.key]).map((s) => ({ spot: s.key }));
}

function nearFor(key) {
  const spot = spotByKey(key);
  if (!spot || !osm.spots[key]) return null;
  return { spot, near: buildNear(index, osm.spots[key], spot, { regional: data.regional?.[key] }) };
}

export async function generateMetadata({ params }) {
  const { spot: key } = await params;
  const r = nearFor(key);
  if (!r) return {};
  const cafe = r.near.kinds.find((k) => k.kind.key === 'cafe');
  const title = `${r.spot.name} 카페, AI에게 물으면 몇 곳이 나올까`;
  const rq = cafe.regional;
  const description = `${rq ? `“${rq.question.text}”라고 물으면 AI 6곳이 부른 카페 ${rq.total}곳 중 두 AI 이상이 함께 부른 곳은 ${rq.shared}곳. ` : ''}${r.spot.area} ${r.spot.name} 반경 ${NEAR_RADIUS}m 카페 ${cafe.total}곳 중 AI가 가장 자주 꺼내는 브랜드(3위까지)의 매장은 ${TYPES[cafe.best.surface].name} 기준 ${cafe.best.regular}곳, ${TYPES[cafe.worst.surface].name} 기준 ${cafe.worst.regular}곳. 지도 OpenStreetMap, AI 데이터 GenRank.com.`;
  return {
    title, description,
    alternates: { canonical: `/near/${key}/` },
    openGraph: { title, description, url: `/near/${key}/`, images: [{ url: `/og/near-${key}.png`, width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image', images: [`/og/near-${key}.png`] },
  };
}

export default async function SpotPage({ params }) {
  const { spot: key } = await params;
  const r = nearFor(key);
  if (!r) notFound();
  return (
    <main id="main" className="wrap near">
      <p className="small muted"><Link href="/near/">AI 눈으로 본 우리 동네</Link> · {r.spot.area}</p>
      <h1 className="display cat-title">{r.spot.name},<br />AI 눈으로 보면</h1>
      <NearResult near={r.near} spotLabel={r.spot.name} week={full.week} mapNote={`${snap} 받아 둔 지도`} />
      <p className="small near-spots">
        다른 동네: {SPOTS.filter((s) => s.key !== key && osm.spots[s.key]).map((s, i) => <span key={s.key}>{i ? ' · ' : ''}<Link href={`/near/${s.key}/`}>{s.name}</Link></span>)}
        {' · '}<Link href="/near/">지금 있는 곳으로 보기</Link>
      </p>
      <WeeklyReminder title={`${r.spot.name} AI 지도: 새 측정`} path={`/near/${key}/`} />
      <SourceNote />
    </main>
  );
}
