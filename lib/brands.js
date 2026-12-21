import { categoryGuide } from './guide.js';

/**
 * 브랜드 페이지(/b/[key]) 모음.
 * 주소는 GenRank 브랜드 id(UUID) 앞 8자. 겹치면 겹치지 않을 때까지 늘린다.
 * 한 브랜드가 여러 카테고리 풀에 있으면 카테고리마다 결과를 따로 담는다.
 */
export function listBrands(slim) {
  const byId = new Map();
  for (const c of slim.categories) {
    for (const b of c.pool) {
      if (!byId.has(b.id)) byId.set(b.id, { id: b.id, label: b.label, url: b.url, entries: [] });
      const g = categoryGuide(slim, c, b.id);
      if (g) byId.get(b.id).entries.push({ category: c, guide: g });
    }
  }
  const all = [...byId.values()];
  let len = 8;
  while (len < 36 && new Set(all.map((b) => b.id.slice(0, len))).size < all.length) len += 4;
  for (const b of all) b.key = b.id.slice(0, len);
  return all;
}

/** 브랜드 id → 페이지 경로. 모음에 없으면 null */
export function brandPathMap(brands) {
  return Object.fromEntries(brands.map((b) => [b.id, `/b/${b.key}/`]));
}
