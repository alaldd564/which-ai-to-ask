'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import NearResult from '@/components/NearResult';
import { buildNear, overpassQuery, parseOverpass, nearestRegional, OVERPASS_ENDPOINTS, SPOTS, NEAR_RADIUS } from '@/lib/near';

const TIMEOUT = 20000;
const SLOW = 6000;

/** 지도 서버에서 반경 안 카페·은행을 받아 온다. 서버를 돌아가며 시도, 각각 20초 제한 */
async function fetchPlaces(lat, lon, radius, onTry) {
  let last = '';
  for (const ep of OVERPASS_ENDPOINTS) {
    onTry(new URL(ep).host);
    try {
      const res = await fetch(ep, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ data: overpassQuery(lat, lon, radius) }),
        signal: AbortSignal.timeout(TIMEOUT),
      });
      const text = await res.text();
      if (!res.ok) throw new Error(res.status === 429 ? '요청이 많아 잠시 막혔어요 (429)' : res.status >= 500 ? `지도 서버가 붐벼요 (${res.status})` : `HTTP ${res.status}`);
      if (!text.trimStart().startsWith('{')) throw new Error('지도 서버가 오류를 돌려줬어요');
      return parseOverpass(JSON.parse(text));
    } catch (e) {
      last = e.name === 'TimeoutError' ? `${TIMEOUT / 1000}초 안에 답이 없었어요` : e.message;
    }
  }
  throw new Error(last);
}

/** 내 주변: 위치 권한 → 지도 데이터 → GenRank.com 데이터와 겹치기 */
export default function NearClient({ index, regionals = {}, initial, initialLabel, week, initialNote }) {
  const [state, setState] = useState({ phase: 'idle' });
  const [slow, setSlow] = useState(false);
  const outRef = useRef(null);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function load(lat, lon, radius = NEAR_RADIUS) {
    setSlow(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSlow(true), SLOW);
    setState({ phase: 'loading', host: '' , lat, lon, radius });
    try {
      const places = await fetchPlaces(lat, lon, radius, (host) => setState((s) => ({ ...s, host })));
      const near = buildNear(index, places, { lat, lon }, { regional: nearestRegional(regionals, { lat, lon }) });
      const total = near.kinds.reduce((a, k) => a + k.total, 0);
      setState(total ? { phase: 'ok', near, at: new Date(), lat, lon } : { phase: 'empty', lat, lon, radius });
    } catch (e) {
      setState({ phase: 'error', message: e.message, lat, lon, radius });
    } finally {
      clearTimeout(timer.current);
      setSlow(false);
      requestAnimationFrame(() => outRef.current?.focus());
    }
  }

  function locate() {
    if (!('geolocation' in navigator)) { setState({ phase: 'geo-error', message: '이 브라우저는 위치를 알려 주지 않아요.' }); return; }
    setState({ phase: 'locating' });
    navigator.geolocation.getCurrentPosition(
      (p) => load(+p.coords.latitude.toFixed(4), +p.coords.longitude.toFixed(4)),
      (e) => setState({ phase: 'geo-error', message: e.code === 1 ? '위치 권한이 꺼져 있어요. 브라우저 주소창의 자물쇠에서 위치를 허용하거나, 아래 동네 중에서 골라 주세요.' : '위치를 알아내지 못했어요. 잠시 뒤 다시 시도하거나 아래 동네 중에서 골라 주세요.' }),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  const busy = state.phase === 'locating' || state.phase === 'loading';
  return (
    <>
      <div className="near-start">
        <button type="button" className="btn" onClick={locate} disabled={busy}>{busy ? '찾는 중…' : '지금 있는 곳으로 보기'}</button>
        <p className="small muted">위치는 반경 {NEAR_RADIUS}m 지도 데이터를 OpenStreetMap에 물을 때만 쓰고(소수 넷째 자리, 약 10m 단위로 줄여서), 이 서비스는 저장하지 않아요.</p>
        <p className="small near-spots">
          미리 본 동네: {SPOTS.map((s, i) => <span key={s.key}>{i ? ' · ' : ''}<Link href={`/near/${s.key}/`}>{s.name}</Link></span>)}
        </p>
      </div>

      <div ref={outRef} tabIndex={-1} className="ck-out" aria-live="polite">
        {state.phase === 'locating' && <p className="notice-inline" role="status">휴대폰에 위치를 묻는 중이에요. 허용을 누르면 바로 불러와요.</p>}
        {state.phase === 'geo-error' && <p className="notice-inline" role="alert">{state.message}</p>}
        {state.phase === 'loading' && (
          <p className="notice-inline" role="status">
            OpenStreetMap{state.host ? `(${state.host})` : ''}에서 반경 {state.radius}m 카페·은행을 불러오는 중이에요.
            {slow && <><br /><strong>지도 서버가 붐벼서 평소보다 오래 걸려요.</strong> 서버마다 {TIMEOUT / 1000}초까지 기다린 뒤 다른 서버로 바꿔 시도해요.</>}
          </p>
        )}
        {state.phase === 'error' && (
          <div className="notice-inline near-error" role="alert">
            <p style={{ margin: 0 }}><strong>지도 데이터를 불러오지 못했어요.</strong> {state.message}. 공개 지도 서버(OpenStreetMap Overpass) {OVERPASS_ENDPOINTS.length}곳을 모두 시도했어요.</p>
            <p style={{ margin: '.5rem 0 0' }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => load(state.lat, state.lon, state.radius)}>다시 시도</button>{' '}
              <span className="small">또는 미리 받아 둔 동네(위 목록)를 보세요.</span>
            </p>
          </div>
        )}
        {state.phase === 'empty' && (
          <div className="notice-inline" role="status">
            <p style={{ margin: 0 }}>반경 {state.radius}m 안에 지도에 등록된 카페·은행이 없어요.</p>
            {state.radius < 1500 && <p style={{ margin: '.5rem 0 0' }}><button type="button" className="btn btn-ghost btn-sm" onClick={() => load(state.lat, state.lon, state.radius * 2)}>반경 {state.radius * 2}m로 넓혀 보기</button></p>}
          </div>
        )}
        {state.phase === 'ok' && (
          <NearResult near={state.near} spotLabel="지금 있는 곳" week={week}
            mapNote={`${state.at.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}에 불러옴`} />
        )}
      </div>

      {state.phase !== 'ok' && initial && (
        <section className="near-example" aria-labelledby="near-ex-title">
          <h2 id="near-ex-title" className="display section-title">예시: {initialLabel}</h2>
          <NearResult near={initial} spotLabel={initialLabel} week={week} mapNote={initialNote} />
        </section>
      )}
    </>
  );
}
