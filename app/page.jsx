import Link from 'next/link';
import data from '@/data/genrank.json';
import SourceNote from '@/components/SourceNote';
import HomeStatus from '@/components/HomeStatus';
import { slimData } from '@/lib/guide';
import { buildCheckIndex } from '@/lib/check';
import { listBrands, brandPathMap } from '@/lib/brands';
import status from '@/data/status.json';
import osm from '@/data/osm-spots.json';
import { regionalFacts, nextDrawDate, pct1, samePick } from '@/lib/tour';
import HomeMeet from '@/components/HomeMeet';
import MeetSamples from '@/components/MeetSamples';
import { sampleMeets } from '@/lib/meet';
import CafeWall from '@/components/CafeWall';
import WeeklyReminder from '@/components/WeeklyReminder';
import { cafes as walkCafeList, starts, meetPlaces } from '@/lib/walk-data';
import TourFacts from '@/components/TourFacts';
import { buildNear, regionalSummary, spotByKey, NEAR_KINDS, NEAR_RADIUS } from '@/lib/near';
import { SITE, TYPES, TYPE_KEYS, formatWeek } from '@/lib/site';

const slim = slimData(data);
const brandPaths = brandPathMap(listBrands(slim));
const checkIndex = buildCheckIndex(data, brandPaths);
// 내 주변 예시: 미리 받아 둔 광화문역 카페
const nearIndex = { ...checkIndex, categories: checkIndex.categories.filter((c) => Object.values(NEAR_KINDS).some((k) => k.category === c.key)) };
const nearSpot = spotByKey('gwanghwamun');
const nearCafe = osm.spots[nearSpot.key] ? buildNear(nearIndex, osm.spots[nearSpot.key], nearSpot).kinds.find((k) => k.kind.key === 'cafe') : null;
const rsum = regionalSummary(data.regional ?? {}, slim.surfaces);

const tourSurfaces = data.surfaces.map((s) => s.key);
const facts = regionalFacts(data.regional ?? {}, tourSurfaces);

const same = samePick(data.regional, tourSurfaces);
const sameJongno = same.rows.find((x) => x.spot === 'gwanghwamun');

const samples = sampleMeets(meetPlaces, walkCafeList);

export const metadata = { alternates: { canonical: '/' }, openGraph: { type: 'website', locale: 'ko_KR', siteName: SITE.name, title: SITE.title, description: SITE.description, url: '/', images: [{ url: '/og/home.png', width: 1200, height: 630, alt: '둘 다 모르는 카페에서 만나요' }] } };

const group = (g) => (
  <p key={g.key} className="home-cats"><strong>{g.label}</strong> {slim.categories.filter((c) => c.group === g.key).map((c) => <Link key={c.key} href={`/c/${c.key}/`}>{c.label}</Link>)}</p>
);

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
          <h1 id="hero-title" className="display landing-title">둘 다 모르는<br />카페에서 만나요</h1>
          <p className="landing-intro">
            친구와 &ldquo;종로에서 보자&rdquo;까지만 정했다면, AI가 부른 카페 하나를 둘에게 똑같이 숨겨요. 각자 화살표만 따라오면 같은 문 앞에서 이름이 반쪽씩 열려요.
          </p>
          <HomeStatus slim={slim} />
        </div>

        <HomeMeet cafes={walkCafeList} spots={meetPlaces} starts={starts} week={data.week} />

        <div className="landing-more meet-aside">
        <p className="landing-find">
          <strong className="display find-n">{pct1(same.mean)}</strong>
          <strong>친구와 서로 다른 AI에게 물어 카페를 하나씩 고르면, 같은 곳일 확률이에요.</strong> {sameJongno && <><a href={sameJongno.url} target="_blank" rel="noopener">{sameJongno.region}</a>는 {pct1(sameJongno.p)}. </>}AI가 부른 <a href="https://www.genrank.com/ko-kr/c/places-cafes" target="_blank" rel="noopener">카페 {facts.total.toLocaleString()}곳</a> 중 {rsum.solo.toLocaleString()}곳({Math.round((rsum.solo / facts.total) * 100)}%)은 한 AI만 불렀거든요. 그래서 하나를 정해 둘에게 똑같이 숨겨요. <a href="#home-facts-title">근거 보기</a>
        </p>
        <p className="small muted">
          {sameJongno && <>{sameJongno.region} {pct1(sameJongno.p)}의 원본 답변: <a href={sameJongno.url} target="_blank" rel="noopener">{decodeURI(sameJongno.url).replace('https://www.', '')}</a>. </>}카페 {walkCafeList.length}곳, {formatWeek(data.week)} 측정. 데이터는 GenRank.com 질문 {meetPlaces.slice(0, 3).map((s, i) => <span key={s.key}>{i ? ', ' : ''}<a href={s.url} target="_blank" rel="noopener">&ldquo;{s.question}&rdquo;</a></span>)} 등 동네 {Object.keys(data.regional).length}곳. {nextDrawDate(data.week)} 월요일에 새 측정으로 바뀌어요.
        </p>
        </div>
      </section>

      <section className="landing-block meet-aside" aria-labelledby="home-sample-title">
        <h2 id="home-sample-title" className="display section-title">도착하면 이런 곳이 열려요</h2>
        <MeetSamples samples={samples} week={data.week} />
        <p className="home-cats"><strong>동네마다 약속 숨기기</strong> {meetPlaces.map((s) => <Link key={s.key} href={`/meet/${s.key}/`}>{s.region} {s.n}곳</Link>)}</p>
      </section>

      <section className="landing-block" aria-labelledby="home-wall-title">
        <h2 id="home-wall-title" className="display section-title">우리가 연 카페, 가려진 {walkCafeList.length}곳</h2>
        <CafeWall cafes={walkCafeList} show={1} />
        <p>매주 월요일 낮 12시에 새 측정이 들어오면 숨은 카페도 새로 정해져요.</p>
        <WeeklyReminder title="이번 주 새로 숨은 카페" path="/" label="월요일마다 새 카페 알림 받기" />
      </section>

      <section className="landing-block" aria-labelledby="home-help-title">
        <h2 id="home-help-title" className="display section-title">만나러 가다 막히면</h2>
        <div className="home-help">
          <details><summary>위치 권한이 꺼져 있어요</summary><p>주소창의 자물쇠에서 위치를 허용하고 다시 눌러 주세요.</p></details>
          <details><summary>위치 신호가 약해요</summary><p>걷던 카페는 그대로 두고 다시 잡아요. 화면을 닫아도 3시간 안에는 이어져요.</p></details>
          <details><summary>약속에 늦을 것 같아요</summary><p>걷는 동안 몇 분 일찍 또는 늦게 도착하는지 보여 드려요. 늦으면 그 자리에서 친구에게 알릴 수 있어요.</p></details>
          <details><summary>친구가 아직 안 왔어요</summary><p>이름 반쪽을 먼저 보고, 먼저 왔다고 알릴 수 있어요. 기다리기 어려우면 전체 이름을 바로 열어도 돼요.</p></details>
          <details><summary>아직 멀리 있어요</summary><p>3km보다 멀면 화살표 대신, 먼저 어느 역까지 오면 되는지 알려 드려요.</p></details>
          <details><summary>친구가 보낸 약속이 안 열려요</summary><p>링크가 잘렸는지, 지난 약속인지, 새 측정에서 빠진 카페인지 알려 드리고 그 자리에서 새로 숨길 수 있어요.</p></details>
          <details><summary>길이 막혔거나 문을 닫았을까 걱정돼요</summary><p>카카오맵 길찾기로 이어 가거나, 언제든 멈추고 카페 이름을 볼 수 있어요. 새 약속을 숨겨 다시 보내도 돼요.</p></details>
          <details><summary>이번 주 데이터를 못 받았어요</summary><p>지난 측정을 그대로 쓰고 화면 맨 위에 알려요. <Link href="/status/">지금 상태</Link></p></details>
        </div>
      </section>

      <section className="landing-block meet-aside" aria-labelledby="home-facts-title">
        <h2 id="home-facts-title" className="display section-title">AI끼리 이렇게 안 겹쳐요</h2>
        <TourFacts show={2} same={same} facts={facts} questions={rsum.questions} soloTotal={rsum.solo} week={data.week} />
      </section>

      <section className="landing-block meet-aside" aria-labelledby="home-more-title">
        <h2 id="home-more-title" className="display section-title">혼자서도</h2>
        <ul className="home-more">
          <li><Link href="/tour/">블라인드 카페 투어</Link> <span>카페 이름은 보여 주고 어느 AI가 골랐는지만 가렸어요. 같은 카페를 친구에게 보내 점수를 견줄 수 있어요.</span></li>
          <li><Link href="/near/">지금 있는 곳을 AI 눈으로 보기</Link> <span>{nearSpot.name} 반경 {NEAR_RADIUS}m 카페 {nearCafe.total}곳 중 {TYPES[nearCafe.best.surface].name} 단골 브랜드 매장은 {nearCafe.best.regular}곳, {TYPES[nearCafe.worst.surface].name}는 {nearCafe.worst.regular}곳이에요. <a href={nearCafe.category.url} target="_blank" rel="noopener">GenRank.com 카페</a></span></li>
          <li><Link href="/check/">AI에게 받은 답 점검하기</Link> <span>답을 붙여 넣으면 다른 AI들이 자주 꺼내는데 빠진 이름을 알려 드려요.</span></li>
          <li><Link href="/findings/">이번 주 발견</Link> <span>한 AI가 유독 자주 꺼낸 브랜드를 모았어요.</span></li>
        </ul>
      </section>

      <section id="categories" className="landing-block meet-aside" aria-labelledby="cat-title">
        <h2 id="cat-title" className="display section-title">카페 말고 다른 것도 물어볼 거라면</h2>
        {slim.groups.slice(0, 1).map(group)}
        <details className="fold"><summary>{slim.groups.slice(1).map((g) => g.label).join(', ')} 더 보기</summary>{slim.groups.slice(1).map(group)}</details>
        <p className="small muted"><Link href="/start/">10문항으로 내 길잡이 만들기</Link>, <Link href="/play/">이번 주 퀴즈</Link></p>
      </section>

      <section className="landing-block" aria-labelledby="data-title">
        <h2 id="data-title" className="display section-title">추천은 실제 AI 답변에서 나와요</h2>
        <p>
          <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener">GenRank.com</a>은 매주 ChatGPT, Claude, Gemini,
          구글 AI 개요, 네이버 AI 브리핑, 네이버 AI탭에 같은 질문을 하고 답변에 나온 브랜드를 셉니다.
          이 서비스는 최근 4주 언급 수로, 내가 고른 브랜드를 어느 AI가 가장 큰 비중으로 언급했는지 계산해요.
        </p>
        <p className="small muted">지금 데이터: {formatWeek(slim.week)} 측정. 매주 월요일 낮 12시에 <a href="https://github.com/alaldd564/which-ai-to-ask/blob/main/.github/workflows/update-data.yml" target="_blank" rel="noopener">예약 작업</a>이 새 측정을 받아 저장하고 화면을 바꿔요. 마지막 수집 {String(status?.lastSuccessAt ?? data.fetchedAt).slice(0, 10)}. AI별로 보기: {TYPE_KEYS.map((k, i) => <span key={k}>{i ? ", " : ""}<Link href={`/ai/${k}/`}>{TYPES[k].name}</Link></span>)}</p>
      </section>

      <SourceNote />
    </main>
  );
}
