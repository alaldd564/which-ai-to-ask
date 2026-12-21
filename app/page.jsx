import Link from 'next/link';
import data from '@/data/genrank.json';
import SourceNote from '@/components/SourceNote';
import { TYPES, formatWindow, formatWeek, josa, quickCategories } from '@/lib/site';
import { categoryShares } from '@/lib/score';

// 히어로 예시: 실제 데이터에서 카페 보기마다 "다른 AI보다 유독 자주" 꺼낸 AI.
// 각 AI에 대해 (그 AI의 언급 비중 ÷ 6개 AI 평균 비중)이 가장 큰 브랜드를 고른다.
function heroLines() {
  const cafe = data.categories.find((c) => c.key === 'places-cafes') ?? data.categories[0];
  const shares = Object.fromEntries(data.surfaces.map((s) => [s.key, categoryShares(cafe, s.key, 1) ?? {}]));
  const mean = (id) => data.surfaces.reduce((a, s) => a + (shares[s.key][id] ?? 0), 0) / data.surfaces.length;
  const lines = data.surfaces.map((s) => {
    const lift = (b) => (shares[s.key][b.id] ?? 0) / (mean(b.id) || 1);
    const best = cafe.brands.reduce((a, b) => (lift(b) > lift(a) ? b : a), cafe.brands[0]);
    return { key: s.key, ai: TYPES[s.key]?.name ?? s.name, brand: best };
  });
  return { cafe, lines };
}

export default function Home() {
  const { cafe, lines } = heroLines();
  const quick = quickCategories(data);
  const labels = quick.map((c) => c.label);

  return (
    <main id="main" className="wrap landing">
      <section className="landing-hero" aria-labelledby="hero-title">
        <div className="landing-lead">
          <h1 id="hero-title" className="display landing-title">내 취향은<br />어느 AI를 닮았을까</h1>
          <p className="landing-intro">
            같은 질문에도 AI마다 자주 꺼내는 브랜드가 달라요. {labels.slice(0, 3).join(', ')}부터 {labels.at(-1)}까지
            {' '}{quick.length}가지를 고르면, 내 선택을 가장 자주 언급하는 AI를 찾아 드려요.
          </p>
          <Link href="/test/" className="btn landing-cta">테스트 시작하기</Link>
          <p className="small muted landing-cta-note">10문항, 1분이면 끝나요. 로그인 없이 바로 결과가 나와요.</p>
        </div>

        <figure className="landing-answer">
          <p className="landing-q">&ldquo;{cafe.label} 어디가 좋아?&rdquo;라고 물으면</p>
          <p className="landing-lines">
            {lines.map((l, i) => (
              <span key={l.key}>
                {josa(l.ai, '은는')}{' '}
                <a href={l.brand.url} target="_blank" rel="noopener" className="mark" data-ai={l.key}>{l.brand.label}</a>
                {i < lines.length - 1 ? ', ' : `${josa(l.brand.label, '을를').slice(l.brand.label.length)} 유독 자주 꺼내요.`}
              </span>
            ))}
          </p>
          <figcaption className="small muted">
            다른 AI보다 언급 비중이 큰 보기 기준.{' '}
            <a href={cafe.url} target="_blank" rel="noopener">GenRank.com {cafe.name}</a>, {formatWindow(cafe.window)}
          </figcaption>
        </figure>
      </section>

      <section className="landing-block" aria-labelledby="types-title">
        <h2 id="types-title" className="display section-title">나올 수 있는 결과 6가지</h2>
        <ul className="type-list">
          {data.surfaces.map((s) => {
            const t = TYPES[s.key];
            return (
              <li key={s.key}>
                <Link href={`/type/${s.key}/`} className="type-row">
                  <span className="type-row-name"><span className="mark" data-ai={s.key}>{t?.name ?? s.name}</span>형</span>
                  <span className="type-row-nick muted">{t?.nickname}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="landing-block" aria-labelledby="data-title">
        <h2 id="data-title" className="display section-title">결과는 실제 AI 답변에서 나와요</h2>
        <p>
          <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener">GenRank.com</a>은 매주 ChatGPT, Claude, Gemini,
          구글 AI 개요, 네이버 AI 브리핑, 네이버 AI탭에 같은 질문을 하고 답변에 나온 브랜드를 셉니다.
          이 테스트는 그 가운데 최근 4주 언급 수를 써서, 내가 고른 브랜드를 어느 AI가 가장 큰 비중으로 언급했는지 계산해요.
        </p>
        <p className="small muted">
          지금 데이터: {formatWeek(data.week)} 측정. 매주 월요일에 새 측정 결과로 바뀌어요.
        </p>
      </section>

      <SourceNote />
    </main>
  );
}
