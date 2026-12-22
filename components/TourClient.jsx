'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import AskAI from '@/components/AskAI';
import { TYPES, SITE, formatWindow, formatWeek, josa } from '@/lib/site';
import TourRecord from '@/components/TourRecord';
import { writeTourLog, nextDrawDate, TOUR_SCALE, tourResult, compareTours, parseRatings, encodeRatings, weekToken, kakaoSearchLink } from '@/lib/tour';

/**
 * AI 블라인드 카페 투어. 어느 AI가 고른 가게인지 가린 채 다녀오고 점수를 매기면,
 * 이 동네에서 내 입맛에 맞는 AI를 열어 보여 준다. 점수는 이 기기(localStorage)와 공유 주소(?r=)에만 남는다.
 */
export default function TourClient({ spot, tour, week }) {
  const n = tour.stops.length;
  const storeKey = `tour:${spot.key}:${week}`;
  const [ratings, setRatings] = useState(() => Array(n).fill(0));
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [toast, setToast] = useState('');
  const [logged, setLogged] = useState(0); // 내 기록이 바뀌면 다시 읽게 하는 번호
  const [friend, setFriend] = useState(null); // 친구가 보낸 점수(?f=): 내가 두 곳을 매길 때까지 가려 둔다

  // 공유 주소(?r=) → 저장된 점수 순서로 불러오기
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const w = params.get('w');
    const old = w !== null && w !== weekToken(week);
    if (old) setNotice('지난 측정의 공유 주소예요. 카페가 새로 뽑혀서 이번 주 카페로 시작해요.');
    const f = params.get('f');
    if (f !== null && !old) {
      const fr = parseRatings(f, n);
      if (fr && fr.some((x) => x > 0)) setFriend(fr);
      else setNotice('친구의 점수를 읽지 못했어요. 투어는 그대로 할 수 있어요.');
    }
    const q = old ? null : params.get('r');
    if (q !== null) {
      const r = parseRatings(q, n);
      if (r) { setRatings(r); setOpen(true); return; }
      setNotice('공유 주소의 점수를 읽지 못해서 처음부터 시작해요.');
    }
    try {
      const r = parseRatings(localStorage.getItem(storeKey), n);
      if (r) setRatings(r);
    } catch { /* 저장소를 못 쓰는 브라우저: 이번 화면에서만 기억 */ }
  }, [n, storeKey, week]);

  function rate(i, v) {
    setRatings((prev) => {
      const next = prev.map((x, j) => (j === i ? (x === v ? 0 : v) : x));
      try { localStorage.setItem(storeKey, encodeRatings(next)); } catch { /* 무시 */ }
      return next;
    });
    setOpen(false);
  }

  const result = useMemo(() => tourResult(tour, ratings), [tour, ratings]);
  const compare = useMemo(() => (friend ? compareTours(tour, ratings, friend) : null), [tour, ratings, friend]);
  const stamp = `w=${weekToken(week)}`;
  const shareUrl = `${SITE.url}/tour/${spot.key}/?r=${encodeRatings(ratings)}&${stamp}`;
  const friendUrl = `${SITE.url}/tour/${spot.key}/?f=${encodeRatings(ratings)}&${stamp}`;

  async function share() {
    const best = result.status === 'ok' ? result.best.map((k) => TYPES[k].name).join('·') : '';
    await send(`${spot.name} 근처 카페, AI 이름표를 가리고 다녀와 보니 내 입맛엔 ${best}`, shareUrl);
  }

  /** 어느 AI였는지도 내 점수도 가린 채 같은 카페를 보낸다 */
  const invite = () => send(`${tour.region} 카페 ${n}곳, 너도 다녀와서 점수 매겨 봐. 두 곳 넘게 매기면 내 점수랑 비교해 줘`, friendUrl);

  async function send(text, url) {
    try {
      if (navigator.share) { await navigator.share({ title: '어느 AI에게 물어볼까', text, url }); return; }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setToast('링크를 복사했어요. 메신저에 붙여 넣어 보내세요.');
    } catch (e) {
      if (e?.name !== 'AbortError') setToast('복사하지 못했어요. 주소창의 링크를 직접 복사해 주세요.');
    }
  }

  function reset() {
    const z = Array(n).fill(0);
    setRatings(z); setOpen(false); setToast('');
    try { localStorage.removeItem(storeKey); } catch { /* 무시 */ }
    writeTourLog(`${week}:${spot.key}`, null); setLogged((x) => x + 1);
    window.history.replaceState(null, '', `/tour/${spot.key}/`);
  }

  function reveal() {
    setOpen(true);
    writeTourLog(`${week}:${spot.key}`, tour, ratings); setLogged((x) => x + 1);
    window.history.replaceState(null, '', `/tour/${spot.key}/?r=${encodeRatings(ratings)}&${stamp}${friend ? `&f=${encodeRatings(friend)}` : ''}`);
  }

  const visited = ratings.filter((r) => r > 0).length;

  return (
    <div className="tour">
      {notice && <p className="notice" role="status">{notice}</p>}
      {friend && !(open && result.status === 'ok') && (
        <p className="tour-friend" role="status"><strong>친구가 이 카페 {friend.filter((x) => x > 0).length}곳을 먼저 다녀왔어요.</strong> 친구 점수는 가려 뒀어요. 두 곳 넘게 점수를 매기고 열면 나란히 보여 드려요.</p>
      )}

      <p className="small tour-q">
        <a href={tour.question.url} target="_blank" rel="noopener">GenRank.com 질문 &ldquo;{tour.question.text}&rdquo;</a>의 답변에서 뽑았어요. {formatWeek(week)} 측정
      </p>

      <ol className="tour-stops" aria-label="AI 6곳이 한 곳씩 고른 카페">
        {tour.stops.map((st, i) => (
          <li key={st.label} className="tour-stop" data-open={String(open && result.status === 'ok')} style={open && result.status === 'ok' ? { '--hl': TYPES[st.surface].color } : undefined}>
            <p className="tour-label" aria-hidden="true">{st.label}</p>
            <div className="tour-body">
              <p className="tour-name">{st.shop.name}</p>
              <p className="small muted">
                {open && result.status === 'ok'
                  ? <><span className="mark mark-sweep" data-ai={st.surface}>{TYPES[st.surface].name}</span>{josa(TYPES[st.surface].name, '이가').slice(TYPES[st.surface].name.length)} {st.trials ? `${st.trials}번 중 ${st.mentions}번` : `${st.mentions}번`} 부른 곳{st.ais.length === 1 ? ` · ${TYPES[st.surface].name}만 불렀어요` : ` · AI ${st.ais.length}곳이 불렀어요`} · <a href={st.shop.url} target="_blank" rel="noopener">GenRank.com 가게 페이지</a></>
                  : <span className="tour-hidden">고른 AI <span className="tape" role="img" aria-label="가려 뒀어요" /> <a href={kakaoSearchLink(tour.region, st.shop.name)} target="_blank" rel="noopener">카카오맵에서 찾기</a></span>}
              </p>
              <div className="tour-rate" role="group" aria-label={`${st.label} ${st.shop.name} 점수`}>
                {TOUR_SCALE.map((s) => (
                  <button key={s.v} type="button" className="tour-rate-btn" aria-pressed={ratings[i] === s.v} onClick={() => rate(i, s.v)}>{s.label}</button>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ol>

      <div className="tour-cta">
        <p className="small" aria-live="polite">다녀온 곳 <strong>{visited}</strong> / {n}{result.status === 'need-more' ? ` · ${result.need}곳 더 다녀오면 비교할 수 있어요` : ''}</p>
        {!open && <button type="button" className="btn" disabled={result.status !== 'ok'} onClick={reveal}>어느 AI였는지 열어 보기</button>}
      </div>

      {open && result.status === 'ok' && (
        <section className="tour-result" aria-label="투어 결과">
          <h2 className="ck-h">
            {result.best.length === 1
              ? <><span className="mark" data-ai={result.best[0]}>{TYPES[result.best[0]].name}</span>의 {tour.region} 카페 고르는 눈이 내 입맛에 가장 가까워요</>
              : <>{result.best.map((k, j) => <span key={k}>{j ? '·' : ''}<span className="mark" data-ai={k}>{TYPES[k].name}</span></span>)}의 고르는 눈이 비슷하게 맞았어요</>}
          </h2>
          <p>다음에 {tour.region}에서 카페를 찾을 땐 {result.best.map((k) => TYPES[k].name).join('·')}에게 먼저 물어보세요. 다녀온 {result.visited}곳의 점수로 계산했어요.</p>
          <ol className="bars" aria-label="AI별 내 점수 평균 (3점 만점)">
            {result.order.map((x) => (
              <li key={x.surface} className="bar" data-top={String(result.best.includes(x.surface))}>
                <span className="bar-name">{TYPES[x.surface].name}</span>
                <span className="bar-track" aria-hidden="true"><span className="bar-fill" style={{ width: `${(x.avg / 3) * 100}%`, '--hl': TYPES[x.surface].color }} /></span>
                <span className="bar-rate">{x.avg.toFixed(1)}점</span>
              </li>
            ))}
          </ol>
          <p className="small muted">AI 점수는 그 AI가 부른 가게 가운데 다녀온 곳의 평균이에요. 한 가게를 여러 AI가 불렀다면 그 AI들 모두에 들어가요.</p>
          {compare && (
            <div className="tour-compare">
              <h3>친구와 나</h3>
              {compare.both > 0 ? (
                <>
                  <p>둘 다 다녀온 {compare.both}곳 중 {compare.same}곳에 같은 점수를 줬어요.</p>
                  <table>
                    <thead><tr><th scope="col">카페</th><th scope="col">나</th><th scope="col">친구</th></tr></thead>
                    <tbody>{compare.rows.map((x) => (
                      <tr key={x.label} data-same={String(x.mine === x.friend)}><th scope="row">{x.name}</th><td>{TOUR_SCALE.find((s) => s.v === x.mine).label}</td><td>{TOUR_SCALE.find((s) => s.v === x.friend).label}</td></tr>
                    ))}</tbody>
                  </table>
                </>
              ) : <p>아직 둘 다 다녀온 카페가 없어요. 친구가 간 곳: {tour.stops.filter((_, i) => friend[i] > 0).map((x) => x.shop.name).join(', ')}</p>}
              {compare.friendBest.length > 0 && (
                <p>친구 입맛에 맞는 AI는 {compare.friendBest.map((k, j) => <span key={k}>{j ? '·' : ''}<span className="mark" data-ai={k}>{TYPES[k].name}</span></span>)}. {compare.common.length > 0 ? `둘 다 잘 맞는 AI는 ${compare.common.map((k) => TYPES[k].name).join('·')} 쪽이니, 같이 갈 카페는 거기에 물어보세요.` : '둘의 입맛이 갈렸으니, 같이 갈 땐 두 AI에게 모두 물어보세요.'}</p>
              )}
            </div>
          )}
          <TourRecord version={logged} min={2} as="h3" />
          <p className="small">{nextDrawDate(week)} 월요일에 카페 6곳이 새로 뽑혀요. 다른 동네나 다음 주에 또 다녀오면 기록에 이어서 쌓여요.</p>
          <AskAI prompt={tour.question.text} primary={result.best[0]} />
          <div className="tour-actions">
            <button type="button" className="btn btn-sm" onClick={invite}>친구에게 같은 카페 보내기</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={share}>결과 공유하기</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>점수 지우고 다시 하기</button>
          </div>
          <p className="small muted">친구에게는 카페 이름만 가고, 어느 AI였는지와 내 점수는 가려져요.</p>
          <p className="toast" aria-live="polite">{toast}</p>
        </section>
      )}

      <p className="small muted tour-src">
        고른 기준: <a href={tour.question.url} target="_blank" rel="noopener">GenRank.com 질문 &ldquo;{tour.question.text}&rdquo;</a>
        {tour.window ? ` · ${formatWindow(tour.window)} 답변` : ''}에서 AI마다 그 AI만 부른 가게 중 가장 자주 부른 곳(없으면 가장 자주 부른 곳)을 한 곳씩 골랐어요.
        {' '}<Link href={`/near/${spot.key}/`}>이 동네 지도로 보기</Link>
      </p>
    </div>
  );
}
