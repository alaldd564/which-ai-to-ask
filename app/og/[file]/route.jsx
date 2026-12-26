// 공유 미리보기 이미지: /og/home.png, /og/play.png, /og/findings.png, /og/c-<카테고리키>.png, /og/ai-<AI키>.png
// .png 주소로 정적 생성해야 Vercel 이 리다이렉트 없이 image/png 로 내보낸다
// (확장자 없는 opengraph-image 파일은 trailingSlash 리다이렉트 + application/octet-stream 이 됨)
import data from '@/data/genrank.json';
import { slimData, surfaceFavorites, topBrandBySurface } from '@/lib/guide';
import status from '@/data/status.json';
import { TYPES, TYPE_KEYS, josa, formatWeek } from '@/lib/site';
import { ogImage, ogMeet } from '@/lib/og';
import { listBrands } from '@/lib/brands';
import { buildCheckIndex, checkAnswer, CHECK_EXAMPLE } from '@/lib/check';
import { soloBrands, biggestGaps } from '@/lib/findings';
import osm from '@/data/osm-spots.json';
import { buildNear, SPOTS, spotByKey, NEAR_RADIUS } from '@/lib/near';
import { buildTour, tourSpots } from '@/lib/tour';
import { walkSpots, meetPlaces } from '@/lib/walk-data';

export const dynamic = 'force-static';
export const dynamicParams = false;

const slim = slimData(data);
const brands = listBrands(slim);
const checkIndex = buildCheckIndex(data);
const nearSpots = SPOTS.filter((s) => osm.spots[s.key]);
function nearSpec(spot) {
  const cafe = buildNear(checkIndex, osm.spots[spot.key], spot).kinds.find((k) => k.kind.key === 'cafe');
  return {
    title: `${spot.name} 카페 ${cafe.total}곳, AI 눈으로 보면`,
    rows: [...cafe.bySurface].sort((a, b) => b.regular - a.regular).map((x) => ({ ai: x.surface, left: TYPES[x.surface].name, right: `${x.regular}곳` })),
    note: `반경 ${NEAR_RADIUS}m · AI마다 가장 자주 꺼내는 브랜드(3위까지)의 매장`,
  };
}

const tourSpotList = tourSpots(data.regional ?? {});
function tourSpec(spot) {
  const tour = buildTour(data.regional[spot.key], data.surfaces.map((s) => s.key), { seed: data.week });
  if (!tour) return null;
  return {
    title: `${tour.region} 카페, AI 이름표 가리고 다녀오기`,
    rows: tour.stops.map((st) => ({ left: st.label, right: st.shop.name })), // AI 색을 칠하면 누가 골랐는지 드러나므로 색 없이
    note: `“${tour.question.text}” AI 6곳이 한 곳씩 고른 카페`,
  };
}

export function generateStaticParams() {
  return [
    { file: 'home.png' },
    { file: 'check.png' },
    { file: 'near.png' },
    ...nearSpots.map((s) => ({ file: `near-${s.key}.png` })),
    { file: 'tour.png' },
    { file: 'walk.png' },
    ...meetPlaces.map((s) => ({ file: `meet-${s.key}.png` })),
    ...tourSpotList.map((s) => ({ file: `tour-${s.key}.png` })),
    { file: 'play.png' },
    { file: 'start.png' },
    { file: 'status.png' },
    { file: 'findings.png' },
    ...slim.categories.map((c) => ({ file: `c-${c.key}.png` })),
    ...TYPE_KEYS.map((k) => ({ file: `ai-${k}.png` })),
    ...brands.map((b) => ({ file: `b-${b.key}.png` })),
  ];
}

function spec(file) {
  const name = file.replace(/\.png$/, '');
  if (name === 'home' || name.startsWith('meet-')) {
    const s = meetPlaces.find((x) => x.key === name.slice(5));
    if (name !== 'home' && !s) return null;
    return { meet: true, title: s ? `${s.region} 어딘가에서 만나요` : '둘 다 모르는 카페에서 만나요', sub: s ? `${s.name}에서 걸어서 20분 안, 카페 ${s.n}곳 중 한 곳. 이름은 도착하면 열려요` : '화살표만 따라오면 같은 문 앞에서 이름이 열려요' };
  }
  if (name === 'walk') {
    return {
      title: '어딘지 모르는 카페까지, 화살표만 따라',
      rows: walkSpots.slice(0, 6).map((s) => ({ left: s.name, right: `${s.n}곳`, hide: 300 })),
      note: '이름은 도착하면 열려요',
    };
  }
  if (name === 'check') {
    const r = checkAnswer(buildCheckIndex(data), CHECK_EXAMPLE);
    if (r.status !== 'ok') return null;
    return {
      title: '받은 AI 답, 다른 AI라면?',
      rows: r.like.order.map((s) => ({ ai: s, left: TYPES[s].name, right: `${Math.round(r.like.shares[s] * 100)}%` })),
      note: '이 답과 닮은 정도 · 빠진 이름 · 두 번째 의견',
    };
  }
  if (name === 'near') return nearSpec(spotByKey('gwanghwamun'));
  if (name.startsWith('near-')) {
    const spot = spotByKey(name.slice(5));
    return spot && osm.spots[spot.key] ? nearSpec(spot) : null;
  }
  if (name === 'tour') return tourSpec(spotByKey('gwanghwamun'));
  if (name.startsWith('tour-')) {
    const spot = spotByKey(name.slice(5));
    return spot && data.regional?.[spot.key] ? tourSpec(spot) : null;
  }
  if (name === 'play') {
    return {
      title: '이 답은 어느 AI가 했을까?',
      rows: slim.surfaces.map((s) => ({ ai: s, left: TYPES[s].name, right: '?' })),
      note: '이번 주 5문제',
    };
  }
  if (name === 'start') {
    const quick = slim.categories.filter((c) => c.quick);
    return { title: `취향 ${quick.length}가지, 내 AI 길잡이`, rows: quick.slice(0, 4).map((c, i) => ({ left: `${i + 1}번째 질문`, right: `${c.label}, 뭘 좋아하세요?` })), note: '고르면 카테고리마다 물어볼 AI' };
  }
  if (name === 'status') {
    return {
      title: '이번 주 데이터는 언제 받았나',
      rows: [{ left: '측정 주', right: formatWeek(data.week) }, { left: '마지막 수집', right: status.ok ? '성공' : '실패, 지난 측정 유지' }, { left: 'API 호출', right: `${status.calls ?? '-'}회` }, { left: '다음 갱신', right: '월요일 낮 12시' }],
      note: '실패하면 화면 맨 위에 알려요',
    };
  }
  if (name === 'findings') {
    // 한 AI가 유독 자주 꺼낸 브랜드: 혼자 꺼내는 브랜드 + 차이가 큰 브랜드
    const picks = [...soloBrands(slim, { limit: 2 }).map((x) => ({ ai: x.surface, brand: x.brand, n: x.mentions, cat: x.category })),
      ...biggestGaps(slim, 3).map((g) => ({ ai: g.hi.surface, brand: g.brand, n: g.hi.mentions, cat: g.category }))].slice(0, 5);
    return {
      title: '이번 주 발견: AI마다 유독 자주 꺼낸 이름',
      rows: picks.map((x) => ({ ai: x.ai, left: TYPES[x.ai].name, right: `${x.cat.label} ${x.brand.label} ${x.n}번` })),
      note: '답변 속 언급 횟수',
    };
  }
  if (name.startsWith('c-')) {
    const c = slim.categories.find((x) => x.key === name.slice(2));
    if (!c) return null;
    return {
      title: `${c.label} 추천, 어느 AI에게 물어볼까`,
      rows: topBrandBySurface(slim, c).map((t) => ({ ai: t.surface, left: TYPES[t.surface].name, right: t.brand.label })),
      note: 'AI마다 가장 자주 꺼낸 이름',
    };
  }
  if (name.startsWith('b-')) {
    const b = brands.find((x) => x.key === name.slice(2));
    if (!b) return null;
    const { category: c, guide: g } = b.entries[0];
    return {
      title: `${josa(b.label, '을를')} 좋아한다면 어느 AI에게?`,
      rows: g.order.map((s) => ({ ai: s, left: TYPES[s].name, right: `${Math.round(g.shares[s] * 100)}%` })),
      note: `${c.label} 언급 가운데 ${b.label}의 비중`,
    };
  }
  if (name.startsWith('ai-')) {
    const key = name.slice(3);
    if (!TYPES[key]) return null;
    return {
      title: `${josa(TYPES[key].name, '이가')} 유독 자주 꺼내는 이름`,
      rows: surfaceFavorites(slim, key, { choicesOnly: true }).slice(0, 5).map((f) => ({ ai: key, left: f.category.label, right: `${f.brand.label} ${f.lift.toFixed(1)}배` })),
      note: '6개 AI 평균 대비',
    };
  }
  return null;
}

export async function GET(_req, { params }) {
  const { file } = await params;
  const s = spec(file);
  if (!s) return new Response('Not found', { status: 404 });
  return s.meet ? ogMeet({ ...s, week: data.week }) : ogImage({ ...s, week: data.week });
}
