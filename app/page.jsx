import Link from 'next/link';
import data from '@/data/genrank.json';
import SourceNote from '@/components/SourceNote';
import HomeStatus from '@/components/HomeStatus';
import { slimData, leaderSpread } from '@/lib/guide';
import { buildCheckIndex, checkAnswer, CHECK_EXAMPLE } from '@/lib/check';
import { listBrands, brandPathMap } from '@/lib/brands';
import { NearMap } from '@/components/NearResult';
import osm from '@/data/osm-spots.json';
import { buildTour, tourSpots, regionalFacts, nextDrawDate } from '@/lib/tour';
import HomeTour from '@/components/HomeTour';
import WalkClient from '@/components/WalkClient';
import { cafes as walkCafeList, starts, walkSpots } from '@/lib/walk-data';
import TourFacts from '@/components/TourFacts';
import SampleResult from '@/components/SampleResult';
import { buildNear, nearSummary, regionalSummary, spotByKey, NEAR_KINDS, NEAR_RADIUS } from '@/lib/near';
import { SITE, TYPES, TYPE_KEYS, formatWeek, josa } from '@/lib/site';

const slim = slimData(data);
const brandPaths = brandPathMap(listBrands(slim));
const checkIndex = buildCheckIndex(data, brandPaths);
const checkEx = checkAnswer(checkIndex, CHECK_EXAMPLE, { from: 'chatgpt' });
// 내 주변 예시: 미리 받아 둔 광화문역 지도 + 13개 동네 합계
const nearIndex = { ...checkIndex, categories: checkIndex.categories.filter((c) => Object.values(NEAR_KINDS).some((k) => k.category === c.key)) };
const nearSpot = spotByKey('gwanghwamun');
const nearCafe = osm.spots[nearSpot.key] ? buildNear(nearIndex, osm.spots[nearSpot.key], nearSpot).kinds.find((k) => k.kind.key === 'cafe') : null;
const nearSum = nearSummary(nearIndex, osm.spots);
const rsum = regionalSummary(data.regional ?? {}, slim.surfaces);

const tourSurfaces = data.surfaces.map((s) => s.key);
const tourList = tourSpots(data.regional ?? {});
const facts = regionalFacts(data.regional ?? {}, tourSurfaces);
// 어느 AI가 골랐는지는 첫 화면으로 넘기지 않는다
const homeTours = tourList.map((spot) => ({ spot, tour: buildTour(data.regional[spot.key], tourSurfaces, { seed: data.week }) })).filter((x) => x.tour)
  .map(({ spot, tour }) => ({ key: spot.key, name: spot.name, region: tour.region, lat: spot.lat, lon: spot.lon, question: tour.question.text, url: tour.question.url, stops: tour.stops.map((st) => ({ label: st.label, name: st.shop.name })) }));

// 끝 화면 예시: 이번 주 제주 투어에 예시 점수를 넣은 결과
const sampleSpot = tourList.find((x) => x.key === 'jeju-city-hall') ?? tourList.at(-1);
const sampleTour = sampleSpot ? buildTour(data.regional[sampleSpot.key], tourSurfaces, { seed: data.week }) : null;
const sample = sampleTour ? { spot: sampleSpot, tour: sampleTour, ratings: [2, 3, 1, 2, 0, 0].slice(0, sampleTour.stops.length) } : null;

export default function Home() {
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
          <h1 id="hero-title" className="display landing-title">어딘지 모르는<br />카페까지<br />걸어가요</h1>
          <p className="landing-intro">
            약속까지 30분, 처음 온 동네. AI가 부른 카페 하나를 이름을 가린 채 골라 화살표와 거리만 보여 드려요. 이름은 도착하면, 어느 AI가 불렀는지는 점수를 매기면 열려요.
          </p>
          <HomeStatus slim={slim} />
        </div>

        <WalkClient cafes={walkCafeList} starts={starts} week={data.week} />

        <p className="landing-more small muted">
          {walkSpots.length}개 동네 카페 {walkCafeList.length}곳, {formatWeek(data.week)} 측정. {walkSpots.slice(0, 3).map((s, i) => <span key={s.key}>{i ? ', ' : ''}<a href={s.url} target="_blank" rel="noopener">GenRank.com &ldquo;{s.question}&rdquo;</a> {s.n}곳</span>)}. {nextDrawDate(data.week)} 월요일에 새 측정으로 바뀌어요.
        </p>
      </section>

      <section className="landing-block" aria-labelledby="home-tour-title">
        <h2 id="home-tour-title" className="display section-title">어디로 갈지는 알고 싶다면</h2>
        <div>
          <p>카페 이름은 보여 주고 어느 AI가 골랐는지만 가려 둔 투어예요. 두 곳 넘게 점수를 매기면 AI를 열고, 같은 카페를 친구에게 보내 점수를 견줄 수 있어요.</p>
          <HomeTour tours={homeTours} week={data.week} initial="gwanghwamun" />
        </div>
      </section>

      <section className="landing-block" aria-labelledby="home-facts-title">
        <h2 id="home-facts-title" className="display section-title">AI끼리 이렇게 안 겹쳐요</h2>
        <TourFacts facts={facts} questions={rsum.questions} soloTotal={rsum.solo} week={data.week} />
      </section>

      {sample && (
        <section className="landing-block" aria-labelledby="home-sample-title">
          <h2 id="home-sample-title" className="display section-title">다녀오면 이렇게 열려요</h2>
          <SampleResult {...sample} weekLabel={formatWeek(data.week)} />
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

      <section id="categories" className="landing-block" aria-labelledby="cat-title">
        <h2 id="cat-title" className="display section-title">카페 말고 다른 것도 물어볼 거라면</h2>
        <p className="small muted">숫자는 6개 AI가 가장 자주 꺼낸 1위 브랜드가 몇 가지로 갈리는지예요. 클수록 AI마다 답이 달라요. <Link href="/start/">10문항으로 내 길잡이 만들기</Link>, <Link href="/play/">이번 주 퀴즈</Link></p>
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

      <section className="landing-block" aria-labelledby="data-title">
        <h2 id="data-title" className="display section-title">추천은 실제 AI 답변에서 나와요</h2>
        <p>
          <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener">GenRank.com</a>은 매주 ChatGPT, Claude, Gemini,
          구글 AI 개요, 네이버 AI 브리핑, 네이버 AI탭에 같은 질문을 하고 답변에 나온 브랜드를 셉니다.
          이 서비스는 최근 4주 언급 수로, 내가 고른 브랜드를 어느 AI가 가장 큰 비중으로 언급했는지 계산해요.
        </p>
        <p className="small muted">지금 데이터: {formatWeek(slim.week)} 측정. 매주 월요일에 새 측정 결과로 바뀌어요. AI별로 보기: {TYPE_KEYS.map((k, i) => <span key={k}>{i ? ", " : ""}<Link href={`/ai/${k}/`}>{TYPES[k].name}</Link></span>)}</p>
      </section>

      <SourceNote />
    </main>
  );
}
