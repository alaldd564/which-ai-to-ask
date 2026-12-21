import data from '@/data/genrank.json';
import { slimData, surfaceFavorites } from '@/lib/guide';
import { TYPES, TYPE_KEYS, josa } from '@/lib/site';
import { ogImage, OG_SIZE } from '@/lib/og';

const slim = slimData(data);
export const alt = 'AI가 다른 AI보다 유독 자주 꺼내는 브랜드';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';

export function generateStaticParams() {
  return TYPE_KEYS.map((key) => ({ key }));
}

export default async function Image({ params }) {
  const { key } = await params;
  const rows = surfaceFavorites(slim, key, { choicesOnly: true }).slice(0, 5).map((f) => ({
    ai: key, left: f.category.label, right: `${f.brand.label} ${f.lift.toFixed(1)}배`,
  }));
  return ogImage({ title: `${josa(TYPES[key].name, '이가')} 유독 자주 꺼내는 이름`, rows, week: data.week, note: '6개 AI 평균 대비' });
}
