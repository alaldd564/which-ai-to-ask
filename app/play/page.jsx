import data from '@/data/genrank.json';
import SourceNote from '@/components/SourceNote';
import { slimData } from '@/lib/guide';
import { buildQuiz } from '@/lib/quiz';
import { CALC_NOTE, SITE, formatWeek, formatWindow } from '@/lib/site';
import PlayClient from './PlayClient';

const slim = slimData(data);
const quiz = buildQuiz(slim, data.week);

const title = `이 답은 어느 AI가 했을까? 이번 주 5문제 (${formatWeek(data.week)})`;
const description = 'ChatGPT, Claude, Gemini, 구글 AI 개요, 네이버 AI 브리핑·AI탭. 같은 질문에 어느 AI가 그 이름을 가장 자주 꺼냈는지 맞혀 보세요. GenRank.com 측정 데이터로 매주 월요일 새 문제.';

export const metadata = {
  title,
  description,
  alternates: { canonical: '/play/' },
  openGraph: { title, description, url: '/play/', images: [{ url: '/og/play.png', width: 1200, height: 630, alt: title }] },
  twitter: { card: 'summary_large_image', title, description, images: ['/og/play.png'] },
};

export default function PlayPage() {
  return (
    <main id="main" className="wrap play">
      {quiz.length === 0 ? (
        <>
          <h1 className="display cat-title">이 답은 어느 AI가 했을까?</h1>
          <p className="notice-inline" role="status">이번 주 데이터로는 정답이 뚜렷한 문제를 만들지 못했어요. 다음 주 월요일 갱신 뒤 다시 와 주세요.</p>
        </>
      ) : (
        <PlayClient
          quiz={quiz}
          week={data.week}
          weekLabel={formatWeek(data.week)}
          windowLabel={formatWindow(slim.categories[0]?.window)}
          url={`${SITE.url}/play/`}
        />
      )}
      <SourceNote extra={<p>정답은 그 주 GenRank.com 측정에서 AI마다 해당 이름을 언급한 횟수로 정해요. 같은 카테고리는 AI마다 같은 수의 질문에 답했어요. {CALC_NOTE}</p>} />
    </main>
  );
}
