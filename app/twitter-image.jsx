import data from '@/data/genrank.json';
import { slimData, surfaceFavorites } from '@/lib/guide';
import { TYPES } from '@/lib/site';
import { ogImage, OG_SIZE } from '@/lib/og';

export const alt = '같은 질문에도 AI마다 답이 달라요: 카페를 물었을 때 AI마다 유독 자주 꺼내는 이름';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';

export default async function Image() {
  const slim = slimData(data);
  const cafe = { ...slim, categories: slim.categories.filter((c) => c.key === 'places-cafes') };
  const rows = slim.surfaces.map((s) => ({ ai: s, left: TYPES[s].name, right: surfaceFavorites(cafe, s, { choicesOnly: true })[0]?.brand.label ?? '' }));
  return ogImage({ title: '같은 질문에도 AI마다 답이 달라요', rows, week: data.week, note: '“카페 어디가 좋아?”' });
}
