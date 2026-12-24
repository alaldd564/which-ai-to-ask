// 둘 다 모르는 카페에서 만나기: 카페 하나와 약속 시각을 짧은 코드로 만들어 친구에게 보낸다.
// 서버가 없다. 두 휴대폰이 같은 코드에서 같은 카페를 찾아 각자 자기 자리에서 화살표를 그린다.
import { distance } from './near.js';
import { pickWalk, unopenedFirst, walkable, walkMinutes } from './walk.js';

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

/** 오늘이면 시각만, 아니면 "내일 오후 3:30", "12월 26일 오후 3:30" */
export function dayClock(ms, now) {
  const day = (t) => new Date(new Date(t).setHours(0, 0, 0, 0)).getTime();
  const gap = Math.round((day(ms) - day(now)) / 86400000);
  const d = new Date(ms);
  return `${gap === 0 ? '' : gap === 1 ? '내일 ' : `${d.getMonth() + 1}월 ${d.getDate()}일 `}${clock(ms)}`;
}
/** 약속을 잡을 수 있는 마지막 시각: 다음 월요일 낮 12시(새 측정으로 카페가 바뀌는 때). 갱신이 늦어지면 하루 뒤까지 */
export function meetUntil(week, now) {
  const t = Date.parse(`${week}T03:00:00Z`) + 8 * 86400000;
  return t > now + 2 * 3600000 ? t : now + 86400000;
}
/** datetime-local 입력값 (이 휴대폰의 시간대) */
export function localInput(ms) {
  const d = new Date(ms); const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
/** 지금 걸으면 약속에 맞는지. early가 음수면 늦는 분 */
export function onTime(at, now, meters) {
  const early = Math.floor((at - now) / 60000) - walkMinutes(meters);
  if (early > 60) return { late: false, text: '약속까지 아직 넉넉해요.' };
  if (early >= 3) return { late: false, text: `지금 걸으면 약 ${early}분 일찍 도착해요.` };
  if (early > -3) return { late: false, text: '지금 걸으면 딱 맞게 도착해요.' };
  return { late: true, text: `지금 걸으면 약 ${-early}분 늦어요.` };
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

/** 도착하면 카페 이름을 두 휴대폰에 반쪽씩 나눠 준다: [약속을 만든 쪽, 친구 쪽]. 글자 가운데에서 자르므로 한쪽만으로는 다 읽을 수 없다 */
export function halves(name) {
  const ch = [...name.trim()]; const m = Math.ceil(ch.length / 2);
  return [ch.slice(0, m).join(''), ch.slice(m).join('')];
}
/** 숨긴 카페의 힌트. 몇 곳의 AI가 불렀는지만 알려 주고 어느 AI인지는 말하지 않는다 */
export const meetHint = (cafe, all = 6) => (cafe.ais.length === 1
  ? `AI ${all}곳 중 딱 한 곳만 부른 카페예요. 나머지 ${all - 1}곳은 최근 4주 동안 한 번도 부르지 않았어요.`
  : cafe.ais.length === all ? `AI ${all}곳이 모두 부른, 드문 카페예요.` : `AI ${all}곳 중 ${cafe.ais.length}곳이 부른 카페예요.`);
