import data from '@/data/genrank.json';
import osm from '@/data/osm-spots.json';
import SourceNote from '@/components/SourceNote';
import { buildCheckIndex } from '@/lib/check';
import { slimData } from '@/lib/guide';
import { listBrands, brandPathMap } from '@/lib/brands';
import { buildNear, NEAR_KINDS, spotByKey, regionalSummary } from '@/lib/near';
import NearClient from './NearClient';
import WeeklyReminder from '@/components/WeeklyReminder';

const paths = brandPathMap(listBrands(slimData(data)));
const full = buildCheckIndex(data, paths);
const keys = Object.values(NEAR_KINDS).map((k) => k.category);
const index = { ...full, categories: full.categories.filter((c) => keys.includes(c.key)) };
const regionals = data.regional ?? {};
const spot = spotByKey('sinchon');
const example = osm.spots[spot.key] ? buildNear(index, osm.spots[spot.key], spot, { regional: regionals[spot.key] }) : null;
const rsum = regionalSummary(regionals, full.surfaces);
const snap = new Date(osm.fetchedAt).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', timeZone: 'Asia/Seoul' });

export const metadata = {
  title: 'AI 눈으로 본 우리 동네: 내 주변 카페·은행, 어느 AI가 이름을 꺼낼까',
  description: '지금 있는 곳 반경 500m의 실제 카페·은행(OpenStreetMap)을 GenRank.com이 측정한 6개 AI 답변과 겹쳐, AI마다 단골로 꺼내는 브랜드의 매장이 몇 곳인지, 가장 가까운 곳은 어디인지 보여 드려요. 같은 동네도 AI마다 다르게 보여요.',
  alternates: { canonical: '/near/' },
  openGraph: { title: 'AI 눈으로 본 우리 동네', url: '/near/', images: [{ url: '/og/near.png', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image', images: ['/og/near.png'] },
};

export default function NearPage() {
  return (
    <main id="main" className="wrap near">
      <h1 className="display cat-title">AI 눈으로 본<br />우리 동네</h1>
      <p className="cat-lede">
        AI에게 “근처 카페 추천해 줘”라고 물으면, 이 동네 매장 중 몇 곳이 답에 나올 수 있을까요?
        지금 있는 곳 반경 500m의 실제 카페·은행 지도에 GenRank.com이 매주 센 <strong>AI 6곳의 브랜드 언급</strong>을 겹쳐 보면,
        <strong> 같은 골목도 AI마다 다르게 보여요.</strong>
      </p>
      {rsum.total > 0 && (
        <p className="near-lead-fact">
          {rsum.questions}개 동네에서 &ldquo;○○ 카페 추천해 줘&rdquo;라고 물었을 때 AI 6곳이 이름을 부른 카페 {rsum.total.toLocaleString()}곳 가운데
          <strong> {rsum.solo.toLocaleString()}곳({Math.round((rsum.solo / rsum.total) * 100)}%)은 한 AI만 불렀어요.</strong>
        </p>
      )}
      <NearClient index={index} regionals={regionals} initial={example} initialLabel={spot.name} week={full.week} initialNote={`${snap} 받아 둔 지도`} />
      <WeeklyReminder title="AI 눈으로 본 우리 동네: 새 측정" path="/near/" />
      <SourceNote />
    </main>
  );
}
