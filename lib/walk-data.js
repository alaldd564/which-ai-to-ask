// 화면에 넘길 걷기 데이터: 저장해 둔 카페 위치 × 이번 주 GenRank.com 동네 질문
import data from '@/data/genrank.json';
import places from '@/data/cafe-places.json';
import { SPOTS } from './near.js';
import { regionWord } from './tour.js';
import { walkCafes, walkable } from './walk.js';
import { meetSpots } from './meet.js';

export const cafes = walkCafes(data.regional, places.spots, data.surfaces.map((s) => s.key)).map((c) => {
  const r = data.regional[c.spot];
  return { ...c, region: regionWord(r.text), question: r.text, qurl: r.url };
});
/** 30분 안에 걸어갈 카페가 있는 역, 많은 순 */
export const starts = SPOTS.map((s) => ({ key: s.key, name: s.name, lat: s.lat, lon: s.lon, n: walkable(cafes, s, 30).length })).filter((s) => s.n > 0).sort((a, b) => b.n - a.n);
export const walkSpots = starts.map((s) => {
  const r = data.regional[s.key];
  return { ...s, question: r.text, url: r.url };
});
/** 친구와 만날 수 있는 동네 */
export const meetPlaces = meetSpots(SPOTS.filter((s) => data.regional[s.key]).map((s) => ({ key: s.key, name: s.name, lat: s.lat, lon: s.lon, region: regionWord(data.regional[s.key].text), question: data.regional[s.key].text, url: data.regional[s.key].url })), cafes);
