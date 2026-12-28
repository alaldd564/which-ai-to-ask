// AI 추천 길잡이 계산 (순수 함수, 서버·클라이언트 공용)
//
// 카테고리마다 고를 수 있는 브랜드 풀 = 큐레이션 선택지(brands) + GenRank 상위 브랜드(top), 중복 제거.
// AI(표면) s 에서 브랜드 b 의 언급 비중
//   share(s,b) = (m(s,b) + α) / (Σ_풀 m(s,·) + α·|풀|)        α = 1 (언급 0인 표면도 0이 아니게)
// "이 카테고리는 ○○에게 물어보세요" = share 가 가장 큰 AI.
// 6개 AI 평균 대비 배수(lift)가 작으면 "어느 AI에게 물어도 비슷해요"로 안내한다.

export const ALPHA = 1;
export const EVEN_LIFT = 1.15; // 이보다 작으면 AI 간 차이가 작다고 본다
export const SHARE_VERSION = '2';
const CODE = '0123456789abcdefghijklmnopqrstuvwxyz';

/**
 * 화면용 가벼운 데이터: 카테고리마다 브랜드 풀과 표면 순서대로의 언급 수 배열.
 * @param data data/genrank.json
 */
export function slimData(data) {
  const keys = data.surfaces.map((s) => s.key);
  return {
    week: data.week,
    methodologyVersion: data.methodologyVersion,
    surfaces: keys,
    groups: data.groups ?? [],
    categories: data.categories.map((c) => {
      const pool = [];
      const seen = new Set();
      for (const b of c.brands) {
        const cells = c.matrix?.[b.id] ?? {};
        pool.push({ id: b.id, label: b.label, url: b.url, choice: true, m: keys.map((k) => cells[k]?.mentions ?? 0) });
        seen.add(b.id);
      }
      for (const t of c.top ?? []) {
        if (seen.has(t.id)) continue;
        seen.add(t.id);
        pool.push({ id: t.id, label: t.name, url: t.url, choice: false, m: keys.map((k) => t.mentions?.[k] ?? 0) });
      }
      // 줄여 쓴 이름이 다른 브랜드와 겹치면(아이시스 8.0 = 아이시스?) GenRank.com의 원래 이름을 쓴다
      for (const p of pool) if (p.choice && pool.some((q) => q !== p && q.label === p.label)) p.label = c.brands.find((b) => b.id === p.id)?.name ?? p.label;
      const attempts = Math.max(0, ...(c.top ?? []).map((t) => t.attempts ?? 0),
        ...Object.values(c.matrix ?? {}).flatMap((cells) => Object.values(cells).map((x) => x.attempts ?? 0)));
      return {
        key: c.key, label: c.label, name: c.name, question: c.question, url: c.url,
        group: c.group ?? null, quick: c.quick !== false, window: c.window, attempts,
        pool: pool.slice(0, CODE.length),
        // /graph: 한 답변에 함께 나온 이름(풀 브랜드별)과 AI 답변이 근거로 든 사이트. 없으면 빈 값
        together: Object.fromEntries(pool.slice(0, CODE.length)
          .filter((b) => c.graph?.together?.[b.id]?.length)
          .map((b) => [b.id, c.graph.together[b.id].map((t) => ({ id: t.id, label: pool.find((p) => p.id === t.id)?.label ?? t.name, url: t.url, n: t.answers }))])),
        sources: c.graph?.sources ?? null,
      };
    }),
  };
}

/** 카테고리 c 의 표면 index i 에서 브랜드별 언급 비중 배열 (풀 순서) */
export function poolShares(category, i, alpha = ALPHA) {
  const pool = category.pool;
  const total = pool.reduce((a, b) => a + (b.m[i] ?? 0), 0);
  const denom = total + alpha * pool.length;
  return pool.map((b) => (denom > 0 ? ((b.m[i] ?? 0) + alpha) / denom : 0));
}

/**
 * 고른 브랜드 하나에 대한 길잡이.
 * @returns { brand, shares:{surface:share}, order:[surface...] (큰 순), ask, lift, even, noData } | null
 *   noData: 이번 기간 어느 AI도 이 브랜드를 언급하지 않음 (비교할 근거 없음 → even 으로도 표시)
 */
export function categoryGuide(slim, category, brandId) {
  const idx = category.pool.findIndex((b) => b.id === brandId);
  if (idx < 0) return null;
  const shares = {};
  slim.surfaces.forEach((s, i) => { shares[s] = poolShares(category, i)[idx]; });
  // 동점이면 표면 고정 순서가 앞선 쪽
  const order = [...slim.surfaces].sort((a, b) => shares[b] - shares[a] || slim.surfaces.indexOf(a) - slim.surfaces.indexOf(b));
  const mean = slim.surfaces.reduce((a, s) => a + shares[s], 0) / slim.surfaces.length;
  const lift = mean > 0 ? shares[order[0]] / mean : 1;
  const noData = category.pool[idx].m.every((v) => !v);
  return { brand: category.pool[idx], shares, order, ask: order[0], lift, even: noData || lift < EVEN_LIFT, noData };
}

/** 카테고리에서 AI마다 가장 자주 꺼낸 브랜드 (언급 수 기준, 동점이면 풀 앞쪽) */
export function topBrandBySurface(slim, category) {
  return slim.surfaces.map((s, i) => {
    let best = null;
    for (const b of category.pool) if (!best || b.m[i] > best.m[i]) best = b;
    return { surface: s, brand: best, mentions: best?.m[i] ?? 0 };
  });
}

/**
 * 고른 것 전체 요약: "나에게 맞는 AI".
 * 카테고리마다 각 AI 의 비중을 그 카테고리 최고 비중으로 나눈 값(1 = 그 카테고리에서 가장 잘 맞는 AI)을 평균해 0~100.
 * @param picks { [categoryKey]: brandId }
 * @returns { count, top, tie, ranking:[{surface, rate, wins}], items:[{category, guide}] } | null
 */
export function summarize(slim, picks) {
  const items = [];
  for (const c of slim.categories) {
    const id = picks?.[c.key];
    if (!id) continue;
    const g = categoryGuide(slim, c, id);
    if (g) items.push({ category: c, guide: g });
  }
  if (items.length === 0) return null;
  const ranking = slim.surfaces.map((s) => {
    let sum = 0;
    let wins = 0;
    for (const { guide } of items) {
      sum += guide.shares[s] / guide.shares[guide.ask];
      if (guide.ask === s) wins++;
    }
    return { surface: s, rate: Math.round((100 * sum) / items.length), raw: sum / items.length, wins };
  });
  ranking.sort((a, b) => b.raw - a.raw || b.wins - a.wins || slim.surfaces.indexOf(a.surface) - slim.surfaces.indexOf(b.surface));
  const tie = ranking.length > 1 && Math.abs(ranking[0].raw - ranking[1].raw) < 1e-12;
  return { count: items.length, top: ranking[0].surface, tie, ranking: ranking.map(({ raw, ...r }) => r), items };
}

/** picks → 공유 코드 "2" + 카테고리 순서대로 한 글자(풀 index, 안 고르면 "-") */
export function encodeShare(slim, picks) {
  let any = false;
  let out = SHARE_VERSION;
  for (const c of slim.categories) {
    const i = c.pool.findIndex((b) => b.id === picks?.[c.key]);
    if (i >= 0) { out += CODE[i]; any = true; } else out += '-';
  }
  return any ? out : null;
}

/** 공유 코드 → picks 또는 null (형식·버전·길이가 틀리거나 하나도 안 골랐으면) */
export function decodeShare(slim, code) {
  if (typeof code !== 'string' || code[0] !== SHARE_VERSION || code.length !== slim.categories.length + 1) return null;
  const picks = {};
  for (let k = 0; k < slim.categories.length; k++) {
    const ch = code[k + 1];
    if (ch === '-') continue;
    const brand = slim.categories[k].pool[CODE.indexOf(ch)];
    if (!brand || CODE.indexOf(ch) < 0) return null;
    picks[slim.categories[k].key] = brand.id;
  }
  return Object.keys(picks).length ? picks : null;
}

/** 저장된 picks 에서 지금 데이터에 없는 카테고리·브랜드를 뺀다 (주간 갱신으로 풀이 바뀌었을 때) */
export function cleanPicks(slim, picks) {
  const out = {};
  for (const c of slim.categories) {
    const id = picks?.[c.key];
    if (id && c.pool.some((b) => b.id === id)) out[c.key] = id;
  }
  return out;
}

/**
 * AI 하나가 카테고리마다 "유독 자주" 꺼낸 브랜드: 그 AI 의 비중 ÷ 6개 AI 평균 비중(lift)이 가장 큰 브랜드.
 * @param opts.choicesOnly 큐레이션 선택지 안에서만 고른다 (친숙한 이름 위주)
 * @returns [{ category, brand, share, mean, lift }] lift 큰 순
 */
export function surfaceFavorites(slim, surface, { choicesOnly = false } = {}) {
  const si = slim.surfaces.indexOf(surface);
  if (si < 0) return [];
  const out = [];
  for (const c of slim.categories) {
    const cols = slim.surfaces.map((_, i) => poolShares(c, i));
    let best = null;
    c.pool.forEach((b, r) => {
      if (choicesOnly && !b.choice) return;
      const share = cols[si][r];
      const mean = cols.reduce((a, col) => a + col[r], 0) / cols.length;
      const lift = mean > 0 ? share / mean : 0;
      if (!best || lift > best.lift) best = { category: c, brand: b, share, mean, lift };
    });
    if (best) out.push(best);
  }
  return out.sort((a, b) => b.lift - a.lift);
}

/** 카테고리에 이번 기간 측정 데이터가 있는지 (답변 수와 언급이 하나라도 있어야 함) */
export function hasData(category) {
  return (category.attempts ?? 0) > 0 && category.pool.some((b) => b.m.some((v) => v > 0));
}

/** 카테고리에서 6개 AI 의 1위 브랜드가 몇 가지로 갈리는지 */
export function leaderSpread(slim, category) {
  return new Set(topBrandBySurface(slim, category).map((t) => t.brand?.id)).size;
}
