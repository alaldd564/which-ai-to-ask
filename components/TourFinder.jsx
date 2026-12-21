'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const R = 6371000;
const rad = (d) => (d * Math.PI) / 180;
function dist(a, b) {
  const x = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

/** 휴대폰 위치로 가장 가까운 투어 동네를 연다. 거부·실패·멀리 있음은 화면에 알린다 */
export default function TourFinder({ spots }) {
  const router = useRouter();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  function find() {
    if (!('geolocation' in navigator)) { setMsg('이 브라우저는 위치를 알려 주지 않아요. 아래에서 동네를 골라 주세요.'); return; }
    setBusy(true); setMsg('위치를 확인하고 있어요.');
    navigator.geolocation.getCurrentPosition((p) => {
      const here = { lat: p.coords.latitude, lon: p.coords.longitude };
      const best = spots.map((s) => ({ s, d: dist(here, s) })).sort((a, b) => a.d - b.d)[0];
      setBusy(false);
      if (!best || best.d > 15000) { setMsg(`가까운 투어 동네가 없어요 (가장 가까운 ${best?.s.name ?? ''}까지 ${Math.round((best?.d ?? 0) / 1000)}km). 아래에서 골라 주세요.`); return; }
      setMsg(`${best.s.name}(${(best.d / 1000).toFixed(1)}km) 투어를 열어요.`);
      router.push(`/tour/${best.s.key}/`);
    }, (e) => {
      setBusy(false);
      setMsg(e.code === 1 ? '위치 권한을 허용하지 않아서 찾지 못했어요. 아래에서 동네를 골라 주세요.' : '위치를 확인하지 못했어요. 잠시 뒤 다시 누르거나 아래에서 골라 주세요.');
    }, { timeout: 10000, maximumAge: 600000 });
  }
  return (
    <div className="tour-finder">
      <button type="button" className="btn" onClick={find} disabled={busy}>가까운 동네 투어 열기</button>
      <p className="small muted" aria-live="polite">{msg || '위치는 가까운 동네를 고를 때만 쓰고 저장하지 않아요.'}</p>
    </div>
  );
}
