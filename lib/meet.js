// 둘 다 모르는 카페에서 만나기: 카페 하나와 약속 시각을 짧은 코드로 만들어 친구에게 보낸다.
// 서버가 없다. 두 휴대폰이 같은 코드에서 같은 카페를 찾아 각자 자기 자리에서 화살표를 그린다.
import { distance } from './near.js';
import { pickWalk, unopenedFirst, walkable } from './walk.js';

export const MEET_MINUTES = 20;                 // 역에서 이만큼 걸어 닿는 카페만
export const MEET_IN = [30, 60, 120];           // 지금부터 몇 분 뒤
export const MEET_KEEP_MS = 3 * 3600 * 1000;    // 약속 시각에서 3시간 지나면 끝난 약속
export const MEET_FAR_M = 3000;                 // 이보다 멀면 걷기 전에 역까지 먼저

/** 지금부터 min분 뒤를 5분 단위로 올린 시각(ms) */
export const meetAt = (now, min) => Math.ceil((now + min * 60000) / 300000) * 300000;
/** 오후 3:30 */
export function clock(ms) {
  const d = new Date(ms); const h = d.getHours();
  return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** 카페 이름이 드러나지 않는 코드: 카페 번호 앞 8자리 + 시각(분, 36진수) */
export const meetCode = (id, at) => `${id.slice(0, 8)}-${Math.round(at / 60000).toString(36)}`;
/** @returns { status: 'ok' | 'past' | 'gone' | 'broken', cafe?, at? } */
export function readMeet(code, cafes, now) {
  const m = /^([0-9a-f]{8})-([0-9a-z]{4,7})$/.exec(String(code ?? ''));
  if (!m) return { status: 'broken' };
  const at = parseInt(m[2], 36) * 60000;
  if (now - at > MEET_KEEP_MS) return { status: 'past', at };
  const cafe = cafes.find((c) => c.id.startsWith(m[1]));
  return cafe ? { status: 'ok', cafe, at } : { status: 'gone', at };
}

/** 숨길 카페 하나: 역에서 걸어 닿는 곳 가운데 안 가 본 곳부터 */
export const hideCafe = (cafes, spot, opened = [], lastId = null, rand = Math.random) => pickWalk(unopenedFirst(walkable(cafes, spot, MEET_MINUTES), opened), lastId, rand);

/** 만날 수 있는 동네: 숨길 카페가 두 곳은 있어야 어디인지 모른다. 많은 순 */
export const meetSpots = (spots, cafes) => spots.map((s) => ({ ...s, n: walkable(cafes, s, MEET_MINUTES).length })).filter((s) => s.n >= 2).sort((a, b) => b.n - a.n);

/** 화면에 미리 보여 줄 실제 결과: 동네마다 한 AI만 부른 카페 중 가장 자주 부른 곳, 자주 부른 순 */
export function sampleMeets(spots, cafes, limit = 3) {
  const seen = new Set();
  return spots.flatMap((s) => {
    const c = walkable(cafes, s, MEET_MINUTES).filter((x) => x.ais.length === 1 && !seen.has(x.id)).sort((a, b) => b.times - a.times || a.d - b.d)[0];
    if (c) seen.add(c.id);
    return c ? [{ ...c, station: { key: s.key, name: s.name, lat: s.lat, lon: s.lon } }] : [];
  }).sort((a, b) => b.times - a.times).slice(0, limit);
}

/** 미리 보기용 친구 출발점: 카페를 사이에 두고 다른 방향, 조금 더 가까운 곳 */
export function otherSide(cafe, from, turn = 130, scale = 0.7) {
  const k = Math.cos((cafe.lat * Math.PI) / 180); const t = (turn * Math.PI) / 180;
  const x = (from.lon - cafe.lon) * k; const y = from.lat - cafe.lat;
  return { lat: cafe.lat + (x * Math.sin(t) + y * Math.cos(t)) * scale, lon: cafe.lon + ((x * Math.cos(t) - y * Math.sin(t)) * scale) / k };
}
export const tooFar = (here, cafe) => distance(here, cafe) > MEET_FAR_M;
