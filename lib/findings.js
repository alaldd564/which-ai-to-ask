// "이번 주 발견": GenRank.com 매트릭스를 AI 축으로 다시 읽어 나온 사실들 (순수 함수, 테스트 대상)
//
// GenRank.com 화면은 카테고리마다 브랜드 순위를 보여 준다. 여기서는 같은 숫자를 AI끼리 견줘
// 순위표만 봐서는 알 수 없는 것을 찾는다. 문장은 매주 새 데이터로 다시 계산되며, 지어낸 값은 없다.
// 모든 사실은 근거 숫자(언급 수 / 답변 수)와 GenRank.com 카테고리·브랜드 링크를 함께 돌려준다.

import { topBrandBySurface, leaderSpread } from './guide.js';
import { TYPES, josa, wasIt } from './site.js';
import { sourceSplit, typeName } from './sources.js';

const nm = (s) => TYPES[s]?.name ?? s;
// 같은 회사가 만든 표면끼리 (닮은 정도 비교용)
export const MAKERS = { google: ['gemini', 'google-aio'], naver: ['naver-briefing', 'naver-aitab'] };

/** 고른 브랜드의 AI별 언급 수 중 최대·최소 (동점이면 표면 고정 순서가 앞선 쪽) */
function extremes(surfaces, m) {
  let hi = 0;
  let lo = 0;
  m.forEach((v, i) => { if (v > m[hi]) hi = i; if (v < m[lo]) lo = i; });
  return { hi: { surface: surfaces[hi], mentions: m[hi] }, lo: { surface: surfaces[lo], mentions: m[lo] } };
}

/**
 * 같은 브랜드를 두고 AI 사이 언급 차이가 가장 큰 경우 (카테고리당 하나, 큐레이션 선택지 안에서)
 * @returns [{ category, brand, hi, lo, attempts, gap }] gap = (최대-최소)/답변 수, 큰 순
 */
export function biggestGaps(slim, limit = 3) {
  const best = [];
  for (const c of slim.categories) {
    if (!c.attempts) continue;
    let top = null;
    for (const b of c.pool) {
      if (!b.choice) continue;
      const { hi, lo } = extremes(slim.surfaces, b.m);
      const gap = (hi.mentions - lo.mentions) / c.attempts;
      if (!top || gap > top.gap) top = { category: c, brand: b, hi, lo, attempts: c.attempts, gap };
    }
    if (top && top.gap > 0) best.push(top);
  }
  return best.sort((a, b) => b.gap - a.gap).slice(0, limit);
}

/**
 * 한 AI만 거의 혼자 꺼내는 브랜드: 그 AI는 minMentions번 이상, 나머지 AI 중 (전체-2)곳 이상이 1번 이하
 * @returns [{ category, brand, surface, mentions, others:[{surface, mentions}], attempts }] 언급 수 큰 순
 */
export function soloBrands(slim, { minMentions = 5, limit = 3 } = {}) {
  const out = [];
  for (const c of slim.categories) for (const b of c.pool) {
    const { hi } = extremes(slim.surfaces, b.m);
    if (hi.mentions < minMentions) continue;
    const others = slim.surfaces.map((s, i) => ({ surface: s, mentions: b.m[i] })).filter((o) => o.surface !== hi.surface);
    const quiet = others.filter((o) => o.mentions <= 1).length;
    if (quiet >= slim.surfaces.length - 2) out.push({ category: c, brand: b, surface: hi.surface, mentions: hi.mentions, others, attempts: c.attempts });
  }
  return out.sort((a, b) => b.mentions - a.mentions || b.others.filter((o) => o.mentions === 0).length - a.others.filter((o) => o.mentions === 0).length).slice(0, limit);
}

/**
 * 한 AI만 한 번도 꺼내지 않는 이름: 큐레이션 보기 브랜드 중 그 AI는 0번인데
 * 다른 AI 대부분(전체-2곳 이상)이 minOther번 이상 꺼낸 경우. "AI 한 곳에만 물으면 놓치는 이름"
 * @returns { rows:[{ category, brand, surface, others:[{surface, mentions}], otherMin, otherSum, attempts }], bySurface:{surface:count} }
 */
export function blindSpots(slim, { minOther = 3 } = {}) {
  const rows = [];
  const bySurface = Object.fromEntries(slim.surfaces.map((s) => [s, 0]));
  for (const c of slim.categories) for (const b of c.pool) {
    if (!b.choice) continue;
    b.m.forEach((v, i) => {
      if (v !== 0) return;
      const others = slim.surfaces.map((s, j) => ({ surface: s, mentions: b.m[j] })).filter((_, j) => j !== i);
      if (others.filter((o) => o.mentions >= minOther).length < slim.surfaces.length - 2) return;
      bySurface[slim.surfaces[i]] += 1;
      rows.push({ category: c, brand: b, surface: slim.surfaces[i], others, order: c.pool.indexOf(b),
        otherMin: Math.min(...others.map((o) => o.mentions)), otherSum: others.reduce((a, o) => a + o.mentions, 0), attempts: c.attempts });
    });
  }
  // 다른 AI가 고르게 꺼낸 것(최소 5번 이상) 먼저, 그 안에서는 보기 순서가 앞선(더 익숙한) 브랜드 먼저
  rows.sort((a, b) => (b.otherMin >= 5) - (a.otherMin >= 5) || a.order - b.order || b.otherSum - a.otherSum);
  return { rows, bySurface };
}

/** 6개 AI의 1위 브랜드가 가장 많이 갈린 카테고리와, 모두 같은 1위를 꼽은 카테고리 */
export function agreement(slim) {
  const rows = slim.categories.map((c) => ({ category: c, spread: leaderSpread(slim, c), leaders: topBrandBySurface(slim, c) }));
  const max = Math.max(0, ...rows.map((r) => r.spread));
  return {
    split: rows.filter((r) => r.spread === max && max > 1),
    same: rows.filter((r) => r.spread === 1),
    total: rows.length,
  };
}

/** 표면별 "카테고리 안 언급 비중" 벡터 (모든 카테고리 이어 붙임) */
function shareVectors(slim) {
  return slim.surfaces.map((_, i) => slim.categories.flatMap((c) => {
    const t = c.pool.reduce((a, b) => a + (b.m[i] ?? 0), 0);
    return c.pool.map((b) => (t > 0 ? (b.m[i] ?? 0) / t : 0));
  }));
}
function cosine(a, b) {
  let d = 0; let x = 0; let y = 0;
  a.forEach((v, k) => { d += v * b[k]; x += v * v; y += b[k] * b[k]; });
  return x > 0 && y > 0 ? d / Math.sqrt(x * y) : 0;
}

/**
 * AI 두 곳씩 답변이 얼마나 닮았는지 (언급 비중 벡터의 코사인 유사도, 0~1)
 * @returns { pairs:[{a, b, sim, rank}] 닮은 순, sameMaker:[{maker, a, b, sim, rank}] }
 */
export function similarity(slim) {
  const v = shareVectors(slim);
  const pairs = [];
  for (let i = 0; i < slim.surfaces.length; i++) {
    for (let j = i + 1; j < slim.surfaces.length; j++) pairs.push({ a: slim.surfaces[i], b: slim.surfaces[j], sim: cosine(v[i], v[j]) });
  }
  pairs.sort((p, q) => q.sim - p.sim);
  pairs.forEach((p, k) => { p.rank = k + 1; });
  const sameMaker = Object.entries(MAKERS).map(([maker, [a, b]]) => {
    const p = pairs.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
    return p ? { maker, ...p } : null;
  }).filter(Boolean);
  return { pairs, sameMaker };
}

/**
 * AI마다 꼽은 1위가 GenRank.com 종합 1위와 같은 카테고리 수
 * @param rank1 { [categoryKey]: brandId } GenRank 종합 1위
 */
export function rankOneMatch(slim, rank1) {
  const n = slim.categories.filter((c) => rank1[c.key]).length;
  const rows = slim.surfaces.map((s, i) => ({
    surface: s,
    hits: slim.categories.filter((c) => rank1[c.key] && topBrandBySurface(slim, c)[i].brand?.id === rank1[c.key]).length,
  }));
  return { n, rows: rows.sort((a, b) => b.hits - a.hits || slim.surfaces.indexOf(a.surface) - slim.surfaces.indexOf(b.surface)) };
}

/** AI마다 이 서비스의 보기 브랜드 이름을 꺼낸 총횟수 (모든 AI가 같은 질문 수를 받는다) */
export function mentionVolume(slim) {
  const rows = slim.surfaces.map((s, i) => ({ surface: s, total: slim.categories.reduce((a, c) => a + c.pool.reduce((x, b) => x + (b.m[i] ?? 0), 0), 0) }));
  return rows.sort((a, b) => b.total - a.total);
}

/** data/genrank.json → { 카테고리키: GenRank 종합 1위 브랜드 id } */
export function rankOneMap(data) {
  const out = {};
  for (const c of data.categories ?? []) {
    const r1 = (c.top ?? []).find((t) => t.rank === 1) ?? (c.brands ?? []).find((b) => b.rank === 1);
    if (r1) out[c.key] = r1.id;
  }
  return out;
}

const cat = (c) => ({ label: `GenRank.com ${c.label} 카테고리`, href: c.url, external: true });
const brandLink = (b) => ({ label: `GenRank.com ${b.label}`, href: b.url, external: true });
const local = (c) => ({ label: `${c.label}에서 내 AI 찾기`, href: `/c/${c.key}/` });

/**
 * 화면에 보여 줄 발견 목록. 데이터가 부족한 사실은 빠진다.
 * @returns [{ id, title, body, rows:[{label, value, ai?, n}] n = 막대 길이용 숫자, links:[{label, href, external?}], note? }]
 */
export function buildFindings(slim, rank1 = {}) {
  const out = [];

  const blind = blindSpots(slim);
  if (blind.rows.length) {
    const t = blind.rows[0];
    const lo = Math.min(...t.others.map((o) => o.mentions));
    const hi = Math.max(...t.others.map((o) => o.mentions));
    const more = [];
    for (const r of blind.rows) if (r.surface !== t.surface && !more.some((x) => x.surface === r.surface)) more.push(r);
    const counts = slim.surfaces.map((s) => ({ s, n: blind.bySurface[s] })).sort((a, b) => b.n - a.n);
    out.push({
      id: 'blind',
      title: `${josa(nm(t.surface), '은는')} ${t.category.label} 추천 답 ${t.attempts}번에서 ${josa(t.brand.label, '을를')} 한 번도 꺼내지 않았어요`,
      body: `같은 질문에 다른 AI ${t.others.length}곳은 ${lo === hi ? `모두 ${lo}번씩` : `${lo}~${hi}번씩`} ${josa(t.brand.label, '을를')} 꺼냈어요. `
        + (more.length ? `${more.map((r) => `${josa(nm(r.surface), '은는')} ${r.category.label}의 ${josa(r.brand.label, '을를')}`).join(', ')} 한 번도 꺼내지 않았고요. ` : '')
        + `이렇게 다른 AI들은 꺼내는데 혼자만 빠뜨리는 이름이 ${counts.filter((c) => c.n > 0).map((c) => `${nm(c.s)} ${c.n}개`).join(', ')} 있어요. AI 한 곳에만 물으면 놓치는 이름이 생기는 이유예요.`,
      rows: [{ label: nm(t.surface), value: '0번', ai: t.surface, n: 0 }, ...t.others.map((o) => ({ label: nm(o.surface), value: `${o.mentions}번`, ai: o.surface, n: o.mentions }))].sort((a, b) => b.n - a.n),
      note: `${t.category.label} 질문에 대한 최근 4주 답변 ${t.attempts}번 가운데 ${josa(t.brand.label, '이가')} 나온 횟수예요. 개수는 ${slim.categories.length}개 카테고리 보기 브랜드 중 그 AI만 0번이고 다른 AI 대부분이 3번 이상 꺼낸 이름의 수예요.`,
      links: [brandLink(t.brand), cat(t.category), { label: '받은 답에서 빠진 이름 점검하기', href: '/check/' }],
    });
  }

  const sim = similarity(slim);
  if (sim.pairs.length >= 2 && sim.pairs[0].sim > 0) {
    const top = sim.pairs[0];
    const low = sim.pairs.at(-1);
    const naver = sim.sameMaker.find((x) => x.maker === 'naver');
    const parts = [`${josa(nm(top.a), '과와')} ${nm(top.b)}의 답이 가장 닮았고, ${josa(nm(low.a), '과와')} ${nm(low.b)}의 답이 가장 달라요.`];
    if (naver) parts.push(`같은 네이버인데도 ${josa(nm(naver.a), '과와')} ${josa(nm(naver.b), '은는')} ${sim.pairs.length}쌍 중 ${naver.rank}번째로 닮았어요.`);
    out.push({
      id: 'twins',
      title: `가장 닮은 AI 둘은 ${josa(nm(top.a), '과와')} ${nm(top.b)}`,
      body: parts.join(' '),
      rows: [top, ...sim.sameMaker.filter((x) => x !== top && x.rank !== 1), low]
        .filter((p, k, arr) => arr.indexOf(p) === k)
        .map((p) => ({ label: `${nm(p.a)} · ${nm(p.b)}`, value: `${Math.round(p.sim * 100)}점 (${p.rank}위)`, n: p.sim })),
      note: `26개 카테고리에서 AI마다 각 브랜드가 언급에서 차지한 비중을 늘어놓고, 두 AI가 얼마나 같은 방향인지(코사인 유사도)를 100점 만점으로 쟀어요.`,
      links: [],
    });
  }

  const ag = agreement(slim);
  if (ag.split.length) {
    const r = ag.split[0];
    out.push({
      id: 'split',
      title: `${r.category.label}: AI ${slim.surfaces.length}곳이 1위를 ${r.spread}가지로 꼽았어요`,
      body: ag.same.length
        ? `반대로 ${ag.same.map((x) => `${x.category.label}(${x.leaders[0].brand.label})`).join(', ')}에서는 모든 AI가 같은 1위를 꼽았어요. ${ag.total}개 카테고리 중 ${ag.total - ag.same.length}곳은 AI마다 1위가 달라요.`
        : `${ag.total}개 카테고리 모두 AI마다 1위가 달라요.`,
      rows: r.leaders.map((t) => ({ label: nm(t.surface), value: `${t.brand.label} (${t.mentions}번)`, ai: t.surface, n: t.mentions })),
      note: `괄호 안은 최근 4주 답변 ${r.category.attempts}번 가운데 그 이름이 나온 횟수예요.`,
      links: [cat(r.category), local(r.category)],
    });
  }

  for (const g of biggestGaps(slim, 2)) {
    out.push({
      id: `gap-${g.category.key}`,
      title: `${g.brand.label}: ${josa(nm(g.hi.surface), '은는')} ${g.hi.mentions}번, ${josa(nm(g.lo.surface), '은는')} ${g.lo.mentions}번`,
      body: `${g.category.label} 질문에 대한 답변 ${g.attempts}번 가운데 ${josa(g.brand.label, '을를')} 꺼낸 횟수예요. 같은 질문인데 AI에 따라 이만큼 차이가 나요.`,
      rows: g.brand.m.map((v, i) => ({ label: nm(slim.surfaces[i]), value: `${v}번`, ai: slim.surfaces[i], n: v })).sort((a, b) => b.n - a.n),
      links: [brandLink(g.brand), cat(g.category), local(g.category)],
    });
  }

  for (const s of soloBrands(slim, { limit: 2 })) {
    const zero = s.others.filter((o) => o.mentions === 0).length;
    out.push({
      id: `solo-${s.category.key}-${s.brand.id}`,
      title: `${josa(s.brand.label, '은는')} ${nm(s.surface)}만 꺼내요`,
      body: `${s.category.label} 답변 ${s.attempts}번 중 ${josa(nm(s.surface), '은는')} ${s.mentions}번 언급했지만, 다른 AI ${s.others.length}곳 중 ${zero}곳은 한 번도 꺼내지 않았어요. 이 브랜드가 궁금하면 ${nm(s.surface)}에게 묻는 게 빨라요.`,
      rows: [{ label: nm(s.surface), value: `${s.mentions}번`, ai: s.surface, n: s.mentions }, ...s.others.map((o) => ({ label: nm(o.surface), value: `${o.mentions}번`, ai: o.surface, n: o.mentions }))],
      links: [brandLink(s.brand), cat(s.category), local(s.category)],
    });
  }

  const vol = mentionVolume(slim);
  if (vol.length >= 2 && vol.at(-1).total > 0) {
    const [hi, lo] = [vol[0], vol.at(-1)];
    out.push({
      id: 'volume',
      title: `${josa(nm(hi.surface), '은는')} ${nm(lo.surface)}보다 브랜드 이름을 ${(hi.total / lo.total).toFixed(1)}배 많이 꺼내요`,
      body: `모든 AI가 같은 질문을 같은 횟수만큼 받았어요. 그런데 답에 브랜드 이름을 넣는 정도는 AI마다 크게 달라요. 여러 이름을 받아 놓고 견주고 싶다면 ${nm(hi.surface)}에게 묻는 쪽이 후보를 더 많이 받아요.`,
      rows: vol.map((v) => ({ label: nm(v.surface), value: `${v.total.toLocaleString('ko-KR')}번`, ai: v.surface, n: v.total })),
      note: '이 서비스가 다루는 26개 카테고리, 보기 브랜드 기준 최근 4주 합계예요.',
      links: [],
    });
  }

  const src = sourceSplit(slim);
  if (src) {
    out.push({
      id: 'sources',
      title: `AI 답의 출처도 카테고리마다 달라요: ${josa(src.rows[0].category.label, '은는')} ${src.rows[0].domain}`,
      body: `${src.common.total}개 카테고리 중 ${src.common.count}곳은 AI 답변이 가장 많이 출처로 든 사이트가 ${wasIt(src.common.domain)}. 나머지 ${src.common.total - src.common.count}곳은 달랐어요. ${src.rows.slice(0, 3).map((r) => `${josa(r.category.label, '은는')} ${typeName(r.type)}인 ${josa(r.domain, '이가')}`).join(', ')} 1위예요. 추천을 확인하고 싶다면 그 출처를 직접 보는 게 빨라요.`,
      rows: src.rows.map((r) => ({ label: `${r.category.label} · ${r.domain}`, value: `${Math.round(r.share * 100)}%`, n: r.share })),
      note: '퍼센트는 그 카테고리 상위 출처 사이트 10곳이 출처로 나온 답변 수 가운데 1위 사이트의 비중이에요. 6개 AI 합산, 최근 4주.',
      links: src.rows.slice(0, 2).flatMap((r) => [cat(r.category), local(r.category)]),
    });
  }

  const r1 = rankOneMatch(slim, rank1);
  if (r1.n > 0) {
    const [hi, lo] = [r1.rows[0], r1.rows.at(-1)];
    out.push({
      id: 'rank-one',
      title: `GenRank.com 종합 1위와 가장 자주 같은 답을 내는 AI는 ${nm(hi.surface)}`,
      body: `${r1.n}개 카테고리 중 ${josa(nm(hi.surface), '은는')} ${hi.hits}곳에서 종합 1위와 같은 브랜드를 가장 많이 꺼냈고, ${josa(nm(lo.surface), '은는')} ${lo.hits}곳뿐이었어요. 종합 순위와 다른 답이 궁금하다면 ${nm(lo.surface)}에게 물어보세요.`,
      rows: r1.rows.map((r) => ({ label: nm(r.surface), value: `${r.hits} / ${r1.n}곳`, ai: r.surface, n: r.hits })),
      note: 'GenRank.com 종합 지수는 6개 AI의 답을 가중 합산하므로, 가중치가 큰 AI일수록 종합 1위와 겹치기 쉬워요.',
      links: [{ label: 'GenRank.com 전체 카테고리', href: 'https://www.genrank.com/ko-kr', external: true }],
    });
  }

  return out;
}
