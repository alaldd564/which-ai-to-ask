// 길잡이 다음 행동: 추천받은 AI를 열어 바로 물어보기 (순수 함수, 테스트 대상)
//
// 질문을 주소에 넣어 열 수 있는 곳(prefill)은 넣어서 열고, 그렇지 않은 곳은
// 화면에서 질문을 클립보드에 복사한 뒤 연다. 어느 경우든 복사는 항상 한다
// (주소 규칙이 바뀌어도 붙여 넣기로 이어 갈 수 있게).

import { josa } from './site.js';

/** 카테고리·고른 브랜드로 AI에게 보낼 질문 한 줄 */
export function askPrompt(categoryLabel, brandLabel) {
  const cat = String(categoryLabel ?? '').trim();
  const brand = String(brandLabel ?? '').trim();
  if (!cat) return '';
  if (!brand) return `${cat} 추천해 줘.`;
  return `${josa(brand, '을를')} 좋아하는 사람에게 맞는 ${cat} 추천해 줘.`;
}

// prefill: 주소에 질문이 들어가는가 / hint: 열린 뒤 사용자가 할 일
const TARGETS = {
  chatgpt: { app: 'ChatGPT', build: (q) => `https://chatgpt.com/?q=${q}`, prefill: true },
  claude: { app: 'Claude', build: (q) => `https://claude.ai/new?q=${q}`, prefill: true },
  gemini: { app: 'Gemini', build: () => 'https://gemini.google.com/app', prefill: false, hint: '입력창에 붙여 넣으세요' },
  'google-aio': { app: '구글 검색', build: (q) => `https://www.google.com/search?hl=ko&q=${q}`, prefill: true, hint: '검색 결과 맨 위 AI 개요를 보세요' },
  'naver-briefing': { app: '네이버 검색', build: (q) => `https://search.naver.com/search.naver?query=${q}`, prefill: true, hint: '검색 결과의 AI 브리핑을 보세요' },
  'naver-aitab': { app: '네이버 검색', build: (q) => `https://search.naver.com/search.naver?query=${q}`, prefill: true, hint: '검색창 옆 AI탭을 누르세요' },
};

export const ASK_SURFACES = Object.keys(TARGETS);

/**
 * AI(표면) 하나에서 질문을 여는 방법.
 * @returns { surface, app, href, prefill, hint } | null (모르는 표면이거나 질문이 비었을 때)
 */
export function askLink(surface, prompt) {
  const t = TARGETS[surface];
  const text = String(prompt ?? '').trim();
  if (!t || !text) return null;
  return { surface, app: t.app, href: t.build(encodeURIComponent(text)), prefill: t.prefill, hint: t.hint ?? '' };
}
