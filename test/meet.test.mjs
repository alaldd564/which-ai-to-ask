import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clock, hideCafe, meetAt, meetCode, meetSpots, otherSide, readMeet, sampleMeets, tooFar, MEET_KEEP_MS } from '../lib/meet.js';
import { walkCafes } from '../lib/walk.js';
import { SPOTS, distance } from '../lib/near.js';

const json = (p) => JSON.parse(readFileSync(new URL(`../data/${p}`, import.meta.url)));
const data = json('genrank.json');
const cafes = walkCafes(data.regional, json('cafe-places.json').spots, data.surfaces.map((s) => s.key));
const now = new Date(2026, 11, 24, 14, 2).getTime();

test('약속 코드: 두 휴대폰이 같은 카페와 시각을 읽고, 코드에 이름이 없다', () => {
  const at = meetAt(now, 60);
  assert.equal(clock(at), '오후 3:05');
  for (const c of cafes) {
    const code = meetCode(c.id, at);
    const r = readMeet(code, cafes, now);
    assert.equal(r.status, 'ok'); assert.equal(r.cafe.id, c.id); assert.equal(r.at, at);
    assert.equal(code.includes(c.name), false);
  }
});

test('약속 코드: 깨짐, 지난 약속, 이번 주에 빠진 카페', () => {
  const code = meetCode(cafes[0].id, now);
  for (const bad of ['', null, 'abc', `${code}!`, '<script>']) assert.equal(readMeet(bad, cafes, now).status, 'broken');
  assert.equal(readMeet(code, cafes, now + MEET_KEEP_MS - 60000).status, 'ok');
  assert.equal(readMeet(code, cafes, now + MEET_KEEP_MS + 120000).status, 'past');
  assert.equal(readMeet(code, [], now).status, 'gone');
});

test('숨길 카페: 역에서 20분 안, 안 가 본 곳부터, 동네마다 두 곳 이상', () => {
  const spots = meetSpots(SPOTS, cafes);
  assert.ok(spots.length >= 5);
  for (const s of spots) {
    assert.ok(s.n >= 2);
    const a = hideCafe(cafes, s, [], null, () => 0);
    assert.ok(a.d <= 1100);
    assert.notEqual(hideCafe(cafes, s, [a.id], null, () => 0).id, a.id);
  }
  assert.equal(hideCafe([], SPOTS[0]), null);
});

test('실제 결과 예시: 한 AI만 부른 곳, 겹치지 않음', () => {
  const s = sampleMeets(meetSpots(SPOTS, cafes), cafes);
  assert.equal(s.length, 3);
  assert.equal(new Set(s.map((x) => x.id)).size, 3);
  assert.ok(s.every((x) => x.ais.length === 1 && x.times > 0 && x.station.name));
});

test('미리 보기 친구는 다른 방향에서, 먼 곳은 역까지 먼저', () => {
  const c = { lat: 37.57, lon: 126.98 }; const me = { lat: 37.575, lon: 126.98 };
  const f = otherSide(c, me);
  assert.ok(Math.abs(distance(f, c) / distance(me, c) - 0.7) < 0.02);
  assert.ok(distance(f, me) > distance(me, c));
  assert.equal(tooFar(me, c), false);
  assert.equal(tooFar({ lat: 37.5, lon: 126.98 }, c), true);
});
