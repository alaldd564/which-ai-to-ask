'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { distance } from '@/lib/near';
import { formatWeek } from '@/lib/site';
import TourRecord from '@/components/TourRecord';
import { TOUR_SCALE, kakaoSearchLink, parseRatings, encodeRatings, drawStop } from '@/lib/tour';

/**
 * 홈 첫 화면: 동네를 누르면 AI 6곳이 한 곳씩 고른 카페가 이름표 없이 바로 나온다.
 * 점수를 매기던 동네가 이 기기에 남아 있으면 그 동네부터 열어 이어서 하게 한다.
 * "오늘 갈 한 곳 뽑기"는 아직 안 간 카페 하나를 골라 주고, 다녀와서 같은 자리에서 점수를 매긴다.
 * @param tours [{ key, name, region, lat, lon, question, url, stops:[{label, name}] }] 어느 AI가 골랐는지는 넘기지 않는다
 */
export default function HomeTour({ tours, week, initial }) {
  const [key, setKey] = useState(initial);
  const [scores, setScores] = useState({}); // 동네별 점수. 투어 화면과 같은 저장소를 쓴다
  const [drawn, setDrawn] = useState(-1);
  const [msg, setMsg] = useState('');
  const row = useRef(null);

  // 고른 동네 버튼이 가로 줄 밖에 있으면 보이는 자리로 (세로 화면은 움직이지 않음)
  useEffect(() => {
    const el = row.current;
    const on = el?.querySelector('[aria-pressed="true"]');
    if (on) el.scrollLeft = on.offsetLeft - el.offsetLeft - (el.clientWidth - on.offsetWidth) / 2;
  }, [key]);

  useEffect(() => {
    const seen = {};
    try {
      for (const t of tours) {
        const r = parseRatings(localStorage.getItem(`tour:${t.key}:${week}`), t.stops.length);
        if (r?.some((x) => x > 0)) seen[t.key] = r;
      }
    } catch { /* 저장소를 못 쓰면 처음 상태로 */ }
    setScores(seen);
    const last = Object.keys(seen)[0];
    if (last) setKey(last);
  }, [tours, week]);

  function nearest() {
    if (!('geolocation' in navigator)) { setMsg('이 브라우저는 위치를 알려 주지 않아요. 동네를 골라 주세요.'); return; }
    setMsg('위치를 확인하고 있어요.');
    navigator.geolocation.getCurrentPosition((p) => {
      const here = { lat: p.coords.latitude, lon: p.coords.longitude };
      const best = tours.map((x) => ({ x, d: distance(here, x) })).sort((a, b) => a.d - b.d)[0];
      if (best.d > 15000) { setMsg(`15km 안에 투어 동네가 없어요. 가장 가까운 곳은 ${best.x.region}이에요.`); return; }
      setKey(best.x.key); setDrawn(-1);
      setMsg(`${best.x.region} 투어를 골랐어요.`);
    }, (e) => setMsg(e.code === 1 ? '위치 권한이 꺼져 있어요. 동네를 골라 주세요.' : '위치를 확인하지 못했어요. 동네를 골라 주세요.'), { timeout: 10000, maximumAge: 600000 });
  }

  const t = tours.find((x) => x.key === key) ?? tours[0];
  const ratings = scores[t.key] ?? Array(t.stops.length).fill(0);
  const n = ratings.filter((x) => x > 0).length;
  const pick = t.stops[drawn];

  function rate(v) {
    const next = ratings.map((x, i) => (i === drawn ? (x === v ? 0 : v) : x));
    setScores((s) => ({ ...s, [t.key]: next }));
    try { localStorage.setItem(`tour:${t.key}:${week}`, encodeRatings(next)); } catch { /* 저장소를 못 쓰면 이번 화면에서만 */ }
  }
  return (
    <section className="ht" aria-labelledby="ht-q">
      <h2 id="ht-q" className="ht-q">어느 동네에서 카페를 찾아요?</h2>
      <div ref={row} className="ht-spots" role="group" aria-label="동네">
        <button type="button" className="ht-spot ht-near" onClick={nearest}>내 위치로</button>
        {tours.map((x) => (
          <button key={x.key} type="button" className="ht-spot" aria-pressed={x.key === t.key} onClick={() => { setKey(x.key); setMsg(''); setDrawn(-1); }}>{x.region}</button>
        ))}
      </div>
      <p className="ht-msg small muted" aria-live="polite">{msg}</p>
      <p className="ht-src small"><a href={t.url} target="_blank" rel="noopener">GenRank.com 질문 &ldquo;{t.question}&rdquo;</a> · {formatWeek(week)} 측정</p>
      {!pick && n < t.stops.length && <button type="button" className="btn ht-go ht-draw" onClick={() => setDrawn(drawStop(ratings))}>오늘 갈 한 곳 뽑기</button>}
      {pick && (
        <div className="ht-pick" role="status">
          <p className="small">오늘은 여기예요</p>
          <p className="display ht-pick-name">{pick.name}</p>
          <p className="ht-pick-go"><a className="btn btn-sm" href={kakaoSearchLink(t.region, pick.name)} target="_blank" rel="noopener">카카오맵으로 가기</a>
            {drawStop(ratings, drawn) !== drawn && drawStop(ratings, drawn) >= 0 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDrawn(drawStop(ratings, drawn))}>다시 뽑기</button>}</p>
          <p className="small">다녀왔다면 어땠어요?</p>
          <div className="tour-rate" role="group" aria-label={`${pick.name} 점수`}>
            {TOUR_SCALE.map((s) => <button key={s.v} type="button" className="tour-rate-btn" aria-pressed={ratings[drawn] === s.v} onClick={() => rate(s.v)}>{s.label}</button>)}
          </div>
          {ratings[drawn] > 0 && <p className="small ht-pick-next">{n < 2 ? '점수를 남겼어요. 한 곳만 더 다녀오면 어느 AI였는지 열 수 있어요.' : <>점수를 남겼어요. <Link href={`/tour/${t.key}/`}>어느 AI였는지 열어 보기</Link></>}</p>}
        </div>
      )}
      <ol className="ht-stops" aria-label={`${t.region}에서 AI 6곳이 한 곳씩 고른 카페`}>
        {t.stops.map((s) => (
          <li key={s.label} data-on={String(s === pick)}>
            <a href={kakaoSearchLink(t.region, s.name)} target="_blank" rel="noopener" aria-label={`${s.name}, 카카오맵에서 찾기`}>
              <span className="ht-label" aria-hidden="true">{s.label}</span>
              <span className="ht-name">{s.name}</span>
              <span className="tape" role="img" aria-label="고른 AI는 가려 뒀어요" />
            </a>
          </li>
        ))}
      </ol>
      <Link href={`/tour/${t.key}/`} className="btn btn-ghost ht-go">{n > 0 ? `${t.region} 투어 이어서 하기 (${n}곳 다녀옴)` : `이미 가 본 곳에 점수 매기기`}</Link>
      <TourRecord />
    </section>
  );
}
