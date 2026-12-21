// AI 답변이 근거로 든 사이트 (/graph 의 sources, 6개 AI 합산·최근 4주) 요약 (순수 함수, 테스트 대상)

/** GenRank.com 사이트 종류 → 화면 이름. 모르는 종류는 '기타 사이트' */
export const SOURCE_TYPES = {
  portal: '포털·블로그',
  social: 'SNS·영상',
  community: '커뮤니티',
  shopping: '쇼핑몰',
  media: '언론',
  public: '공공기관',
  reference: '백과사전',
  directory: '앱·리뷰·예약 목록',
  other: '기타 사이트',
};
export const typeName = (t) => SOURCE_TYPES[t] ?? SOURCE_TYPES.other;

/** 카테고리 하나의 출처 요약: 상위 사이트와 종류별 비중(큰 순). 없으면 null */
export function sourceSummary(category, limit = 5) {
  const domains = category?.sources?.domains ?? [];
  if (!domains.length) return null;
  const total = domains.reduce((a, d) => a + d.answers, 0);
  const types = Object.entries(category.sources.byType ?? {})
    .map(([type, n]) => ({ type, name: typeName(type), n, share: total ? n / total : 0 }))
    .sort((a, b) => b.n - a.n);
  return { total, top: domains.slice(0, limit), types };
}

/**
 * "이번 주 발견" 카드: 카테고리마다 1위 출처 사이트가 다르다.
 * 1위 사이트가 가장 흔한 사이트(보통 네이버 블로그)가 아닌 카테고리를, 1위 사이트 비중이 큰 순으로.
 * @returns { common: { domain, count, total }, rows: [{ category, domain, type, answers, share }] } | null
 */
export function sourceSplit(slim, limit = 5) {
  const firsts = slim.categories
    .map((c) => ({ c, s: sourceSummary(c) }))
    .filter((x) => x.s)
    .map(({ c, s }) => ({ category: c, domain: s.top[0].domain, type: s.top[0].type, answers: s.top[0].answers, share: s.top[0].answers / s.total }));
  if (firsts.length < 2) return null;
  const count = {};
  for (const f of firsts) count[f.domain] = (count[f.domain] ?? 0) + 1;
  const [commonDomain, commonCount] = Object.entries(count).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  const rows = firsts
    .filter((f) => f.domain !== commonDomain)
    .sort((a, b) => b.share - a.share || a.category.key.localeCompare(b.category.key));
  // 같은 사이트가 여러 번 나오면 첫 번째만 (다양한 출처를 보여 주려고)
  const seen = new Set();
  const uniq = rows.filter((r) => (seen.has(r.domain) ? false : seen.add(r.domain)));
  if (!uniq.length) return null;
  return { common: { domain: commonDomain, count: commonCount, total: firsts.length }, rows: uniq.slice(0, limit) };
}
