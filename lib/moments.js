import { categoryGuide } from './guide.js';

/**
 * 이 서비스를 여는 사람과 순간. 결과(물어볼 AI, 비중)는 매주 데이터에서 다시 계산한다.
 * 브랜드가 풀에서 빠지거나 차이가 작아지면 그 장면은 빼고 보여 준다.
 */
export const MOMENTS = [
  {
    category: 'products-food-instant', brand: '신라면',
    who: '밤 11시, 편의점 가기 전 자취생',
    ask: '야식 라면 뭐 먹지?', like: '평소 신라면파라면',
  },
  {
    category: 'products-beauty-suncare', brand: '구달 어성초',
    who: '올리브영 가기 전날 밤, 선크림이 떨어진 사람',
    ask: '순한 선크림 추천해 줘', like: '구달 어성초를 써 왔다면',
  },
  {
    category: 'places-travel', brand: '제주',
    who: '연차 이틀 붙여 쓸 곳을 찾는 직장인',
    ask: '이번 휴가 어디 갈까?', like: '제주가 늘 끌린다면',
  },
];

export function buildMoments(slim, moments = MOMENTS) {
  const out = [];
  for (const m of moments) {
    const c = slim.categories.find((x) => x.key === m.category);
    const b = c?.pool.find((x) => x.label === m.brand);
    if (!b) continue;
    const g = categoryGuide(slim, c, b.id);
    if (!g || g.even) continue;
    out.push({ ...m, category: c, brand: b, guide: g });
  }
  return out;
}
