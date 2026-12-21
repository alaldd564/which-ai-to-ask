// 화면 공통: 사이트 정보, AI 유형(표면) 문구·색, 표기 도우미

export const SITE = {
  name: '어느 AI에게 물어볼까',
  title: '어느 AI에게 물어볼까: 카테고리별 AI 추천 길잡이',
  description:
    '카페, 라면, 여행지, 선크림까지. 같은 질문에도 ChatGPT·Claude·Gemini·구글·네이버 AI가 꺼내는 브랜드는 다릅니다. 내 취향으로 물어볼 AI를 고르고, 받은 AI 답을 붙여 넣으면 빠진 이름과 두 번째로 물어볼 AI를 알려 드려요. 데이터: GenRank.com',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://which-ai-to-ask.vercel.app',
};

export const QUALITY_NOTE = 'AI 답변에 자주 등장하는 정도를 비교한 것이며, 품질이나 판매 순위가 아닙니다.';
export const CALC_NOTE = '언급 비중과 맞는 정도는 GenRank.com의 공개 데이터로 이 서비스가 직접 계산한 값으로, GenRank.com의 공식 지표가 아닙니다.';

// 표면 키 → 유형 정보. 형광펜 색은 화면 전체에서 그 AI를 뜻한다.
// 설명은 재미용이며 어떤 AI도 낮추지 않는다.
export const TYPES = {
  chatgpt: {
    name: 'ChatGPT',
    short: 'ChatGPT',
    color: '#6FE3B4',
    nickname: '누구나 아는 그 이름파',
    summary: '많은 사람이 이미 고른 곳에서 실패 없는 하루를 만드는 타입',
    traits: [
      '처음 가는 동네에서도 이름 들어 본 곳이 먼저 눈에 들어와요',
      '친구가 추천을 물으면 설명 없이 통하는 이름을 말해요',
      '검증된 선택에 내 취향을 살짝 얹는 걸 좋아해요',
    ],
  },
  claude: {
    name: 'Claude',
    short: 'Claude',
    color: '#FFB472',
    nickname: '한 끗 다른 큐레이터',
    summary: '대세도 알지만 결국 내 기준으로 한 번 더 고르는 타입',
    traits: [
      '고르기 전에 리뷰보다 이유를 먼저 찾아봐요',
      '유명한 곳과 내가 좋아하는 곳을 구분해서 말할 수 있어요',
      '추천할 땐 "이건 이런 사람에게 좋아"를 붙여요',
    ],
  },
  gemini: {
    name: 'Gemini',
    short: 'Gemini',
    color: '#AEBBFF',
    nickname: '새 소식 먼저 확인파',
    summary: '요즘 뜨는 것과 오래 사랑받는 것을 나란히 놓고 비교하는 타입',
    traits: [
      '신제품 소식을 보면 스펙 표부터 열어 봐요',
      '선택지를 한 화면에 펼쳐 놓고 고르는 게 편해요',
      '바꿀 이유가 생기면 미련 없이 갈아타요',
    ],
  },
  'google-aio': {
    name: '구글 AI 개요',
    short: '구글',
    color: '#FFE14D',
    nickname: '검색 한 번에 끝내는 실속파',
    summary: '검색 결과 맨 위 요약만 보고도 빠르게 결정하는 타입',
    traits: [
      '고민이 길어지면 일단 검색창부터 열어요',
      '여러 사이트를 돌기보다 잘 정리된 한 줄을 믿어요',
      '결정은 빠르게, 후회는 짧게 하는 편이에요',
    ],
  },
  'naver-briefing': {
    name: '네이버 AI 브리핑',
    short: '브리핑',
    color: '#BDF26B',
    nickname: '생활 밀착 정보통',
    summary: '블로그 후기와 동네 소식까지 챙겨 보고 고르는 타입',
    traits: [
      '가 보기 전에 후기 사진을 꼭 확인해요',
      '주변 사람들이 실제로 쓰는 걸 더 믿어요',
      '할인과 이벤트 소식에 누구보다 빨라요',
    ],
  },
  'naver-aitab': {
    name: '네이버 AI탭',
    short: 'AI탭',
    color: '#FFA3D1',
    nickname: '대화하듯 찾아가는 탐색가',
    summary: '질문을 이어 가며 조건을 좁혀 나만의 답을 찾는 타입',
    traits: [
      '"그럼 이건?" 하고 꼬리 질문을 이어 가요',
      '처음 생각과 다른 답에 도착해도 즐거워요',
      '같은 질문도 상황에 따라 다르게 물어봐요',
    ],
  },
};

export const TYPE_KEYS = Object.keys(TYPES);

// 받침 여부: 한글은 종성으로, 영문 이름은 읽는 소리 기준(ChatGPT·Claude·Gemini 모두 받침 없음)
function hasBatchim(word) {
  const ch = word.trim().at(-1) ?? '';
  const code = ch.charCodeAt(0) - 0xac00;
  if (code >= 0 && code <= 11171) return code % 28 !== 0;
  if (/[0-9]/.test(ch)) return '013678'.includes(ch); // 영·일·삼·육·칠·팔은 받침
  return /[lmnrLMNR]$/.test(ch); // 영문 끝소리 대략 (l, m, n, r)
}
/** 조사 붙이기: josa('네이버 AI 브리핑', '은는') → '네이버 AI 브리핑은' */
export function josa(word, pair) {
  const [withB, withoutB] = { 은는: ['은', '는'], 이가: ['이', '가'], 을를: ['을', '를'], 과와: ['과', '와'] }[pair];
  return word + (hasBatchim(word) ? withB : withoutB);
}

/** 이다 과거형: wasIt('신라면') → '신라면이었어요', wasIt('스타벅스') → '스타벅스였어요' */
export function wasIt(word) {
  return word + (hasBatchim(word) ? '이었어요' : '였어요');
}

/** "2026-12-20" → "2026년 12월 20일 주" */
export function formatWeek(week) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(week ?? '');
  if (!m) return '측정 주차 정보 없음';
  return `${m[1]}년 ${Number(m[2])}월 ${Number(m[3])}일 주`;
}

/** "2026-11-29" ~ "2026-12-20" → "11월 29일~12월 20일" */
export function formatWindow(win) {
  if (!win?.from || !win?.to) return '';
  const f = (d) => { const [, mo, da] = d.split('-'); return `${Number(mo)}월 ${Number(da)}일`; };
  return `${f(win.from)}~${f(win.to)}`;
}

/** 빠른 시작(10문항)에 쓰는 카테고리 — config 의 quick=true, 순서 유지 */
export const quickCategories = (data) => data.categories.filter((c) => c.quick !== false);
