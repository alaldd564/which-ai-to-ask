import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  surfaceKeyOf, latestCompletedWeek, buildSurfaces, buildCategory, buildGenrankData,
  entityUrl, categoryUrl, sameContent,
} from '../lib/genrank-transform.mjs';

const MODELS = {
  meta: { methodology_version: '7.2' },
  models: [
    { model_id: 'openai/gpt-6-luna', name: 'GPT-6 Luna', provider: 'OpenAI', weight: 0.25, collection: 'api' },
    { model_id: 'serpapi/naver-ai-overview', name: 'Naver AI Briefing', provider: 'Naver', weight: 0.23, collection: 'serp' },
    { model_id: 'anthropic/claude-haiku-5.5', name: 'Claude Haiku 5.5', provider: 'Anthropic', weight: 0.19, collection: 'api' },
    { model_id: 'google/gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash-Lite', provider: 'Google', weight: 0.16, collection: 'api' },
    { model_id: 'serpapi/google-ai-overview', name: 'Google AI Overviews', provider: 'Google', weight: 0.09, collection: 'serp' },
    { model_id: 'serpapi/naver-ai-mode', name: 'Naver AI Tab', provider: 'Naver', weight: 0.08, collection: 'serp' },
  ],
};

const surfacesOf = () => MODELS.models.map((m) => ({ model_id: m.model_id, name: m.name }));
const row = (id, slug, name, rank, mentions) => ({
  id, slug, name, rank,
  cells: MODELS.models.map((m, i) => ({ model_id: m.model_id, trials: 32, mentions: mentions[i] })),
});
const MATRIX = {
  meta: { week_start: '2026-12-20' },
  category: { key: 'places-cafes', name_ko: '카페 및 베이커리' },
  window: { from_week: '2026-11-29', to_week: '2026-12-20' },
  surfaces: surfacesOf(),
  rows: [
    row('a', '스타벅스', '스타벅스', 7, [0, 5, 10, 5, 5, 5]),
    row('b', '메가커피', '메가커피', 3, [4, 8, 8, 8, 7, 5]),
    row('c2', '투썸', '투썸', 2, [8, 10, 12, 7, 9, 6]),
  ],
};
const CFG = {
  key: 'places-cafes', label: '카페', question: 'Q?',
  brands: [
    { id: 'a', slug: '스타벅스', name: '스타벅스', label: '스타벅스' },
    { id: 'b', slug: '메가커피', name: '메가커피', label: '메가커피' },
    { id: 'c-old', slug: '투썸', name: '투썸', label: '투썸플레이스' },
    { id: 'gone', slug: 'gone', name: 'gone', label: '없어진 브랜드' },
  ],
};

test('표면 키 매핑: 6개 모두 고정 키', () => {
  assert.deepEqual(MODELS.models.map(surfaceKeyOf),
    ['chatgpt', 'naver-briefing', 'claude', 'gemini', 'google-aio', 'naver-aitab']);
  assert.equal(surfaceKeyOf({ model_id: 'openai/gpt-7' }), 'chatgpt'); // 모델 교체에도 같은 키
  assert.equal(surfaceKeyOf({ model_id: 'x/unknown' }), null);
});

test('buildSurfaces: 고정 순서, 알 수 없는 표면 보고', () => {
  const { surfaces, unknown } = buildSurfaces({ models: [...MODELS.models, { model_id: 'x/new' }] });
  assert.deepEqual(surfaces.map((s) => s.key), ['chatgpt', 'claude', 'gemini', 'google-aio', 'naver-briefing', 'naver-aitab']);
  assert.equal(surfaces[0].modelName, 'GPT-6 Luna');
  assert.deepEqual(unknown, ['x/new']);
});

test('최신 completed national 주차', () => {
  assert.equal(latestCompletedWeek({ runs: [
    { week_start: '2026-12-27', status: 'running', scope: 'national' },
    { week_start: '2026-12-20', status: 'completed', scope: 'national' },
    { week_start: '2026-12-13', status: 'completed', scope: 'national' },
    { week_start: '2026-12-27', status: 'completed', scope: 'regional' },
  ] }), '2026-12-20');
  assert.equal(latestCompletedWeek({ runs: [] }), null);
});

test('URL: 한글 slug 인코딩', () => {
  assert.equal(entityUrl('스타벅스'), 'https://www.genrank.com/ko-kr/e/%EC%8A%A4%ED%83%80%EB%B2%85%EC%8A%A4');
  assert.equal(categoryUrl('places-cafes'), 'https://www.genrank.com/ko-kr/c/places-cafes');
});

test('buildCategory: slug로 병합 id 추적, 없는 브랜드는 경고 후 제외', () => {
  const { category, warnings } = buildCategory(CFG, MATRIX);
  assert.deepEqual(category.brands.map((b) => b.id), ['a', 'b', 'c2']);
  assert.equal(category.brands[2].label, '투썸플레이스');
  assert.deepEqual(category.matrix.a.chatgpt, { mentions: 0, attempts: 32 });
  assert.deepEqual(category.matrix.a.claude, { mentions: 10, attempts: 32 });
  assert.equal(category.week, '2026-12-20');
  assert.deepEqual(category.window, { from: '2026-11-29', to: '2026-12-20' });
  assert.equal(warnings.length, 2);
});

test('buildGenrankData: 정상', () => {
  const { data } = buildGenrankData({
    config: { categories: [CFG] }, models: MODELS, matrices: { 'places-cafes': MATRIX },
    runs: { runs: [{ week_start: '2026-12-20', status: 'completed', scope: 'national' }] },
    fetchedAt: '2026-12-21T00:00:00Z',
  });
  assert.equal(data.week, '2026-12-20');
  assert.equal(data.source, 'GenRank.com');
  assert.equal(data.surfaces.length, 6);
  assert.equal(data.categories[0].brands.length, 3);
});

test('buildGenrankData: 브랜드 부족·데이터 0·matrix 누락이면 throw', () => {
  const base = { models: MODELS, runs: { runs: [] }, fetchedAt: 'x' };
  assert.throws(() => buildGenrankData({ ...base, config: { categories: [CFG] }, matrices: {} }), /matrix 응답 없음/);
  assert.throws(() => buildGenrankData({ ...base, config: { categories: [CFG] }, matrices: { 'places-cafes': MATRIX }, minBrands: 4 }), /유효 브랜드/);
  const zero = { ...MATRIX, rows: MATRIX.rows.map((r) => ({ ...r, cells: r.cells.map((c) => ({ ...c, mentions: 0 })) })) };
  assert.throws(() => buildGenrankData({ ...base, config: { categories: [CFG] }, matrices: { 'places-cafes': zero } }), /모두 0/);
});

test('sameContent: fetchedAt 만 다르면 같음', () => {
  assert.equal(sameContent({ a: 1, fetchedAt: 'x' }, { a: 1, fetchedAt: 'y' }), true);
  assert.equal(sameContent({ a: 1, fetchedAt: 'x' }, { a: 2, fetchedAt: 'x' }), false);
  assert.equal(sameContent(null, { a: 1 }), false);
});

test('buildCategory: 비교용 top 은 순위순 상위 N개, 표면별 언급 수와 GenRank 링크', () => {
  const { category } = buildCategory({ ...CFG, group: 'food', quick: false }, MATRIX, { topN: 2 });
  assert.equal(category.group, 'food');
  assert.equal(category.quick, false);
  assert.equal(category.top.length, Math.min(2, MATRIX.rows.filter((r) => r.rank != null).length));
  const ranks = category.top.map((t) => t.rank);
  assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b));
  for (const t of category.top) {
    assert.match(t.url, /^https:\/\/www\.genrank\.com\/ko-kr\/e\//);
    assert.ok(Object.keys(t.mentions).every((k) => ['chatgpt', 'claude', 'gemini', 'google-aio', 'naver-briefing', 'naver-aitab'].includes(k)));
  }
  // quick 기본값은 true (기존 config 호환)
  assert.equal(buildCategory(CFG, MATRIX).category.quick, true);
});

test('buildGraph: 함께 나온 이름은 횟수 많은 순 3개, 출처는 사이트별·종류별 합', async () => {
  const { buildGraph } = await import('../lib/genrank-transform.mjs');
  const n = (id, name) => ({ id, slug: name, name, rank: 1, answers: 10 });
  const graph = {
    window: { from_week: '2026-11-29', to_week: '2026-12-20' },
    nodes: [n('a', '스타벅스'), n('b', '투썸'), n('c', '메가'), n('d', '빽다방'), n('e', '이디야')],
    edges: [
      { a: 'a', b: 'b', answers: 30 }, { a: 'c', b: 'a', answers: 22 }, { a: 'a', b: 'd', answers: 19 },
      { a: 'a', b: 'e', answers: 5 }, { a: 'b', b: 'c', answers: 9 }, { a: 'a', b: 'zz', answers: 99 },
    ],
    sources: {
      domains: [
        { domain: 'blog.naver.com', type: 'portal', answers: 224 }, { domain: 'youtube.com', type: 'social', answers: 73 },
        { domain: 'instagram.com', type: 'social', answers: 63 }, { domain: 'empty.com', type: 'other', answers: 0 },
      ],
      entities: [], links: [],
    },
  };
  const g = buildGraph(graph, ['a', 'b', 'x']);
  assert.deepEqual(g.together.a.map((t) => [t.name, t.answers]), [['투썸', 30], ['메가', 22], ['빽다방', 19]], '노드에 없는 상대(zz)는 제외');
  assert.equal(g.together.a[0].url, entityUrl('투썸'));
  assert.deepEqual(g.together.b.map((t) => t.name), ['스타벅스', '메가']);
  assert.equal(g.together.x, undefined, '함께 나온 기록이 없으면 키 없음');
  assert.deepEqual(g.sources.domains.map((d) => d.domain), ['blog.naver.com', 'youtube.com', 'instagram.com']);
  assert.deepEqual(g.sources.byType, { portal: 224, social: 136 });
  assert.deepEqual(g.window, { from: '2026-11-29', to: '2026-12-20' });
  assert.equal(buildGraph(null, ['a']), null);
});

test('buildGenrankData: graph 가 있으면 카테고리에 붙고, 없어도 가공은 성공', () => {
  const base = { config: { categories: [CFG] }, runs: { runs: [{ week_start: '2026-12-20', status: 'completed' }] }, models: MODELS, matrices: { 'places-cafes': MATRIX }, fetchedAt: 'x' };
  const without = buildGenrankData(base).data.categories[0];
  assert.equal(without.graph, undefined);
  const graphs = { 'places-cafes': { nodes: [{ id: 'a', slug: 's', name: '스타벅스' }, { id: 'b', slug: 'm', name: '메가커피' }], edges: [{ a: 'a', b: 'b', answers: 4 }], sources: { domains: [] } } };
  const withG = buildGenrankData({ ...base, graphs }).data.categories[0];
  assert.deepEqual(withG.graph.together.a.map((t) => t.name), ['메가커피']);
});
