import { Suspense } from 'react';
import data from '@/data/genrank.json';
import ResultClient from './ResultClient';

export const metadata = {
  title: '내 결과',
  description: '내 브랜드 취향을 가장 자주 언급한 AI와 6개 AI별 일치율을 확인하세요. 데이터: GenRank.com',
  alternates: { canonical: '/result/' },
  robots: { index: false, follow: true }, // 결과 조합 페이지는 색인하지 않음 (유형 페이지가 색인 대상)
};

export default function ResultPage() {
  return (
    <Suspense fallback={<main id="main" className="wrap"><p className="muted">결과를 계산하고 있어요.</p></main>}>
      <ResultClient data={data} />
    </Suspense>
  );
}
