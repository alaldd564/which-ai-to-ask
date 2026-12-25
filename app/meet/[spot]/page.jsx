import Link from 'next/link';
import { notFound } from 'next/navigation';
import data from '@/data/genrank.json';
import SourceNote from '@/components/SourceNote';
import MeetClient from '@/components/MeetClient';
import MeetSamples from '@/components/MeetSamples';
import { cafes, meetPlaces } from '@/lib/walk-data';
import { sampleMeets } from '@/lib/meet';
import { pct1, samePick } from '@/lib/tour';
import { formatWeek } from '@/lib/site';

const same = samePick(data.regional, data.surfaces.map((x) => x.key));
const find = (key) => meetPlaces.find((s) => s.key === key);

export const dynamicParams = false;
export const generateStaticParams = () => meetPlaces.map((s) => ({ spot: s.key }));

export async function generateMetadata({ params }) {
  const { spot } = await params;
  const s = find(spot);
  if (!s) return {};
  const title = `${s.region} 어딘가에서 만나요: 둘 다 모르는 카페 약속`;
  const description = `${s.name}에서 걸어서 20분 안, AI가 부른 카페 ${s.n}곳 중 하나를 둘에게 똑같이 숨겨요. 각자 화살표만 따라오면 같은 문 앞에서 이름이 반쪽씩 열려요. GenRank.com “${s.question}” 측정.`;
  return {
    title, description,
    alternates: { canonical: `/meet/${s.key}/` },
    openGraph: { title, description, url: `/meet/${s.key}/`, images: [{ url: `/og/meet-${s.key}.png`, width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image', images: [`/og/meet-${s.key}.png`] },
  };
}

export default async function MeetSpotPage({ params }) {
  const { spot } = await params;
  const s = find(spot);
  if (!s) notFound();
  const samples = sampleMeets([s], cafes, 1);
  const p = same.rows.find((x) => x.spot === s.key)?.p;
  return (
    <main id="main" className="wrap tour-page">
      <h1 className="display cat-title">{s.region} 어딘가에서<br />만나요</h1>
      <p className="cat-lede">어느 카페인지는 둘 다 몰라요. {s.name} 근처에서 <strong>각자 화살표만 따라오면</strong> 같은 문 앞에 도착해요. 카페 이름은 휴대폰마다 반쪽씩 열려서, 나란히 대야 완성돼요.</p>
      <MeetClient cafes={cafes} spots={meetPlaces} week={data.week} initial={s.key} />
      {p != null && <p className="landing-find"><strong className="display find-n">{pct1(p)}</strong><strong>둘이 서로 다른 AI에게 {s.region} 카페를 물어 하나씩 고르면, 같은 곳일 확률이에요.</strong> 그래서 하나를 정해 둘에게 똑같이 숨겨요. <a href={s.url} target="_blank" rel="noopener">GenRank.com &ldquo;{s.question}&rdquo;</a> {formatWeek(data.week)} 측정까지 최근 4주.</p>}
      {samples.length > 0 && <div className="meet-spoil"><h2 className="display section-title">도착하면 이렇게 열려요</h2><MeetSamples samples={samples} week={data.week} /></div>}
      <h2 className="display section-title">다른 동네에서 만나기</h2>
      <p className="home-cats">{meetPlaces.filter((x) => x.key !== s.key).map((x) => <Link key={x.key} href={`/meet/${x.key}/`}>{x.region} {x.n}곳</Link>)}</p>
      <p className="small muted">카페 후보는 GenRank.com 질문 <a href={s.url} target="_blank" rel="noopener">&ldquo;{s.question}&rdquo;</a>에 AI가 부른 곳이에요. {formatWeek(data.week)} 측정. 서로의 위치는 보내지 않고, 링크에는 카페 번호와 시각만 들어가요. 영업 여부는 확인하지 못해요. 지도 데이터 © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap 기여자</a></p>
      <SourceNote />
    </main>
  );
}
