import data from '@/data/genrank.json';
import SourceNote from '@/components/SourceNote';
import WalkClient from '@/components/WalkClient';
import CafeWall from '@/components/CafeWall';
import { cafes, starts, walkSpots } from '@/lib/walk-data';
import { formatWeek } from '@/lib/site';

const title = '어딘지 모르는 카페로 걷기: 화살표만 따라가면 이름이 열려요';
const description = `AI가 부른 동네 카페 ${cafes.length}곳 중 하나를 이름을 가린 채 골라, 방향과 남은 거리만 보여 드려요. 도착하면 카페 이름이, 점수를 매기면 어느 AI가 불렀는지 열려요. GenRank.com 측정 데이터와 OpenStreetMap.`;
export const metadata = {
  title, description,
  alternates: { canonical: '/walk/' },
  openGraph: { title, description, url: '/walk/', images: [{ url: '/og/walk.png', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image', images: ['/og/walk.png'] },
};

export default function WalkPage() {
  return (
    <main id="main" className="wrap tour-page">
      <h1 className="display cat-title">어딘지 모르는<br />카페로 걷기</h1>
      <p className="cat-lede">걷고 싶은 만큼 시간을 고르면 화살표와 남은 거리만 나와요. 카페 이름은 <strong>40m 앞에 도착하면</strong>, 그곳을 부른 AI는 <strong>점수를 매기면</strong> 열려요.</p>
      <WalkClient cafes={cafes} starts={starts} week={data.week} />
      <h2 className="display section-title">가려진 카페 {cafes.length}곳, 하나씩 열어요</h2>
      <CafeWall cafes={cafes} />
      <h2 className="display section-title">걸어갈 수 있는 동네</h2>
      <p>역에서 걸어서 30분 안에 있는 카페 수예요. 지도에서 이름이 정확히 맞은 {cafes.length}곳만 써요.</p>
      <ul className="tour-list wk-list">
        {walkSpots.map((s) => (
          <li key={s.key}><span className="tour-list-name">{s.name}</span> <strong>{s.n}곳</strong> <a className="small" href={s.url} target="_blank" rel="noopener">GenRank.com 질문 &ldquo;{s.question}&rdquo;</a></li>
        ))}
      </ul>
      <p className="small muted">{formatWeek(data.week)} 측정. 위치는 이 휴대폰 안에서만 계산하고 어디에도 보내지 않아요. 영업 여부는 확인하지 못하니, 멀리 가기 전에는 &lsquo;그만 걷고 이름 보기&rsquo;로 확인해 주세요. 지도 데이터 © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap 기여자</a></p>
      <SourceNote />
    </main>
  );
}
