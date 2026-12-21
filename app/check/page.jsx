import data from '@/data/genrank.json';
import SourceNote from '@/components/SourceNote';
import CheckResult from '@/components/CheckResult';
import { buildCheckIndex, checkAnswer, CHECK_EXAMPLE } from '@/lib/check';
import { slimData } from '@/lib/guide';
import { listBrands, brandPathMap } from '@/lib/brands';
import { formatWeek } from '@/lib/site';
import CheckClient from './CheckClient';

const paths = brandPathMap(listBrands(slimData(data)));
const index = buildCheckIndex(data, paths);

const EXAMPLE = CHECK_EXAMPLE;
const example = checkAnswer(index, EXAMPLE, { from: 'chatgpt' });

export const metadata = {
  title: '받은 AI 답 점검: 다른 AI라면 뭐라고 했을까',
  description: 'AI에게 받은 카페·라면·선크림 추천 답을 붙여 넣으면, GenRank.com이 매주 측정한 6개 AI 답변과 견줘 어느 AI의 평소 답과 닮았는지, 빠진 이름은 무엇인지, 두 번째로 물어볼 AI는 누구인지 알려 드려요.',
  alternates: { canonical: '/check/' },
  openGraph: { title: '받은 AI 답 점검: 다른 AI라면 뭐라고 했을까', url: '/check/', images: [{ url: '/og/check.png', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image', images: ['/og/check.png'] },
};

export default function CheckPage() {
  return (
    <main id="main" className="wrap check">
      <h1 className="display cat-title">받은 AI 답,<br />다른 AI라면?</h1>
      <p className="cat-lede">
        AI에게 받은 추천 답을 붙여 넣으세요. GenRank.com이 매주 6개 AI에 같은 질문을 해서 센 언급 수와 견줘,
        이 답이 <strong>어느 AI의 평소 답과 닮았는지</strong>, 다른 AI들이 자주 꺼내는데 <strong>빠진 이름</strong>은 무엇인지,
        <strong> 두 번째 의견을 누구에게</strong> 물으면 좋을지 알려 드려요.
      </p>
      <CheckClient index={index} example={EXAMPLE} />

      {example.status === 'ok' && (
        <section className="ck-example" aria-labelledby="ck-ex-title">
          <h2 id="ck-ex-title" className="display section-title">예시: ChatGPT에게 받은 카페 답이라면</h2>
          <blockquote className="ck-quote">{EXAMPLE}</blockquote>
          <p className="small muted">위 문장은 이 서비스가 쓴 예시예요(실제 AI 답 아님). 결과는 {formatWeek(index.week)} 측정 데이터로 계산했어요.</p>
          <CheckResult result={example} from="chatgpt" />
        </section>
      )}
      <SourceNote />
    </main>
  );
}
