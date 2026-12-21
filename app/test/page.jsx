import data from '@/data/genrank.json';
import TestClient from './TestClient';
import { quickCategories } from '@/lib/site';

export const metadata = {
  title: '테스트',
  description: `카페, 라면, OTT, 여행지 등 ${quickCategories(data).length}가지 취향을 골라 보세요. 내 선택을 가장 자주 언급하는 AI를 찾아 드려요.`,
  alternates: { canonical: '/test/' },
};

export default function TestPage() {
  // 클라이언트에는 화면에 필요한 만큼만 넘긴다
  const categories = quickCategories(data).map((c) => ({
    key: c.key, label: c.label, question: c.question,
    brands: c.brands.map((b) => ({ id: b.id, label: b.label })),
  }));
  return <TestClient categories={categories} />;
}
