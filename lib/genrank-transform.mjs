// GenRank API v2 원본 → data/genrank.json 가공 (순수 함수, 네트워크 없음)

export const GENRANK_SITE = 'https://www.genrank.com';
export const categoryUrl = (key) => `${GENRANK_SITE}/ko-kr/c/${encodeURIComponent(key)}`;
export const entityUrl = (slug) => `${GENRANK_SITE}/ko-kr/e/${encodeURIComponent(slug)}`;
export const questionUrl = (slug) => `${GENRANK_SITE}/ko-kr/q/${encodeURIComponent(slug)}`;

// 표면 키는 model_id(모델 교체 시 바뀜) 대신 고정 키를 쓴다. 순서 = 화면 기본 순서
export const SURFACES = [
  { key: 'chatgpt', name: 'ChatGPT' },
  { key: 'claude', name: 'Claude' },
  { key: 'gemini', name: 'Gemini' },
  { key: 'google-aio', name: '구글 AI 개요' },
  { key: 'naver-briefing', name: '네이버 AI 브리핑' },
  { key: 'naver-aitab', name: '네이버 AI탭' },
];

/** /models 항목(또는 matrix surface) → 고정 표면 키. 알 수 없으면 null */
export function surfaceKeyOf(model) {
  const id = String(model.model_id ?? '').toLowerCase();
  const provider = String(model.provider ?? '').toLowerCase();
  if (id.includes('naver-ai-overview')) return 'naver-briefing';
  if (id.includes('naver-ai-mode')) return 'naver-aitab';
  if (id.includes('google-ai-overview')) return 'google-aio';
  if (id.startsWith('openai/') || provider === 'openai') return 'chatgpt';
  if (id.startsWith('anthropic/') || provider === 'anthropic') return 'claude';
  if (id.startsWith('google/') || (provider === 'google' && model.collection === 'api')) return 'gemini';
  return null;
}

/** /runs 응답에서 가장 최근 completed national 주차 (YYYY-MM-DD) */
export function latestCompletedWeek(runsResponse) {
  const weeks = (runsResponse?.runs ?? [])
    .filter((r) => r.status === 'completed' && (r.scope ?? 'national') === 'national')
    .map((r) => r.week_start)
    .filter(Boolean)
    .sort();
  return weeks.at(-1) ?? null;
}

/** /models 응답 → 표면 목록 (고정 키 순서, 현재 모델 이름·가중치 포함) */
export function buildSurfaces(modelsResponse) {
  const byKey = new Map();
  const unknown = [];
  for (const m of modelsResponse?.models ?? []) {
    const key = surfaceKeyOf(m);
    if (!key) { unknown.push(m.model_id); continue; }
    byKey.set(key, { modelId: m.model_id, modelName: m.name, weight: m.weight });
  }
  const surfaces = SURFACES.filter((s) => byKey.has(s.key)).map((s) => ({ ...s, ...byKey.get(s.key) }));
  return { surfaces, unknown };
}

/**
 * 카테고리 하나 가공.
 * @param cfg config/categories.json 의 카테고리 { key, label, question, brands:[{id,slug,name,label}] }
 * @param matrix /categories/{key}/matrix 응답 (limit=topN + 선택지 pin)
 * @returns { category, warnings }
 */
export function buildCategory(cfg, matrix, { topN = 10 } = {}) {
  const warnings = [];
  const rows = matrix?.rows ?? [];
  const surfaceKeys = (matrix?.surfaces ?? []).map((s) => ({ modelId: s.model_id, key: surfaceKeyOf(s) }));

  const brands = [];
  const mx = {};
  for (const b of cfg.brands) {
    // 병합된 브랜드는 pin 으로 새 id 행이 오므로 id → slug 순으로 찾는다
    const row = rows.find((r) => r.id === b.id) ?? rows.find((r) => r.slug === b.slug);
    if (!row) { warnings.push(`${cfg.key}: 브랜드 행 없음 ${b.label} (${b.id})`); continue; }
    if (row.id !== b.id) warnings.push(`${cfg.key}: ${b.label} id 변경 ${b.id} → ${row.id} (config 갱신 필요)`);
    brands.push({
      id: row.id,
      slug: row.slug,
      name: row.name,
      label: b.label,
      url: entityUrl(row.slug),
      rank: row.rank ?? null,
    });
    const cells = {};
    for (const s of surfaceKeys) {
      if (!s.key) continue;
      const c = (row.cells ?? []).find((x) => x.model_id === s.modelId);
      cells[s.key] = { mentions: c?.mentions ?? 0, attempts: c?.trials ?? 0 };
    }
    mx[row.id] = cells;
  }

  // 비교용: matrix 상위 행(선택지 pin 행 포함) — 순위순, 표면별 언급 수
  const top = rows
    .filter((r) => r.rank != null)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, topN)
    .map((r) => {
      const mentions = {};
      let attempts = 0;
      for (const s of surfaceKeys) {
        if (!s.key) continue;
        const c = (r.cells ?? []).find((x) => x.model_id === s.modelId);
        mentions[s.key] = c?.mentions ?? 0;
        attempts = Math.max(attempts, c?.trials ?? 0);
      }
      return { id: r.id, slug: r.slug, name: r.name, url: entityUrl(r.slug), rank: r.rank, mentions, attempts };
    });

  return {
    category: {
      key: cfg.key,
      label: cfg.label,
      question: cfg.question,
      group: cfg.group ?? null,
      quick: cfg.quick !== false,
      name: matrix?.category?.name_ko ?? cfg.label,
      url: categoryUrl(cfg.key),
      week: matrix?.meta?.week_start ?? null,
      window: matrix?.window ? { from: matrix.window.from_week, to: matrix.window.to_week } : null,
      brands,
      matrix: mx,
      top,
    },
    warnings,
  };
}

export const TOGETHER_N = 3; // 브랜드마다 함께 나온 이름 몇 개
export const SOURCE_N = 10; // 출처 사이트 몇 곳

/**
 * /categories/{key}/graph 응답 → 화면용 요약 (최근 4주, 6개 AI 합산).
 *   together: { <브랜드 id>: [{ id, slug, name, url, answers }] } — 한 답변에 함께 나온 횟수 많은 순 (ids 의 브랜드만)
 *   sources : { domains: [{ domain, type, answers }], byType: { <type>: answers } } — AI 답변이 근거로 든 사이트
 * graph 가 없으면 null (화면은 해당 칸을 숨긴다)
 */
export function buildGraph(graph, ids) {
  if (!graph || !Array.isArray(graph.nodes)) return null;
  const node = new Map();
  for (const n of [...(graph.sources?.entities ?? []), ...graph.nodes]) node.set(n.id, n);
  const together = {};
  for (const id of ids) {
    const list = (graph.edges ?? [])
      .filter((e) => (e.a === id || e.b === id) && e.a !== e.b)
      .map((e) => ({ other: e.a === id ? e.b : e.a, answers: e.answers ?? 0 }))
      .filter((x) => node.has(x.other) && x.answers > 0)
      .sort((x, y) => y.answers - x.answers || String(x.other).localeCompare(String(y.other)))
      .slice(0, TOGETHER_N)
      .map(({ other, answers }) => {
        const n = node.get(other);
        return { id: n.id, slug: n.slug, name: n.name, url: entityUrl(n.slug), answers };
      });
    if (list.length) together[id] = list;
  }
  const domains = (graph.sources?.domains ?? [])
    .filter((d) => d.domain && (d.answers ?? 0) > 0)
    .sort((a, b) => b.answers - a.answers || a.domain.localeCompare(b.domain))
    .slice(0, SOURCE_N)
    .map((d) => ({ domain: d.domain, type: d.type ?? 'other', answers: d.answers }));
  const byType = {};
  for (const d of domains) byType[d.type] = (byType[d.type] ?? 0) + d.answers;
  return {
    window: graph.window ? { from: graph.window.from_week, to: graph.window.to_week } : null,
    together,
    sources: { domains, byType },
  };
}

/**
 * 같은 상호를 알아보는 열쇠들: "블랙번즈" = "카페 블랙번즈 신촌점", "제이바웃(Jbout)" = "JBOUT Coffee".
 * 지점 이름(○○점), 카페·커피 같은 일반어를 떼고, 괄호 안은 로마자 표기일 때만 별칭으로 쓴다((동명동) 같은 위치는 버림).
 */
export function shopKeys(name) {
  const text = String(name ?? '').normalize('NFC');
  const alias = [...text.matchAll(/\(([^)]*)\)/g)].map((m) => m[1]).filter((x) => /[a-z]/i.test(x) && !/[가-힣]/.test(x));
  const norm = (x) => x.toLowerCase()
    .split(/\s+/).filter((w, i) => i === 0 || !/점$/.test(w)).join(' ')
    .replace(/카페|커피|coffee|cafe|베이커리|bakery|로스터스|roasters/g, '')
    .replace(/[^0-9a-z가-힣]/g, '');
  return [...new Set([text.replace(/\([^)]*\)/g, ' ').trim(), ...alias].map(norm).filter((x) => x.length >= 2))];
}

/** 이름만 다른 같은 상호를 한 곳으로. 언급 수는 더하지 않고 큰 값을 쓴다(같은 답을 두 번 세지 않게) */
export function mergeShops(shops) {
  const total = (x) => Object.values(x.m).reduce((a, b) => a + b, 0);
  const groups = [];
  for (const shop of shops) {
    const keys = new Set(shopKeys(shop.name));
    const items = [shop];
    for (const g of groups.filter((x) => [...keys].some((k) => x.keys.has(k)))) {
      g.keys.forEach((k) => keys.add(k));
      items.push(...g.items);
      groups.splice(groups.indexOf(g), 1);
    }
    groups.push({ keys, items });
  }
  return groups.map(({ items }) => {
    const main = [...items].sort((a, b) => total(b) - total(a) || a.name.length - b.name.length)[0];
    const m = {};
    for (const it of items) for (const [k, v] of Object.entries(it.m)) m[k] = Math.max(m[k] ?? 0, v);
    const aka = items.filter((x) => x !== main).map((x) => x.name);
    return { ...main, m, ...(aka.length ? { aka } : {}) };
  });
}

/**
 * 지역 질문(/questions/{slug}/results) → 동네에서 AI가 부른 가게.
 * cells_4w(최근 4주, AI별 시도·언급)를 6개 표면 키로 모은다. 6개 밖의 표면(빙, 구글 AI 모드 등)은 버린다.
 * @returns { slug, text, url, week, window, trials:{surface:n}, shops:[{ id, slug, name, url, m:{surface:mentions} }] } | null
 */
export function buildRegional(resp) {
  const q = resp?.question;
  const cells = resp?.cells_4w?.cells;
  if (!q?.slug || !Array.isArray(cells)) return null;
  const names = Object.fromEntries((resp.entities ?? []).map((e) => [e.id, e]));
  const trials = {};
  const shops = new Map();
  for (const c of cells) {
    const key = surfaceKeyOf({ model_id: c.model_id });
    if (!key) continue;
    trials[key] = Math.max(trials[key] ?? 0, c.trials ?? 0);
    if (!(c.mentions > 0)) continue;
    const e = names[c.entity_id];
    if (!e) continue;
    const shop = shops.get(e.id) ?? { id: e.id, slug: e.slug, name: e.name, url: entityUrl(e.slug), m: {} };
    shop.m[key] = c.mentions;
    shops.set(e.id, shop);
  }
  const total = (x) => Object.values(x.m).reduce((a, b) => a + b, 0);
  return {
    slug: q.slug, text: q.text, url: questionUrl(q.slug), week: resp.week_start ?? null,
    window: resp.cells_4w.from_week ? { from: resp.cells_4w.from_week, to: resp.cells_4w.to_week } : null,
    trials,
    shops: mergeShops([...shops.values()]).sort((a, b) => Object.keys(b.m).length - Object.keys(a.m).length || total(b) - total(a)),
  };
}

export const METHODOLOGY =
  'GenRank.com API v2의 카테고리별 AI 서비스(표면) 브랜드 언급 수(최근 4주)를 사용합니다. ' +
  '일치율은 이 서비스가 GenRank.com 데이터로 직접 계산한 값이며 GenRank.com의 공식 지표가 아닙니다. ' +
  'AI 답변에 자주 등장하는 정도이며 품질·판매 순위가 아닙니다.';

/** 전체 가공. 검증 실패 시 throw → 호출자는 기존 파일을 유지 */
export function buildGenrankData({ config, runs, models, matrices, graphs = {}, regionals = {}, fetchedAt, minBrands = 3, topN = 10 }) {
  const { surfaces, unknown } = buildSurfaces(models);
  const warnings = unknown.map((id) => `알 수 없는 표면 무시: ${id}`);
  if (surfaces.length === 0) throw new Error('표면을 하나도 매핑하지 못함');

  const categories = [];
  for (const cfg of config.categories) {
    const matrix = matrices[cfg.key];
    if (!matrix) throw new Error(`${cfg.key}: matrix 응답 없음`);
    const { category, warnings: w } = buildCategory(cfg, matrix, { topN });
    warnings.push(...w);
    if (category.brands.length < minBrands) {
      throw new Error(`${cfg.key}: 유효 브랜드 ${category.brands.length}개 (< ${minBrands})`);
    }
    const anyMention = Object.values(category.matrix).some((cells) => Object.values(cells).some((c) => c.mentions > 0));
    if (!anyMention) throw new Error(`${cfg.key}: 언급 데이터가 모두 0`);
    const ids = [...new Set([...category.brands.map((b) => b.id), ...category.top.map((t) => t.id)])];
    const graph = buildGraph(graphs[cfg.key], ids);
    if (graph) category.graph = graph;
    categories.push(category);
  }

  // 동네 질문: 하나가 비어도 전체를 막지 않는다 (경고만)
  const regional = {};
  for (const [key, resp] of Object.entries(regionals)) {
    const r = buildRegional(resp);
    if (r && r.shops.length) regional[key] = r;
    else warnings.push(`동네 질문 ${key}: 가게 데이터 없음`);
  }

  const week = latestCompletedWeek(runs) ?? categories[0]?.week ?? null;
  return {
    data: {
      source: 'GenRank.com',
      sourceUrl: GENRANK_SITE,
      week,
      fetchedAt,
      methodologyVersion: models?.meta?.methodology_version ?? null,
      methodology: METHODOLOGY,
      surfaces,
      groups: config.groups ?? [],
      categories,
      ...(Object.keys(regional).length ? { regional } : {}),
    },
    warnings,
  };
}

/** fetchedAt 을 뺀 내용이 같은지 */
export function sameContent(a, b) {
  if (!a || !b) return false;
  const strip = ({ fetchedAt, ...rest }) => rest;
  return JSON.stringify(strip(a)) === JSON.stringify(strip(b));
}
