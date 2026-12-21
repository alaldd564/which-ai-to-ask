import Link from 'next/link';
import data from '@/data/genrank.json';
import SourceNote from '@/components/SourceNote';
import HomeStatus from '@/components/HomeStatus';
import HomeQuick from '@/components/HomeQuick';
import { slimData, surfaceFavorites, leaderSpread } from '@/lib/guide';
import { buildFindings, rankOneMap } from '@/lib/findings';
import { buildQuiz } from '@/lib/quiz';
import { buildMoments } from '@/lib/moments';
import { buildCheckIndex, checkAnswer, CHECK_EXAMPLE } from '@/lib/check';
import { listBrands, brandPathMap } from '@/lib/brands';
import { askPrompt } from '@/lib/ask';
import AskAI from '@/components/AskAI';
import { NearMap } from '@/components/NearResult';
import osm from '@/data/osm-spots.json';
import { buildTour, tourSpots } from '@/lib/tour';
import { buildNear, nearSummary, regionalSummary, spotByKey, NEAR_KINDS, NEAR_RADIUS } from '@/lib/near';
import { SITE, TYPES, TYPE_KEYS, formatWindow, formatWeek, josa } from '@/lib/site';

const slim = slimData(data);
const findings = buildFindings(slim, rankOneMap(data));
const quiz = buildQuiz(slim, data.week);
const moments = buildMoments(slim);
const brandPaths = brandPathMap(listBrands(slim));
const checkIndex = buildCheckIndex(data, brandPaths);
const checkEx = checkAnswer(checkIndex, CHECK_EXAMPLE, { from: 'chatgpt' });
// 내 주변 예시: 미리 받아 둔 광화문역 지도 + 13개 동네 합계
const nearIndex = { ...checkIndex, categories: checkIndex.categories.filter((c) => Object.values(NEAR_KINDS).some((k) => k.category === c.key)) };
const nearSpot = spotByKey('gwanghwamun');
const nearCafe = osm.spots[nearSpot.key] ? buildNear(nearIndex, osm.spots[nearSpot.key], nearSpot).kinds.find((k) => k.kind.key === 'cafe') : null;
const nearSum = nearSummary(nearIndex, osm.spots);
const rsum = regionalSummary(data.regional ?? {}, slim.surfaces);
const quizFirst = quiz[0]?.type === 'who' ? `${josa(quiz[0].brand.label, '을를')} 가장 자주 꺼낸 AI는?` : null;

// 히어로 예시: 카페에서 AI마다 "다른 AI보다 유독 자주" 꺼낸 보기 브랜드
function heroLines() {
  const cafe = slim.categories.find((c) => c.key === 'places-cafes') ?? slim.categories[0];
  const one = { ...slim, categories: [cafe] };
  return {
    cafe,
    lines: slim.surfaces.map((s) => ({ key: s, ai: TYPES[s].name, brand: surfaceFavorites(one, s, { choicesOnly: true })[0].brand })),
  };
}

const tourSurfaces = data.surfaces.map((s) => s.key);
const tourList = tourSpots(data.regional ?? {});
const tourCount = tourList.length;
const homeTour = (() => {
  const spot = tourList.find((s) => s.key === 'gwanghwamun') ?? tourList[0];
  const tour = spot ? buildTour(data.regional[spot.key], tourSurfaces, { seed: data.week }) : null;
  return tour ? { spot, tour } : null;
})();

export default function Home() {
  const { cafe, lines } = heroLines();
  const quick = slim.categories.filter((c) => c.quick);

  // 검색엔진용 구조화 데이터: 사이트 소개와 카테고리 목록
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', name: SITE.name, url: SITE.url, description: SITE.description, inLanguage: 'ko-KR' },
      {
        '@type': 'ItemList', name: '카테고리별 AI 추천 길잡이',
        itemListElement: slim.categories.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: `${c.label} 추천, 어느 AI에게 물어볼까`, url: `${SITE.url}/c/${c.key}/` })),
      },
    ],
  };

  return (
    <main id="main" className="wrap landing">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <section className="landing-hero" aria-labelledby="hero-title">
        <div className="landing-lead">
          <h1 id="hero-title" className="display landing-title">같은 질문,<br />같은 동네도<br />AI마다 달라요</h1>
          <p className="landing-intro">
            AI에게 묻기 직전, 좋아하는 브랜드 하나만 누르세요. 그 취향을 가장 자주 꺼내는 AI로 질문을 넘겨 드려요.
          </p>
          {rsum.total > 0 && (
            <p className="home-headline">
              <span className="small muted">이번 주 발견 · {rsum.questions}개 동네 질문 · {formatWeek(slim.week)} 측정</span>
              <Link href="/tour/">
                &ldquo;○○ 카페 추천해 줘&rdquo;에 AI 6곳이 부른 카페 {rsum.total.toLocaleString()}곳 중 {Math.round((rsum.solo / rsum.total) * 100)}%는 한 AI만 불렀어요. 이름표를 가리고 다녀와 보세요
              </Link>
            </p>
          )}
          <HomeStatus slim={slim} />
        </div>

        <HomeQuick categories={quick} surfaces={slim.surfaces} />

        <div className="landing-more">
          <div className="landing-ctas">
            <Link href="/start/" className="btn btn-ghost">{quick.length}문항 한 번에</Link>
            <Link href="#categories" className="btn btn-ghost">카테고리 {slim.categories.length}개</Link>
          </div>
          <p className="small muted landing-cta-note">
            매주 월요일 새 측정이 반영돼요. 다시 들어오면 내 길잡이에서 바뀐 곳을 알려 드려요.
          </p>
        </div>
      </section>

      {homeTour && (
        <section className="landing-block home-tour" aria-labelledby="home-tour-title">
          <h2 id="home-tour-title" className="display section-title">AI 이름표를 가린 카페 투어</h2>
          <p>
            AI 6곳에게 &ldquo;{homeTour.tour.question.text}&rdquo;라고 물으면 각자 다른 카페를 골라요. 어느 AI가 골랐는지 가린 채 다녀와서 점수를 매기면,
            그 동네에서 내 입맛에 맞는 AI가 드러나요. AI 추천을 블라인드 테스트하는 거예요.
          </p>
          <ol className="tour-mini" aria-label={`${homeTour.tour.region} 투어 카페`}>
            {homeTour.tour.stops.map((st) => <li key={st.label}><span className="tour-label" aria-hidden="true">{st.label}</span> {st.shop.name}</li>)}
          </ol>
          <div className="landing-ctas">
            <Link href={`/tour/${homeTour.spot.key}/`} className="btn">{homeTour.tour.region} 투어 시작</Link>
            <Link href="/tour/" className="btn btn-ghost">다른 동네 {tourCount - 1}곳</Link>
          </div>
        </section>
      )}

      {nearCafe && (
        <section className="landing-block home-near" aria-labelledby="home-near-title">
          <h2 id="home-near-title" className="display section-title">AI 눈으로 본 우리 동네</h2>
          <p>
            “{nearSpot.name} 근처 카페 추천해 줘”라고 물으면 어느 매장이 나올까요? {nearSpot.name} 반경 {NEAR_RADIUS}m 카페 {nearCafe.total}곳을
            지도에 놓고 AI마다 단골로 꺼내는 브랜드(3위까지)의 매장을 칠하면,{' '}
            <span className="mark" data-ai={nearCafe.best.surface}>{TYPES[nearCafe.best.surface].name}</span> {nearCafe.best.regular}곳,{' '}
            <span className="mark" data-ai={nearCafe.worst.surface}>{TYPES[nearCafe.worst.surface].name}</span> {nearCafe.worst.regular}곳이에요.
          </p>
          <div className="home-near-maps">
            {[nearCafe.best.surface, nearCafe.worst.surface].map((s) => (
              <figure key={s} className="home-near-fig">
                <NearMap k={nearCafe} center={nearSpot} surface={s} label={nearSpot.name} />
                <figcaption className="small"><span className="mark" data-ai={s}>{TYPES[s].name}</span> 단골 매장 {nearCafe.bySurface.find((x) => x.surface === s).regular}곳</figcaption>
              </figure>
            ))}
          </div>
          <Link href="/near/" className="btn">지금 있는 곳, AI 눈으로 보기</Link>
          <p className="small muted">
            {nearSum.spots}개 동네를 합치면 카페 {nearSum.total}곳 가운데 AI 답에 자주 나오는 10개 브랜드의 매장은 {nearSum.branded}곳이고, 나머지 {nearSum.local}곳은 동네 가게예요.
            지도 © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap 기여자</a> · AI 데이터 <a href={nearCafe.category.url} target="_blank" rel="noopener">GenRank.com {nearCafe.category.name}</a> {formatWeek(slim.week)} 측정
          </p>
        </section>
      )}

      {checkEx.status === 'ok' && (
        <section className="landing-block home-check" aria-labelledby="home-check-title">
          <h2 id="home-check-title" className="display section-title">받은 답, 다른 AI라면?</h2>
          <p>AI에게 받은 추천 답을 붙여 넣으면, 6개 AI의 실제 답변 데이터와 견줘 빠진 이름과 두 번째로 물어볼 AI를 알려 드려요.</p>
          <div className="home-check-card">
            <p className="small muted">예시: ChatGPT에게 받은 카페 답 (이 서비스가 쓴 문장)</p>
            <p className="home-check-q">&ldquo;{josa(checkEx.found.map((b) => b.label).join(', '), '을를')} 추천드릴게요.&rdquo;</p>
            <ul className="home-check-out">
              <li>평소 <span className="mark" data-ai={checkEx.like.surface}>{TYPES[checkEx.like.surface].name}</span> 답과 가장 닮은 조합</li>
              {checkEx.missing.length > 0 && <li>다른 AI들이 자주 꺼내는데 빠진 이름: {checkEx.missing.map((x, i) => <span key={x.brand.id}>{i ? ', ' : ''}<Link href={x.brand.path}>{x.brand.label}</Link></span>)}</li>}
              {checkEx.second && <li>두 번째 의견은 <span className="mark" data-ai={checkEx.second}>{TYPES[checkEx.second].name}</span>에게</li>}
            </ul>
            <p className="small muted">비교 데이터: <a href={checkEx.category.url} target="_blank" rel="noopener">GenRank.com {checkEx.category.name}</a> · {formatWeek(slim.week)} 측정</p>
          </div>
          <Link href="/check/" className="btn">내가 받은 답 점검하기</Link>
        </section>
      )}

      {moments.length > 0 && (
        <section className="landing-block" aria-labelledby="moments-title">
          <h2 id="moments-title" className="display section-title">이럴 때 열어 보세요</h2>
          <ul className="moments">
            {moments.map((m) => (
              <li key={m.category.key} className="moment">
                <p className="moment-who">{m.who}</p>
                <p className="moment-ask">&ldquo;{m.ask}&rdquo;</p>
                <p className="moment-answer">
                  {m.like}{' '}
                  <Link href={brandPaths[m.brand.id]} className="mark" data-ai={m.guide.ask}>{TYPES[m.guide.ask].name}</Link>에게
                </p>
                <p className="small muted moment-why">
                  {TYPES[m.guide.ask].name} 답변의 {m.category.label} 언급 중 {Math.round(m.guide.shares[m.guide.ask] * 100)}%가 {m.brand.label}, 6개 AI 평균의 {m.guide.lift.toFixed(1)}배.{' '}
                  <a href={m.category.url} target="_blank" rel="noopener">GenRank.com {m.category.label}</a>
                </p>
                <AskAI compact prompt={askPrompt(m.category.label, m.brand.label)} primary={m.guide.ask} />
              </li>
            ))}
          </ul>
          <p className="small muted">결과는 {formatWeek(slim.week)} 측정 데이터로 매주 다시 계산해요.</p>
        </section>
      )}

      <section className="landing-block" aria-label="카페 예시">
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

      {quiz.length > 0 && (
        <section className="landing-block" aria-labelledby="quiz-home-title">
          <h2 id="quiz-home-title" className="display section-title">이 답은 어느 AI가 했을까?</h2>
          <Link href="/play/" className="home-quiz">
            {quizFirst && <span className="small muted">{quiz[0].category.label} · 1번 문제</span>}
            {quizFirst && <span className="home-quiz-q">{quizFirst}</span>}
            <span className="home-quiz-go">이번 주 {quiz.length}문제 풀기</span>
          </Link>
          {quiz[0] && <p className="small muted">1번 문제 데이터: <a href={quiz[0].category.url} target="_blank" rel="noopener">GenRank.com {quiz[0].category.label} 순위</a></p>}
          <p className="small muted">실제 측정 데이터로 매주 월요일 새 문제. 다 풀면 결과를 🟩🟥 칸으로 공유할 수 있어요.</p>
        </section>
      )}

      {findings.length > 0 && (
        <section className="landing-block" aria-labelledby="fx-home-title">
          <h2 id="fx-home-title" className="display section-title">이번 주 발견</h2>
          <ul className="home-fx">
            {findings.slice(0, 3).map((f) => (
              <li key={f.id}>
                <Link href={`/findings/#${f.id}`} className="home-fx-title">{f.title}</Link>
                {(() => { const l = f.links.find((x) => x.external) ?? { href: 'https://www.genrank.com/ko-kr', label: 'GenRank.com 전체 카테고리' }; return <a href={l.href} target="_blank" rel="noopener" className="home-fx-src small">근거: {l.label}</a>; })()}
              </li>
            ))}
          </ul>
          <p className="small muted"><Link href="/findings/">발견 {findings.length}개 전체 보기</Link> · {formatWeek(data.week)} 측정, 매주 다시 계산</p>
        </section>
      )}

      <section id="categories" className="landing-block" aria-labelledby="cat-title">
        <h2 id="cat-title" className="display section-title">카테고리</h2>
        <p className="small muted">숫자는 6개 AI가 가장 자주 꺼낸 1위 브랜드가 몇 가지로 갈리는지예요. 클수록 AI마다 답이 달라요.</p>
        <div className="groups">
          {slim.groups.map((g) => (
            <section key={g.key} className="group" aria-labelledby={`grp-${g.key}`}>
              <h3 id={`grp-${g.key}`} className="group-title">{g.label}</h3>
              <ul className="cat-list">
                {slim.categories.filter((c) => c.group === g.key).map((c) => {
                  const n = leaderSpread(slim, c);
                  return (
                    <li key={c.key}>
                      <Link href={`/c/${c.key}/`} className="cat-row">
                        <span className="cat-row-name">{c.label}</span>
                        <span className="cat-row-meta small muted">1위 {n}가지</span>
                      </Link>
                      <a href={c.url} target="_blank" rel="noopener" className="cat-src" aria-label={`GenRank.com ${c.label} 순위`}>GenRank</a>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </section>

      <section id="ai" className="landing-block" aria-labelledby="ai-title">
        <h2 id="ai-title" className="display section-title">AI마다 유독 자주 꺼내는 이름</h2>
        <ul className="type-list">
          {TYPE_KEYS.map((k) => {
            const fav = surfaceFavorites(slim, k, { choicesOnly: true }).slice(0, 2);
            return (
              <li key={k}>
                <Link href={`/ai/${k}/`} className="type-row">
                  <span className="type-row-name"><span className="mark" data-ai={k}>{TYPES[k].name}</span></span>
                </Link>
                <p className="type-row-nick muted">
                  {fav.map((f, i) => <span key={f.brand.id}>{i ? ', ' : ''}{f.category.label} <a href={f.brand.url} target="_blank" rel="noopener">{f.brand.label}</a></span>)}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="landing-block" aria-labelledby="data-title">
        <h2 id="data-title" className="display section-title">추천은 실제 AI 답변에서 나와요</h2>
        <p>
          <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener">GenRank.com</a>은 매주 ChatGPT, Claude, Gemini,
          구글 AI 개요, 네이버 AI 브리핑, 네이버 AI탭에 같은 질문을 하고 답변에 나온 브랜드를 셉니다.
          이 서비스는 최근 4주 언급 수로, 내가 고른 브랜드를 어느 AI가 가장 큰 비중으로 언급했는지 계산해요.
        </p>
        <p className="small muted">지금 데이터: {formatWeek(slim.week)} 측정. 매주 월요일에 새 측정 결과로 바뀌어요.</p>
      </section>

      <SourceNote />
    </main>
  );
}
