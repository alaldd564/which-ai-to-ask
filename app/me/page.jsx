import { Suspense } from 'react';
import data from '@/data/genrank.json';
import { slimData } from '@/lib/guide';
import MeClient from './MeClient';
import WeeklyReminder from '@/components/WeeklyReminder';

export const metadata = {
  title: '내 길잡이',
  description: '내가 고른 취향으로, 카테고리마다 어느 AI에게 물어보면 좋을지와 나에게 가장 잘 맞는 AI를 모아 봐요. 데이터: GenRank.com',
  alternates: { canonical: '/me/' },
  robots: { index: false, follow: true }, // 사람마다 다른 화면이라 색인하지 않음 (카테고리·AI 페이지가 색인 대상)
};

const slim = slimData(data);

export default function MePage() {
  return (
    <Suspense fallback={<main id="main" className="wrap"><p className="muted">길잡이를 불러오고 있어요.</p></main>}>
      <MeClient slim={slim} />
      <div className="wrap"><WeeklyReminder title="내 길잡이: 물어볼 AI가 바뀌었는지 확인" path="/me/" /></div>
    </Suspense>
  );
}
