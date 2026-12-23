'use client';

import { useEffect, useState } from 'react';
import WalkClient from '@/components/WalkClient';
import { SITE } from '@/lib/site';
import { readTourLog } from '@/lib/tour';
import { openedWalks, walkMinutes } from '@/lib/walk';
import { distance } from '@/lib/near';
import { MEET_IN, clock, hideCafe, meetAt, meetCode, readMeet } from '@/lib/meet';

const SAVE = 'meet-now';
const IN_LABEL = { 30: '30분 뒤', 60: '1시간 뒤', 120: '2시간 뒤' };
const BAD = {
  broken: '약속 링크가 잘려서 읽지 못했어요. 친구에게 다시 받거나, 여기서 새로 숨겨 보세요.',
  past: '이미 지난 약속이에요. 여기서 새 약속을 숨겨 보세요.',
  gone: '이 카페는 새 측정에서 빠졌어요. 한 사람이 새로 숨겨서 다시 보내 주세요.',
};
const save = (v) => { try { if (v) localStorage.setItem(SAVE, JSON.stringify(v)); else localStorage.removeItem(SAVE); } catch { /* 저장소를 못 쓰면 이번 화면에서만 */ } };

/**
 * 둘 다 모르는 카페에서 만나기. 동네와 시각만 고르면 카페 하나를 숨기고, 친구에게 같은 약속을 보낸다.
 * 주소의 ?m=<코드>로 열면 친구가 받은 약속이다. 코드에는 카페 번호와 시각만 있고 서로의 위치는 보내지 않는다.
 */
export default function MeetClient({ cafes, spots, week, initial }) {
  const [spotKey, setSpotKey] = useState(initial ?? spots[0].key);
  const [min, setMin] = useState(60);
  const [meet, setMeet] = useState(null); // { cafe, at, spot, mine }
  const [note, setNote] = useState('');
  const spot = spots.find((s) => s.key === spotKey) ?? spots[0];

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('m');
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(SAVE) ?? 'null'); } catch { /* 깨진 기록은 무시 */ }
    const use = code !== null ? { code, spot: initial, mine: saved?.code === code && saved.mine } : saved;
    if (!use) return;
    const r = readMeet(use.code, cafes, Date.now());
    const at = spots.find((s) => s.key === use.spot);
    if (r.status === 'ok' && at) { setSpotKey(at.key); setMeet({ cafe: r.cafe, at: r.at, spot: at, mine: Boolean(use.mine) }); save({ ...use, mine: Boolean(use.mine) }); }
    else { save(null); if (code !== null) setNote(BAD[r.status] ?? BAD.broken); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function hide() {
    const cafe = hideCafe(cafes, spot, openedWalks(readTourLog()), meet?.cafe.id ?? null);
    const at = meetAt(Date.now(), min);
    setMeet({ cafe, at, spot, mine: true }); setNote('');
    save({ code: meetCode(cafe.id, at), spot: spot.key, mine: true });
  }
  function reset() {
    setMeet(null); setNote(''); save(null);
    if (window.location.search) window.history.replaceState(null, '', window.location.pathname);
  }
  async function send(text) {
    const url = `${SITE.url}/meet/${meet.spot.key}/?m=${meetCode(meet.cafe.id, meet.at)}`;
    try {
      if (navigator.share) { await navigator.share({ title: SITE.name, text, url }); setNote('보냈어요. 친구도 같은 카페를 향한 화살표를 보게 돼요.'); return; }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setNote('약속을 복사했어요. 메신저에 붙여 넣어 보내세요.');
    } catch (e) { if (e?.name !== 'AbortError') setNote(`복사하지 못했어요. 이 주소를 보내 주세요: ${url}`); }
  }

  if (meet) {
    const { cafe, at, mine } = meet;
    return (
      <WalkClient
        key={cafe.id} cafes={cafes} starts={[]} week={week}
        fixed={{ ...cafe, station: meet.spot.name }} onAgain={reset}
        onTell={() => send(`${meet.spot.name} 근처 가려진 카페에 먼저 도착했어요. 화살표만 따라오세요.`)}
        idle={({ start, busy, slow, msg }) => (
          <section className="wk" aria-labelledby="mt-at">
            <p className="small">{mine ? '약속을 숨겼어요' : '친구가 보낸 약속이에요'}</p>
            <h2 id="mt-at" className="display mt-at">{cafe.region} 어딘가,<br />{clock(at)}</h2>
            <p className="wk-secret">만날 카페 <span className="tape mt-tape" role="img" aria-label="둘 다 아직 몰라요" /></p>
            <p className="mt-hint">{meet.spot.name}에서 걸어서 약 {walkMinutes(distance(meet.spot, cafe))}분. 근처에 와서 화살표를 켜면, 각자 있는 자리에서 같은 카페를 가리켜요.</p>
            {mine && <button type="button" className="btn ht-go" onClick={() => send(`${cafe.region} 어딘가에서 ${clock(at)}에 만나요. 어느 카페인지는 나도 몰라요. 화살표만 따라오세요.`)}>친구에게 같은 약속 보내기</button>}
            <button type="button" className={`btn ht-go ${mine ? 'btn-ghost mt-second' : ''}`} onClick={start} disabled={busy}>{busy ? '위치를 확인하고 있어요' : '내 화살표 켜기'}</button>
            {slow && <p className="small wk-msg" role="status">위치 신호를 찾는 데 평소보다 오래 걸려요. 건물 안이라면 창가나 밖에서 더 빨라요.</p>}
            <p className="small wk-msg" role="status">{msg || note}</p>
            <div className="wk-acts">
              <a className="btn btn-ghost btn-sm" href={`https://map.kakao.com/link/to/${encodeURIComponent(meet.spot.name)},${meet.spot.lat},${meet.spot.lon}`} target="_blank" rel="noopener">{meet.spot.name}까지 길찾기</a>
              <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>{mine ? '다시 숨기기' : '새 약속 만들기'}</button>
            </div>
          </section>
        )}
      />
    );
  }

  return (
    <section className="wk" aria-labelledby="mt-q">
      <h2 id="mt-q" className="ht-q">어느 동네에서 만나요?</h2>
      <div className="mt-spots" role="group" aria-label="만날 동네">
        {spots.map((s) => <button key={s.key} type="button" className="ht-spot" aria-pressed={s.key === spot.key} onClick={() => setSpotKey(s.key)}>{s.region}</button>)}
      </div>
      <h3 className="ht-q mt-when">언제요?</h3>
      <div className="wk-min" role="group" aria-label="약속 시각">
        {MEET_IN.map((m) => <button key={m} type="button" className="ht-spot mt-in" aria-pressed={m === min} onClick={() => setMin(m)}>{IN_LABEL[m]}</button>)}
      </div>
      <button type="button" className="btn ht-go" onClick={hide}>만날 카페 숨기기</button>
      <p className="small muted mt-n">{spot.name}에서 걸어서 20분 안, AI가 부른 카페 {spot.n}곳 가운데 하나를 숨겨요.</p>
      <p className="small wk-msg" role="alert">{note}</p>
    </section>
  );
}
