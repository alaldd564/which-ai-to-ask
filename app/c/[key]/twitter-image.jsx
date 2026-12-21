import data from '@/data/genrank.json';
import { slimData, topBrandBySurface } from '@/lib/guide';
import { TYPES } from '@/lib/site';
import { ogImage, OG_SIZE } from '@/lib/og';

const slim = slimData(data);
export const alt = '카테고리별로 AI마다 가장 자주 꺼낸 브랜드';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';

export function generateStaticParams() {
  return slim.categories.map((c) => ({ key: c.key }));
}

export default async function Image({ params }) {
  const { key } = await params;
  const c = slim.categories.find((x) => x.key === key);
  const rows = topBrandBySurface(slim, c).map((t) => ({ ai: t.surface, left: TYPES[t.surface].name, right: t.brand.label }));
  return ogImage({ title: `${c.label} 추천, 어느 AI에게 물어볼까`, rows, week: data.week, note: 'AI마다 가장 자주 꺼낸 이름' });
}
