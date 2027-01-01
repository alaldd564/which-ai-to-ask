import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTour, tourResult, parseRatings, encodeRatings, regionWord, kakaoSearchLink, TOUR_LABELS } from '../lib/tour.js';

const surfaces = ['chatgpt', 'claude', 'gemini'];
const regional = {
  slug: 'places-cafes--seoul-jongno', text: '종로 카페 추천해 줘', url: 'https://www.genrank.com/ko-kr/q/places-cafes--seoul-jongno', week: '2026-12-20',
  trials: { chatgpt: 4, claude: 4, gemini: 4 },
  shops: [
    { id: 'a', name: '모두다방', url: 'u', m: { chatgpt: 4, claude: 3, gemini: 2 } },
    { id: 'b', name: '혼자다방', url: 'u', m: { claude: 2 } },
    { id: 'c', name: '쌍둥이다방', url: 'u', m: { chatgpt: 1, gemini: 1 } },
    { id: 'd', name: '구글다방', url: 'u', m: { gemini: 3 } },
  ],
};

test('buildTour: AI마다 겹치지 않는 대표 가게, 혼자 부른 곳 먼저, 같은 시드면 같은 순서', () => {
  const t = buildTour(regional, surfaces, { seed: 'w1' });
  const pick = Object.fromEntries(t.stops.map((s) => [s.surface, s.shop.name]));
  assert.equal(pick.claude, '혼자다방');
  assert.equal(pick.gemini, '구글다방');
  assert.equal(pick.chatgpt, '모두다방'); // ChatGPT만 부른 곳이 없으면 가장 많이 부른 곳
  assert.equal(new Set(t.stops.map((s) => s.shop.id)).size, 3);
  assert.deepEqual(t.stops.map((s) => s.label), TOUR_LABELS.slice(0, 3));
  assert.equal(t.region, '종로');
  assert.deepEqual(buildTour(regional, surfaces, { seed: 'w1' }).stops.map((s) => s.surface), t.stops.map((s) => s.surface));
  assert.equal(buildTour({ shops: [] }, surfaces), null);
  assert.equal(buildTour({ ...regional, shops: [regional.shops[1]] }, surfaces), null); // 한 곳뿐이면 투어 없음
});

test('tourResult: 두 곳 이상 다녀와야, 여러 AI가 부른 가게는 그 AI들 모두에 반영', () => {
  const t = buildTour(regional, surfaces, { seed: 'w1' });
  const at = (k) => t.stops.findIndex((s) => s.surface === k);
  const r = [0, 0, 0];
  r[at('claude')] = 3;
  assert.deepEqual(tourResult(t, r), { status: 'need-more', visited: 1, need: 1 });
  r[at('chatgpt')] = 1; // 모두다방은 세 AI가 다 부름
  const res = tourResult(t, r);
  assert.equal(res.status, 'ok');
  assert.deepEqual(res.best, ['claude']);
  const cl = res.order.find((x) => x.surface === 'claude');
  assert.equal(cl.avg, 2); // 혼자다방 3 + 모두다방 1
  assert.equal(res.order.find((x) => x.surface === 'gemini').avg, 1);
});

test('parseRatings / encodeRatings / 링크', () => {
  assert.deepEqual(parseRatings('302', 3), [3, 0, 2]);
  assert.equal(parseRatings('39', 2), null);
  assert.equal(parseRatings('30', 3), null);
  assert.equal(parseRatings(null, 3), null);
  assert.equal(encodeRatings([3, 0, 2]), '302');
  assert.equal(regionWord('신촌 카페 추천해 줘'), '신촌');
  assert.equal(kakaoSearchLink('신촌', '파이홀'), 'https://map.kakao.com/link/search/%EC%8B%A0%EC%B4%8C%20%ED%8C%8C%EC%9D%B4%ED%99%80');
});

test('regionalFacts: 모두 부른 곳, 같은 회사 AI 겹침, 혼자 부른 비율, 1순위가 전부 다른 동네', async () => {
  const { regionalFacts } = await import('../lib/tour.js');
  const S = ['chatgpt', 'claude', 'gemini', 'google-aio', 'naver-briefing', 'naver-aitab'];
  const r = {
    slug: 'q', text: '강남 카페 추천해 줘', url: 'u',
    shops: [
      { id: 'all', name: '다같이', url: 'ua', m: { chatgpt: 1, claude: 1, gemini: 1, 'google-aio': 1, 'naver-briefing': 1, 'naver-aitab': 1 } },
      { id: 'n1', name: '브리핑만', url: 'u', m: { 'naver-briefing': 4 } },
      { id: 'n2', name: '탭만', url: 'u', m: { 'naver-aitab': 4 } },
    ],
  };
  const f = regionalFacts({ gangnam: r }, S);
  assert.equal(f.total, 3);
  assert.deepEqual(f.all.map((x) => x.name), ['다같이']);
  const naver = f.pairs.find((p) => p.a === 'naver-briefing');
  assert.deepEqual([naver.both, naver.either], [1, 3]);
  assert.equal(f.soloShare.find((x) => x.surface === 'naver-aitab').share, 0.5);
  assert.equal(f.allTopsDiffer.length, 0); // 나머지 AI 1순위가 모두 '다같이'
  assert.equal(regionalFacts({}, S).total, 0);
});

test('regionalFacts.always: 물을 때마다 부르는데 다른 AI는 한 번도 안 부른 곳', async () => {
  const { regionalFacts } = await import('../lib/tour.js');
  const f = regionalFacts({ gangnam: { ...regional, shops: [...regional.shops, { id: 'e', name: '늘다방', url: 'u', m: { claude: 4 } }] } }, surfaces);
  assert.deepEqual(f.always.map((x) => [x.name, x.surface, x.times]), [['늘다방', 'claude', 4]]);
});

test('compareTours: 둘 다 다녀온 곳만 견주고, 한쪽이 한 곳뿐이면 맞는 AI는 비움', async () => {
  const { compareTours, weekToken } = await import('../lib/tour.js');
  const t = buildTour(regional, surfaces, { seed: 'w1' });
  const c = compareTours(t, [3, 1, 2], [3, 2, 0]);
  assert.deepEqual([c.both, c.same], [2, 1]);
  const both = compareTours(t, [3, 1, 2], [3, 3, 1]);
  assert.ok(both.common.length > 0 && both.common.every((k) => both.mineBest.includes(k) && both.friendBest.includes(k)));
  const one = compareTours(t, [3, 1, 2], [3, 0, 0]);
  assert.deepEqual([one.both, one.friendBest, one.common], [1, [], []]);
  assert.equal(weekToken('2026-12-20'), '20261220');
});

test('drawStop: 안 간 곳만, 방금 뽑은 곳은 피하고, 다 갔으면 -1', async () => {
  const { drawStop, nextDrawDate } = await import('../lib/tour.js');
  assert.equal(drawStop([3, 0, 0], 1, () => 0), 2);
  assert.equal(drawStop([3, 0, 2], 1, () => 0), 1);
  assert.equal(drawStop([3, 1, 2]), -1);
  assert.equal(nextDrawDate('2026-12-20'), '12월 28일');
  assert.equal(nextDrawDate('2026-12-27'), '1월 4일');
  assert.equal(nextDrawDate('x'), '');
});

test('투어 기록: 동네와 주를 넘어 쌓이고, 지우기·깨진 값·모르는 AI를 견딤', async () => {
  const { writeTourLog, readTourLog, tallyTourLog } = await import('../lib/tour.js');
  const m = new Map();
  const store = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  const t = buildTour(regional, surfaces, { seed: 'w1' });
  const at = (k, v) => t.stops.map((s) => (s.surface === k ? v : 0));
  writeTourLog('w1:a', t, at('claude', 3), store);
  writeTourLog('w2:a', t, at('claude', 1), store);
  writeTourLog('w2:b', { ...t, region: '강남' }, at('gemini', 3), store);
  const r = tallyTourLog(readTourLog(store));
  assert.deepEqual([r.regions, r.cafes, r.order[0].surface], [2, 3, 'gemini']);
  assert.equal(r.order.find((x) => x.surface === 'claude').avg, 2);
  writeTourLog('w2:b', null, null, store);
  assert.equal(tallyTourLog(readTourLog(store)).cafes, 2);
  m.set('tour-log', '{broken');
  assert.deepEqual(readTourLog(store), {});
  assert.equal(tallyTourLog({ x: { region: 'a', cafes: [{ ais: ['nope'], r: 3 }] }, y: null }).cafes, 0);
});

test('samePick: 서로 다른 AI에게 물어 하나씩 골랐을 때 같은 카페일 확률', async () => {
  const { samePick, pct1 } = await import('../lib/tour.js');
  const S = ['claude', 'gemini', 'chatgpt'];
  const r = (shops) => ({ text: '종로 카페 추천해 줘', url: 'u', shops });
  // 두 곳을 똑같이 부르면 1/2, 겹치지 않으면 0. 아무것도 부르지 않은 AI는 짝에서 뺀다
  const same = samePick({ a: r([{ m: { claude: 2, gemini: 1 } }, { m: { claude: 2, gemini: 1 } }]), b: r([{ m: { claude: 4 } }, { m: { gemini: 4 } }]) }, S);
  assert.deepEqual(same.rows.map((x) => [x.spot, x.p]), [['b', 0], ['a', 0.5]]);
  assert.equal(same.mean, 0.25);
  assert.deepEqual(samePick({}, S), { mean: null, rows: [] });
  assert.equal(samePick({ a: r([]) }, S).rows.length, 0);
  assert.equal(pct1(0.0157), '1.6%');
});

test('내 카페 기록: 세 곳이 안 되거나 평균이 같으면 잘 맞는 AI를 말하지 않는다', async () => {
  const { tallyTourLog } = await import('../lib/tour.js');
  const log = (...xs) => ({ a: { region: '종로', cafes: xs.map(([ai, r]) => ({ ais: [ai], r })) } });
  assert.equal(tallyTourLog(log(['claude', 3])).best, null);
  assert.equal(tallyTourLog(log(['claude', 3], ['gemini', 1])).best, null);
  assert.equal(tallyTourLog(log(['claude', 3], ['claude', 3], ['gemini', 3])).best, null);
  assert.equal(tallyTourLog(log(['claude', 1], ['claude', 1], ['gemini', 1])).best, null);
  assert.equal(tallyTourLog(log(['claude', 3], ['claude', 3], ['gemini', 1])).best, 'claude');
});
