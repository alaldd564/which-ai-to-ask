import data from '@/data/genrank.json';
import { slimData } from '@/lib/guide';
import SourceNote from '@/components/SourceNote';
import StartClient from './StartClient';

const slim = slimData(data);
const quick = slim.categories.filter((c) => c.quick);

const title = `취향 ${quick.length}가지로 찾는 내 AI 추천 길잡이`;
const description = `카페, 라면, OTT, 여행지 등 ${quick.length}가지 취향을 한 번에 골라 내 AI 추천 길잡이를 만들어 보세요. 데이터: GenRank.com`;
export const metadata = {
  title, description,
  alternates: { canonical: '/start/' },
  openGraph: { title, description, url: '/start/', images: [{ url: '/og/start.png', width: 1200, height: 630, alt: title }] },
  twitter: { card: 'summary_large_image', title, description, images: ['/og/start.png'] },
};

export default function StartPage() {
  // 클라이언트에는 질문과 큐레이션 선택지만 넘긴다
  const categories = quick.map((c) => ({
    key: c.key, label: c.label, question: c.question, url: c.url,
    brands: c.pool.filter((b) => b.choice).map((b) => ({ id: b.id, label: b.label })),
  }));
  return <StartClient categories={categories}><SourceNote /></StartClient>;
}
