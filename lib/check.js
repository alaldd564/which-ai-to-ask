import { slimData, poolShares, EVEN_LIFT } from './guide.js';

/**
 * 받은 AI 답 점검: 사용자가 AI에게 받은 추천 답을 붙여 넣으면
 * GenRank.com 측정 데이터(AI별 브랜드 언급)와 견줘
 *  1) 답에 나온 브랜드, 2) 이 답과 가장 닮은 AI, 3) 다른 AI들이 자주 꺼내는데 빠진 이름,
 *  4) 빠진 이름까지 보려면 두 번째로 물어볼 AI 를 알려 준다. 모두 브라우저 안에서 계산(서버·API 호출 없음).
 */

const LATIN = /^[a-z0-9+&.\- ]+$/i;
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFC');
const squash = (s) => norm(s).replace(/[\s·.,'"“”‘’()\[\]\-_/]+/g, '');

/** 점검용 색인: 카테고리마다 풀 브랜드와 별칭(GenRank 이름·slug·화면 이름) */
export function buildCheckIndex(data, paths = {}) {
  const slim = slimData(data);
  const raw = Object.fromEntries(data.categories.map((c) => [c.key, c]));
  return {
    week: slim.week,
    surfaces: slim.surfaces,
    categories: slim.categories.map((c) => {
      const r = raw[c.key];
      const names = {};
      for (const b of r.brands ?? []) names[b.id] = [b.label, b.name, b.slug];
      for (const t of r.top ?? []) names[t.id] = [...(names[t.id] ?? []), t.name, t.slug];
      return {
        key: c.key, label: c.label, name: c.name, url: c.url, window: c.window, attempts: c.attempts,
        sources: (c.sources?.domains ?? []).slice(0, 3),
        pool: c.pool.map((b) => ({
          id: b.id, label: b.label, url: b.url, path: paths[b.id] ?? null, m: b.m,
          alias: [...new Set([b.label, ...(names[b.id] ?? [])].filter(Boolean).map((x) => String(x).trim()).filter((x) => x.length >= 2))],
        })),
      };
    }),
  };
}

/** 글에서 찾은 브랜드 (처음 나온 위치 순). 긴 별칭부터 맞춰 "메가커피"가 "메가"보다 먼저 잡히게 */
export function findBrands(category, text) {
  const low = norm(text);
  const flat = squash(text);
  const hits = [];
  for (const b of category.pool) {
    let pos = -1;
    for (const a of [...b.alias].sort((x, y) => y.length - x.length)) {
      let p;
      if (LATIN.test(a)) {
        const re = new RegExp(`(^|[^a-z0-9])${a.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`);
        const m = re.exec(low);
        p = m ? flat.indexOf(squash(a)) : -1;
      } else {
        p = flat.indexOf(squash(a));
      }
      if (p >= 0 && (pos < 0 || p < pos)) pos = p;
    }
    if (pos >= 0) hits.push({ brand: b, pos });
  }
  return hits.sort((a, b) => a.pos - b.pos).map((h) => h.brand);
}

/** 가장 많은 브랜드가 맞는 카테고리 (동점이면 목록 앞쪽). 하나도 없으면 null */
export function detectCategory(index, text) {
  let best = null;
  for (const c of index.categories) {
    const n = findBrands(c, text).length;
    if (n > 0 && (!best || n > best.n)) best = { category: c, n };
  }
  return best?.category ?? null;
}

/**
 * 점검 결과.
 * @param from 이 답을 준 AI 키 (모르면 null)
 * @returns { status: 'empty'|'none'|'ok', category, found, like:{surface, share, lift, even, shares}, missing:[{brand, ask, total}], second, fromMissing }
 */
export function checkAnswer(index, text, { categoryKey = null, from = null } = {}) {
  if (!String(text ?? '').trim()) return { status: 'empty' };
  const category = categoryKey ? index.categories.find((c) => c.key === categoryKey) : detectCategory(index, text);
  if (!category) return { status: 'none' };
  const found = findBrands(category, text);
  if (found.length === 0) return { status: 'none', category };

  const S = index.surfaces;
  const sharesBy = S.map((_, i) => poolShares(category, i));
  const idx = (b) => category.pool.findIndex((x) => x.id === b.id);
  const foundIdx = found.map(idx);

  // 1) 이 답에 나온 이름들이 각 AI 답변 언급에서 차지하는 비중의 합 → 가장 큰 AI 가 "닮은 AI"
  const shares = Object.fromEntries(S.map((s, i) => [s, foundIdx.reduce((a, j) => a + sharesBy[i][j], 0)]));
  const order = [...S].sort((a, b) => shares[b] - shares[a] || S.indexOf(a) - S.indexOf(b));
  const mean = S.reduce((a, s) => a + shares[s], 0) / S.length;
  const lift = mean > 0 ? shares[order[0]] / mean : 1;
  const like = { surface: order[0], share: shares[order[0]], lift, even: lift < EVEN_LIFT, shares, order };

  // 2) 빠진 이름: 6개 AI 언급 합이 큰 순, 상위 3개. 각자 가장 큰 비중으로 꺼낸 AI 와 함께
  const missing = category.pool
    .map((b, j) => ({ brand: b, j, total: b.m.reduce((a, v) => a + v, 0) }))
    .filter((x) => !foundIdx.includes(x.j) && x.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 3)
    .map((x) => {
      let ask = S[0];
      S.forEach((s, i) => { if (sharesBy[i][x.j] > sharesBy[S.indexOf(ask)][x.j]) ask = s; });
      return { brand: x.brand, total: x.total, ask };
    });

  // 3) 두 번째로 물어볼 AI: 빠진 이름들의 비중 합이 가장 큰 AI (닮은 AI·답을 준 AI 는 빼고)
  let second = null;
  if (missing.length) {
    const skip = new Set([like.surface, from].filter(Boolean));
    const cand = S.filter((s) => !skip.has(s));
    const score = (s) => missing.reduce((a, x) => a + sharesBy[S.indexOf(s)][category.pool.findIndex((p) => p.id === x.brand.id)], 0);
    second = cand.sort((a, b) => score(b) - score(a) || S.indexOf(a) - S.indexOf(b))[0] ?? null;
  }

  // 4) 답을 준 AI 를 알면: 그 AI 가 평소 가장 자주 꺼내는데 이번 답에 없는 이름
  let fromMissing = [];
  if (from && S.includes(from)) {
    const i = S.indexOf(from);
    fromMissing = category.pool
      .map((b, j) => ({ brand: b, n: b.m[i], j }))
      .filter((x) => x.n > 0 && !foundIdx.includes(x.j))
      .sort((a, b) => b.n - a.n)
      .slice(0, 2)
      .map(({ brand, n }) => ({ brand, n }));
  }

  return { status: 'ok', category, found, like, missing, second, fromMissing };
}

/** 두 번째 AI 에게 보낼 질문 */
export function secondPrompt(category, missing) {
  const names = missing.map((x) => x.brand.label).join(', ');
  return names ? `${category.label} 추천해 줘. ${names}도 함께 비교해 줘.` : `${category.label} 추천해 줘.`;
}

/** 예시 문장: 이 서비스가 직접 쓴 문장(실제 AI 답이 아님). 점검 페이지·홈·공유 그림에서 같이 쓴다 */
export const CHECK_EXAMPLE = '카페 추천드릴게요.\n1. 스타벅스: 매장이 넓고 오래 머물기 좋아요.\n2. 투썸플레이스: 케이크와 디저트가 다양해요.\n3. 이디야: 가격 부담이 적어요.';
