'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Dial from '@/components/Dial';
import TourRecord from '@/components/TourRecord';
import { TYPES, SITE, formatWeek, josa } from '@/lib/site';
import { distance } from '@/lib/near';
import { TOUR_SCALE, readTourLog, writeTourLog } from '@/lib/tour';
import { halves, onTime, tooFar } from '@/lib/meet';
import { WALK_MINUTES, arrived, bearing, blurred, dirName, nearestCafe, openedWalks, pickWalk, unopenedFirst, visitDay, walkable, walkMinutes } from '@/lib/walk';

const SAVE = 'walk-now';
const KEEP_MS = 3 * 3600 * 1000;
const round = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${Math.max(10, Math.round(m / 10) * 10)}m`);
const store = {
  get() { try { return JSON.parse(localStorage.getItem(SAVE) ?? 'null'); } catch { return null; } },
  set(v) { try { if (v) localStorage.setItem(SAVE, JSON.stringify(v)); else localStorage.removeItem(SAVE); } catch { /* 저장소를 못 쓰면 이번 화면에서만 */ } },
};

/**
 * 어딘지 모르는 카페로 걷기. 카페 이름을 가린 채 방향과 남은 거리만 보여 준다.
 * 도착(40m 안)하면 이름이, 점수를 매기면 어느 AI가 불렀는지 열린다. 위치는 이 휴대폰 안에서만 계산한다.
 * @param cafes walkCafes() 결과 + region, question, qurl
 * @param starts 미리 보기 출발역 [{ key, name, lat, lon }]
 * @param fixed 친구와 만나기: 이미 숨겨 둔 카페(+ station, at, side: 0 만든 쪽 / 1 친구, pool: 그 역에서 걸어 닿는 카페). 새로 뽑지 않고 여기로만 간다
 * @param idle 친구와 만나기의 출발 전 화면 ({ start, busy, slow, msg }) => JSX
 */
export default function WalkClient({ cafes, starts, week, fixed = null, idle = null, onAgain, onTell, onLate }) {
  const [minutes, setMinutes] = useState(20);
  const [phase, setPhase] = useState('idle'); // idle | locating | walking | arrived
  const [target, setTarget] = useState(null);
  const [from, setFrom] = useState(null);
  const [here, setHere] = useState(null);
  const [heading, setHeading] = useState(null);
  const [demo, setDemo] = useState(null);
  const [rating, setRating] = useState(0);
  const [msg, setMsg] = useState('');
  const [logged, setLogged] = useState(0);
  const [slow, setSlow] = useState(false);
  const [whole, setWhole] = useState(false); // 친구와 만나기: 반쪽 이름을 맞춰 전체를 열었는지
  const watch = useRef(null);
  const timer = useRef(null);
  const box = useRef(null);

  const stop = () => {
    if (watch.current !== null) { navigator.geolocation.clearWatch(watch.current); watch.current = null; }
    clearInterval(timer.current);
  };

  // 걷는 동안 화면이 꺼지거나 새로 열려도 가던 카페를 이어 간다
  useEffect(() => {
    const s = store.get();
    if (Boolean(s?.meet) !== Boolean(fixed) || (fixed && s && s.id !== fixed.id)) return stop; // 다른 화면에서 걷던 기록은 건드리지 않는다
    const t = s && Date.now() - s.at < KEEP_MS ? cafes.find((c) => c.id === s.id) : null;
    if (t) { setMinutes(s.minutes); setTarget(t); setFrom(s.from); setHere(s.from); setPhase('walking'); follow(t); }
    else store.set(null);
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 위치 확인이 4초를 넘기면 늦어진다고 알린다
  useEffect(() => {
    setSlow(false);
    if (phase !== 'locating') return undefined;
    const t = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(t);
  }, [phase]);

  // 나침반: 안드로이드는 바로, 아이폰은 출발 버튼을 누를 때 권한을 묻는다
  useEffect(() => {
    if (phase !== 'walking' || demo) return undefined;
    const on = (e) => {
      const h = typeof e.webkitCompassHeading === 'number' ? e.webkitCompassHeading : e.absolute && e.alpha !== null ? 360 - e.alpha : null;
      if (h !== null) setHeading((p) => (p !== null && Math.abs(p - h) < 3 ? p : h));
    };
    const type = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
    window.addEventListener(type, on);
    return () => window.removeEventListener(type, on);
  }, [phase, demo]);

  // 화살표를 보며 걷는 동안 휴대폰 화면이 꺼지지 않게 한다. 다른 앱에 다녀오면 다시 켠다
  useEffect(() => {
    if (phase !== 'walking' || demo || !navigator.wakeLock) return undefined;
    let lock = null; let off = false;
    const keep = async () => {
      if (document.visibilityState !== 'visible') return;
      try { const l = await navigator.wakeLock.request('screen'); if (off) l.release(); else lock = l; } catch { /* 배터리 절약 중이면 휴대폰 설정을 따른다 */ }
    };
    keep();
    document.addEventListener('visibilitychange', keep);
    return () => { off = true; document.removeEventListener('visibilitychange', keep); lock?.release().catch(() => {}); };
  }, [phase, demo]);

  // 아이폰은 화면을 새로 열면 나침반을 다시 허락받아야 한다. 허락은 버튼을 눌러야만 물을 수 있다
  const [askCompass, setAskCompass] = useState(false);
  useEffect(() => { setAskCompass(typeof window.DeviceOrientationEvent?.requestPermission === 'function'); }, []);
  async function compassOn() {
    try { if (await window.DeviceOrientationEvent.requestPermission() === 'granted') return; } catch { /* 아래에서 알린다 */ }
    setAskCompass(false); setMsg('나침반을 켜지 못했어요. 화살표는 위쪽이 북쪽이에요.');
  }

  function arrive() { stop(); try { navigator.vibrate?.([80, 60, 160]); } catch { /* 진동이 없는 휴대폰 */ } store.set(null); setMsg(''); setPhase('arrived'); requestAnimationFrame(() => box.current?.focus()); }

  function follow(t) {
    watch.current = navigator.geolocation.watchPosition((p) => {
      const at = { lat: p.coords.latitude, lon: p.coords.longitude };
      if (blurred(p.coords.accuracy)) { setMsg(`위치가 ${round(p.coords.accuracy)}까지 어긋날 수 있어 화살표를 잠시 멈췄어요. 하늘이 보이는 곳에서 기다리거나, 휴대폰 설정에서 정확한 위치를 켜 주세요.`); return; }
      setHere(at); setMsg('');
      if (arrived(distance(at, t), p.coords.accuracy)) arrive();
    }, (e) => setMsg(e.code === 1 ? '위치 권한이 꺼져서 화살표가 멈췄어요. 주소창의 자물쇠에서 위치를 허용해 주세요.' : '위치 신호가 약해요. 잠시 뒤 다시 잡아요.'), { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
  }

  function begin(at, lastId) {
    if (fixed && tooFar(at, fixed)) {
      setPhase('idle');
      setMsg(`아직 ${round(distance(at, fixed))} 떨어져 있어요. 먼저 ${fixed.station}까지 와서 화살표를 켜 주세요.`);
      return null;
    }
    const t = fixed ?? pickWalk(unopenedFirst(walkable(cafes, at, minutes), openedWalks(readTourLog())), lastId);
    if (!t) {
      const n = nearestCafe(cafes, at);
      setPhase('idle');
      setMsg(`여기서 ${minutes}분 안에 걸어갈 카페를 찾지 못했어요. 가장 가까운 곳은 ${n.region}에 있고 직선으로 ${round(n.d)}예요. 시간을 늘리거나, 아래 역에서 미리 걸어 보세요.`);
      return null;
    }
    setTarget(t); setFrom(at); setHere(at); setRating(0); setWhole(false); setMsg(''); setPhase('walking');
    return t;
  }

  async function start() {
    stop(); setDemo(null); setHeading(null);
    if (!('geolocation' in navigator)) { setMsg(fixed ? `이 브라우저는 위치를 알려 주지 않아요. ${fixed.station}까지 온 뒤 다른 브라우저로 열어 주세요.` : '이 브라우저는 위치를 알려 주지 않아요. 아래 역에서 미리 걸어 볼 수 있어요.'); return; }
    try { await window.DeviceOrientationEvent?.requestPermission?.(); } catch { /* 거부하면 북쪽 기준 화살표 */ }
    const last = target?.id ?? null;
    setPhase('locating'); setMsg('');
    navigator.geolocation.getCurrentPosition((p) => {
      const at = { lat: p.coords.latitude, lon: p.coords.longitude };
      const t = begin(at, last);
      if (t) { store.set({ id: t.id, from: at, minutes, at: Date.now(), meet: Boolean(fixed) }); follow(t); }
    }, (e) => {
      setPhase('idle');
      setMsg(e.code === 1 ? `위치 권한이 꺼져 있어요. 주소창의 자물쇠에서 위치를 허용하${fixed ? '고 다시 눌러 주세요.' : '거나, 아래 역에서 미리 걸어 보세요.'}` : `위치를 확인하지 못했어요. 잠시 뒤 다시 누르${fixed ? '세요.' : '거나, 아래 역에서 미리 걸어 보세요.'}`);
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  }

  /** 실제로 걷지 않고 역에서 카페까지 8초 만에 가 보는 미리 보기 */
  function preview(s) {
    stop(); store.set(null); setDemo(s); setHeading(null);
    const at = { lat: s.lat, lon: s.lon };
    const t = begin(at, target?.id ?? null);
    if (!t) { setDemo(null); return; }
    let i = 0;
    timer.current = setInterval(() => {
      i += 1;
      const k = Math.min(1, i / 80);
      const p = { lat: at.lat + (t.lat - at.lat) * k, lon: at.lon + (t.lon - at.lon) * k };
      setHere(p);
      if (arrived(distance(p, t))) arrive();
    }, 100);
  }

  function rate(v) {
    setRating(v);
    if (demo) return;
    writeTourLog(`walk:${target.id}`, { region: target.region, stops: [{ ais: target.ais }], visit: { name: target.name, url: target.url, spot: target.spot, at: Date.now(), meet: Boolean(fixed) } }, [v]);
    setLogged((x) => x + 1);
    window.dispatchEvent(new Event('walk-rated'));
  }

  function quit() { stop(); store.set(null); setPhase('idle'); setTarget(null); setDemo(null); setMsg(''); }

  async function share() {
    const text = `어딘지 모른 채 화살표만 따라 걸었더니 ${josa(target.name, '이가')} 나왔어요`;
    try {
      if (navigator.share) { await navigator.share({ title: SITE.name, text, url: `${SITE.url}/walk/` }); return; }
      await navigator.clipboard.writeText(`${text} ${SITE.url}/walk/`);
      setMsg('복사했어요. 메신저에 붙여 넣어 보내세요.');
    } catch (e) { if (e?.name !== 'AbortError') setMsg('복사하지 못했어요. 주소창의 링크를 직접 복사해 주세요.'); }
  }

  const left = target && here ? distance(here, target) : 0;
  const total = target && from ? distance(from, target) : 1;
  const dir = target && here ? bearing(here, target) : 0;
  const reach = useMemo(() => starts.map((s) => ({ ...s, n: walkable(cafes, s, minutes).length })).filter((s) => s.n > 0), [starts, cafes, minutes]);

  if (phase === 'walking' && target) {
    const pace = fixed ? onTime(fixed.at, Date.now(), left) : null;
    return (
      <section className="wk wk-on" aria-labelledby="wk-left">
        {demo && <p className="wk-demo small">미리 보기예요. {demo.name}에서 걷는 척하고 있어요.</p>}
        <Dial deg={dir - (heading ?? 0)} done={1 - left / total} north={heading === null} />
        <p id="wk-left" className="display wk-left">{round(left)}</p>
        <p className="wk-dir">{dirName(dir)}쪽, 걸어서 약 {walkMinutes(left)}분</p>
        {pace && <p className="wk-pace">{pace.text}{pace.late && <> <button type="button" onClick={() => onLate(walkMinutes(left))}>늦는다고 알리기</button></>}</p>}
        <p className="wk-secret">도착할 카페 <span className="tape" role="img" aria-label="도착하면 열려요" /></p>
        {msg && <p className="small" role="alert">{msg}</p>}
        <p className="small wk-tip">직선 방향이에요. 길과 신호를 먼저 보고, 막히면 돌아가세요.{heading === null && !demo ? ' 화살표는 위쪽이 북쪽이에요.' : ''}</p>
        <div className="wk-acts">
          {askCompass && heading === null && !demo && <button type="button" className="btn btn-ghost btn-sm" onClick={compassOn}>나침반 켜기</button>}
          <a className="btn btn-ghost btn-sm" href={`https://map.kakao.com/link/to/${encodeURIComponent('가려진 카페')},${target.lat},${target.lon}`} target="_blank" rel="noopener">카카오맵 길찾기</a>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setWhole(true); arrive(); }}>그만 걷고 이름 보기</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={quit}>처음으로</button>
        </div>
      </section>
    );
  }

  // 친구와 만나기: 이름은 두 휴대폰에 반쪽씩. 나란히 대야 다 읽힌다
  if (phase === 'arrived' && target && fixed && !whole) {
    const mine = fixed.side === 0; const half = halves(target.name)[fixed.side];
    return (
      <section className="wk hf" aria-labelledby="hf-name" ref={box} tabIndex={-1}>
        <p className="small">도착! 카페 이름의 {mine ? '왼쪽' : '오른쪽'} 반이에요</p>
        <h2 id="hf-name" className={`display hf-name ${mine ? 'hf-left' : 'hf-right'}`}><span className="wk-open">{half}</span></h2>
        <p className="hf-how">나머지 반은 친구 휴대폰에 있어요. 두 휴대폰을 <strong>나란히 대면</strong> 이름이 완성돼요.</p>
        <button type="button" className="btn ht-go" onClick={() => { setWhole(true); requestAnimationFrame(() => box.current?.focus()); }}>맞춰 봤어요, 이름 열기</button>
        <button type="button" className="btn btn-ghost ht-go mt-second" onClick={onTell}>친구에게 먼저 왔다고 알리기</button>
        <p className="small" aria-live="polite">{msg}</p>
      </section>
    );
  }

  if (phase === 'arrived' && target) {
    const had = rating > 0 ? openedWalks(readTourLog()) : [];
    const fresh = (fixed?.pool ?? cafes.filter((c) => c.region === target.region)).filter((c) => !had.includes(c.id)).length;
    return (
      <section className="wk" aria-labelledby="wk-name" ref={box} tabIndex={-1}>
        <p className="small">{demo ? `미리 보기 끝. ${demo.name}에서 걸었다면` : '도착!'} {fixed ? '둘이 만나는 카페는' : '가려진 카페는'}</p>
        <h2 id="wk-name" className="display wk-name"><span className="wk-open">{target.name}</span></h2>
        <p className="small"><a href={target.url} target="_blank" rel="noopener">GenRank.com 가게 페이지</a></p>
        <p className="wk-ask">{demo ? '다녀왔다고 치고, 어땠어요?' : '어땠어요?'}</p>
        <div className="tour-rate" role="group" aria-label={`${target.name} 점수`}>
          {TOUR_SCALE.map((s) => <button key={s.v} type="button" className="tour-rate-btn" aria-pressed={rating === s.v} onClick={() => rate(s.v)}>{s.label}</button>)}
        </div>
        {rating > 0 ? (
          <p className="wk-ais" role="status">
            이곳을 부른 AI는 {target.ais.map((k, i) => <span key={k}>{i ? ', ' : ''}<span className="mark mark-sweep" data-ai={k}>{TYPES[k].name}</span></span>)}
            {target.ais.length === 1 ? ' 한 곳뿐이에요. 다른 AI 5곳은 최근 4주 동안 한 번도 부르지 않았어요.' : '예요.'}{' '}
            <span className="small"><a href={target.qurl} target="_blank" rel="noopener">GenRank.com 질문 &ldquo;{target.question}&rdquo;</a>에서 {TYPES[target.ais[0]].name}{josa(TYPES[target.ais[0]].name, '이가').slice(TYPES[target.ais[0]].name.length)} {target.trials ? `${target.trials}번 중 ` : ''}{target.times}번 불렀어요. {formatWeek(week)} 측정{demo ? '. 미리 보기 점수는 기록에 남기지 않아요.' : ''}</span>
          </p>
        ) : <p className="wk-secret">부른 AI <span className="tape" role="img" aria-label="점수를 매기면 열려요" /></p>}
        {rating > 0 && !demo && <p className="wk-kept">{target.name}, {visitDay(Date.now())}. 이 휴대폰에 남겼어요. {fresh > 0 ? `${target.region}에는 아직 안 연 카페가 ${fresh}곳 있어요.` : `${josa(target.region, '은는')} 다 열었어요.`}</p>}
        <div className="wk-acts">
          <button type="button" className="btn btn-sm" onClick={() => (fixed ? onAgain() : demo ? preview(demo) : start())}>{fixed ? '다음 약속 숨기기' : '다음 카페로 걷기'}</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={fixed ? onTell : share}>{fixed ? '먼저 왔다고 알리기' : '친구에게 알리기'}</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={quit}>처음으로</button>
        </div>
        <p className="small" aria-live="polite">{msg}</p>
        {!demo && <TourRecord version={logged} as="h3" />}
      </section>
    );
  }

  if (idle) return idle({ start, busy: phase === 'locating', slow, msg });

  return (
    <section className="wk" aria-labelledby="wk-q">
      <h2 id="wk-q" className="ht-q">몇 분 걸을까요?</h2>
      <div className="wk-min" role="group" aria-label="걷는 시간">
        {WALK_MINUTES.map((m) => <button key={m} type="button" className="ht-spot" aria-pressed={m === minutes} onClick={() => { setMinutes(m); setMsg(''); }}>{m}분</button>)}
      </div>
      <button type="button" className="btn ht-go" onClick={start} disabled={phase === 'locating'}>{phase === 'locating' ? '위치를 확인하고 있어요' : '지금 여기서 출발'}</button>
      {slow && <p className="small wk-msg" role="status">위치 신호를 찾는 데 평소보다 오래 걸려요. 건물 안이라면 창가나 밖에서 더 빨라요.</p>}
      <p className="small wk-msg" role="status">{msg}</p>
      <p className="small muted">밖이 아니라면 역을 골라 미리 걸어 보세요. 8초면 도착해요.</p>
      <div className="ht-spots" role="group" aria-label="미리 걸어 볼 역">
        {reach.map((s) => <button key={s.key} type="button" className="ht-spot" onClick={() => preview(s)}>{s.name} <span className="muted">{s.n}곳</span></button>)}
      </div>
      <TourRecord version={logged} />
    </section>
  );
}
