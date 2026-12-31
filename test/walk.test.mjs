import test from 'node:test';
import assert from 'node:assert/strict';
import { readTourLog, writeTourLog } from '../lib/tour.js';
import { arrived, bearing, dirName, matchPlaces, nearestCafe, pickWalk, walkable, walkCafes, walkMinutes, reachMeters, openedWalks, unopenedFirst, visits, wallRows } from '../lib/walk.js';

const here = { lat: 37.5, lon: 127 };
const at = (dLat, dLon, id = 'x') => ({ id, lat: 37.5 + dLat, lon: 127 + dLon });

test('방향: 동서남북과 이름', () => {
  assert.equal(Math.round(bearing(here, at(0.01, 0))), 0);
  assert.equal(Math.round(bearing(here, at(0, 0.01))), 90);
  assert.equal(Math.round(bearing(here, at(-0.01, 0))), 180);
  assert.equal(Math.round(bearing(here, at(0, -0.01))), 270);
  assert.deepEqual([0, 44, 91, 350, -90].map(dirName), ['북', '북동', '동', '북', '서']);
});

test('도착: 40m, GPS 오차만큼 넓히되 80m까지', () => {
  assert.equal(arrived(39), true);
  assert.equal(arrived(41), false);
  assert.equal(arrived(70, 75), true);
  assert.equal(arrived(90, 500), false);
  assert.equal(arrived(60, 500), false); // 멀리 있는데 흐린 위치가 카페 근처로 튄 경우
});

test('시간 안에 걸어갈 카페만, 코앞은 빼고 가까운 순', () => {
  const cafes = [at(0.02, 0, 'far'), at(0.005, 0, 'mid'), at(0.0003, 0, 'here'), at(0.003, 0, 'near')];
  assert.deepEqual(walkable(cafes, here, 20).map((c) => c.id), ['near', 'mid']);
  assert.equal(walkable(cafes, here, 20).every((c) => walkMinutes(c.d) <= 20), true);
  assert.equal(nearestCafe(cafes, here).id, 'here');
  assert.equal(nearestCafe([], here), null);
  assert.ok(walkMinutes(reachMeters(30)) <= 31);
});

test('뽑기: 방금 본 곳은 피하고, 하나뿐이면 그곳, 없으면 null', () => {
  assert.equal(pickWalk([at(0, 0, 'a'), at(0, 0, 'b')], 'a', () => 0).id, 'b');
  assert.equal(pickWalk([at(0, 0, 'a')], 'a').id, 'a');
  assert.equal(pickWalk([]), null);
});

test('지도 맞추기: 이름이 같고 한 곳일 때만', () => {
  const shops = [{ id: '1', name: '온지심' }, { id: '2', name: '카페 레이어드' }, { id: '3', name: '카멜 커피' }, { id: '4', name: '아키비스트 송파점' }, { id: '5', name: '없는곳' }, { id: '6', name: '온지' }];
  const p = (n, la, lo) => ({ n, la, lo });
  const places = [p('온지심', 37.5, 127), p('레이어드', 37.51, 127), p('카멜커피', 37.5, 127), p('카멜커피', 37.52, 127), p('아키비스트', 37.5, 127.01), p('위치없음')];
  assert.deepEqual(matchPlaces(shops, places).map((x) => x.id), ['1', '2', '4']); // 카멜은 두 곳이라 뺌, '온지'는 부분 일치라 뺌
});

test('walkCafes: 이번 주에 안 나온 가게는 빠지고, 같은 자리는 하나', () => {
  const S = ['chatgpt', 'claude'];
  const shop = (id, m) => ({ id, name: id, url: 'u', m });
  const reg = { a: { trials: { claude: 4 }, shops: [shop('1', { claude: 3, chatgpt: 1 }), shop('9', { claude: 1 })] }, b: { shops: [shop('2', { claude: 1 })] } };
  const places = { a: [{ id: '1', la: 37.5, lo: 127 }, { id: 'gone', la: 37.5, lo: 127 }], b: [{ id: '2', la: 37.5001, lo: 127 }] };
  const c = walkCafes(reg, places, S);
  assert.deepEqual(c.map((x) => [x.id, x.ais, x.times, x.trials]), [['1', ['claude', 'chatgpt'], 3, 4]]);
  assert.deepEqual(walkCafes({}, undefined, S), []);
});

test('카페 벽: 점수를 매긴 걷기만 열리고, 많은 동네부터, 연 곳이 앞', () => {
  const opened = openedWalks({ 'walk:b': {}, '20261220:jongno': {}, 'walk:gone': {} });
  assert.deepEqual(opened, ['b', 'gone']);
  const cafes = [{ id: 'z', region: '성수', qurl: 'q1' }, { id: 'a', region: '종로', qurl: 'q2' }, { id: 'b', region: '종로', qurl: 'q2' }];
  assert.deepEqual(wallRows(cafes, opened).map((r) => [r.region, r.open, r.cafes.map((c) => c.id).join('')]), [['종로', 1, 'ba'], ['성수', 0, 'z']]);
  assert.deepEqual(openedWalks(null), []);
});

test('뽑기 후보: 안 연 곳부터, 다 열었으면 전부', () => {
  const l = [{ id: 'a' }, { id: 'b' }];
  assert.deepEqual(unopenedFirst(l, ['a']).map((c) => c.id), ['b']);
  assert.equal(unopenedFirst(l, ['a', 'b']).length, 2);
});

test('방문 기록: 이름과 날짜를 저장해 최근 순으로, 새 측정에서 빠진 카페도 남는다', () => {
  const m = {}; const store = { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } };
  const save = (id, at, meet) => writeTourLog(`walk:${id}`, { region: '종로', stops: [{ ais: ['claude'] }], visit: { name: `카페 ${id}`, url: `https://www.genrank.com/ko-kr/e/${id}`, spot: 'gwanghwamun', at, meet } }, [3], store);
  save('a', 1000, true); save('b', 2000, false);
  const v = visits(readTourLog(store), []);
  assert.deepEqual(v.map((x) => [x.id, x.name, x.meet, x.r, x.ai]), [['b', '카페 b', false, 3, 'claude'], ['a', '카페 a', true, 3, 'claude']]);
});

test('방문 기록: 이름 없는 옛 기록은 이번 주 카페에서 찾고, 모르는 곳과 투어 기록은 뺀다. 다른 사이트 주소는 달지 않는다', () => {
  const log = { 'walk:a': { region: '종로', cafes: [{ ais: ['claude'], r: 2 }] }, 'walk:gone': { region: '종로', cafes: [] }, '20261220:jongno': {}, 'walk:x': { region: '마포', visit: { name: 'x', url: 'javascript:alert(1)' } } };
  const v = visits(log, [{ id: 'a', name: '가', url: 'https://www.genrank.com/ko-kr/e/a', spot: 's' }]);
  assert.deepEqual(v.map((x) => [x.id, x.name, x.url]), [['a', '가', 'https://www.genrank.com/ko-kr/e/a'], ['x', 'x', null]]);
  assert.deepEqual(visits(null), []);
});
