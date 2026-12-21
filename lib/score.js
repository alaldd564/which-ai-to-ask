// AI 성향 점수 계산 (순수 함수). 입력: data/genrank.json, 선택 { [categoryKey]: brandId }
//
// share(s,c) = (mentions(s,b) + α) / (Σ_선택지 mentions(s,·) + α·n)
//   - 분모는 그 카테고리 선택지 브랜드들의 언급 합 (선택지끼리 합 = 1)
//   - α(가산 평활, 기본 1): 언급이 적은 표면에서 한 번의 언급이 점유율을 크게 흔드는 것을 줄임.
//     α=0 이면 CLAUDE.md 원식 그대로이며, 분모 0 → share 0
//   - α>0 이고 해당 표면의 언급이 모두 0이면 모든 선택지가 1/n (중립)
// score(s) = 답한 카테고리들의 share(s,c) 평균 → 최고점 표면이 결과 유형
// rate(s)  = 100 × score(s) / M,  M = max_s 평균_c max_b share(s,c,b)  (모든 표면에 같은 분모 → 순위 보존)
//   → "가장 AI 취향에 맞게 골랐을 때"를 100으로 둔 일치율
//
// 동점 규칙: score 차이 1e-9 이하 → (1) 카테고리별 1위(top pick) 횟수가 많은 표면 → (2) surfaces 순서
// 누락 규칙: 데이터에 없는 카테고리·브랜드 선택은 건너뜀(skipped). 유효 선택 0개면 null
//            어떤 카테고리에 특정 표면 데이터가 없으면 그 표면 평균에서 해당 카테고리를 뺌

export const DEFAULT_ALPHA = 1;
const EPS = 1e-9;

/** 카테고리 하나에서 표면 s 의 브랜드별 share */
export function categoryShares(category, surfaceKey, alpha = DEFAULT_ALPHA) {
  const ids = category.brands.map((b) => b.id);
  const cells = ids.map((id) => category.matrix?.[id]?.[surfaceKey]);
  if (cells.some((c) => c == null)) return null; // 이 표면 데이터 없음
  const mentions = cells.map((c) => Math.max(0, Number(c.mentions) || 0));
  const denom = mentions.reduce((a, m) => a + m, 0) + alpha * ids.length;
  return Object.fromEntries(ids.map((id, i) => [id, denom > 0 ? (mentions[i] + alpha) / denom : 0]));
}

/**
 * @param data genrank.json
 * @param picks { [categoryKey]: brandId }
 * @param opts { alpha }
 * @returns null | {
 *   type: surfaceKey, tie: boolean,
 *   ranking: [{ key, name, score, rate }],         // rate 내림차순(= score 내림차순)
 *   categories: [{ key, label, brandId, brandLabel, shares:{s:share}, topSurfaces:[s] }],
 *   answered: number, skipped: [categoryKey]
 * }
 */
export function computeResult(data, picks, { alpha = DEFAULT_ALPHA } = {}) {
  const surfaces = data?.surfaces ?? [];
  if (surfaces.length === 0 || !picks) return null;

  const sum = {}; const count = {}; const maxSum = {}; const topWins = {};
  for (const s of surfaces) { sum[s.key] = 0; count[s.key] = 0; maxSum[s.key] = 0; topWins[s.key] = 0; }

  const perCategory = [];
  const skipped = [];
  for (const [catKey, brandId] of Object.entries(picks)) {
    const category = data.categories?.find((c) => c.key === catKey);
    const brand = category?.brands.find((b) => b.id === brandId);
    if (!category || !brand) { skipped.push(catKey); continue; }

    const shares = {};
    for (const s of surfaces) {
      const sh = categoryShares(category, s.key, alpha);
      if (!sh) continue;
      shares[s.key] = sh[brandId];
      sum[s.key] += sh[brandId];
      maxSum[s.key] += Math.max(...Object.values(sh));
      count[s.key] += 1;
    }
    const keys = Object.keys(shares);
    if (keys.length === 0) { skipped.push(catKey); continue; }
    const best = Math.max(...keys.map((k) => shares[k]));
    const topSurfaces = keys.filter((k) => best - shares[k] <= EPS);
    for (const k of topSurfaces) topWins[k] += 1;

    perCategory.push({
      key: category.key, label: category.label, url: category.url,
      brandId, brandLabel: brand.label, brandUrl: brand.url,
      shares, topSurfaces,
    });
  }
  if (perCategory.length === 0) return null;

  const scored = surfaces
    .filter((s) => count[s.key] > 0)
    .map((s, order) => ({
      key: s.key, name: s.name, order,
      score: sum[s.key] / count[s.key],
      maxScore: maxSum[s.key] / count[s.key],
      wins: topWins[s.key],
    }));
  if (scored.length === 0) return null;

  const M = Math.max(...scored.map((s) => s.maxScore));
  scored.sort((a, b) => (Math.abs(b.score - a.score) > EPS ? b.score - a.score : b.wins - a.wins || a.order - b.order));
  const tie = scored.length > 1 && Math.abs(scored[0].score - scored[1].score) <= EPS;

  return {
    type: scored[0].key,
    tie,
    ranking: scored.map(({ key, name, score }) => ({
      key, name, score, rate: M > 0 ? Math.round((100 * score) / M) : 0,
    })),
    categories: perCategory,
    answered: perCategory.length,
    skipped,
  };
}
