'use client';

import { useState } from 'react';
import Link from 'next/link';
import AskAI from '@/components/AskAI';
import { TYPES, josa, formatWeek, formatWindow } from '@/lib/site';
import { project, kakaoMapLink, nearPrompt, NEAR_RADIUS } from '@/lib/near';

const BrandLink = ({ b }) => (b.path ? <Link href={b.path}>{b.label}</Link> : <a href={b.url} target="_blank" rel="noopener">{b.label}</a>);
const m = (d) => (d < 1000 ? `${d}m` : `${(d / 1000).toFixed(1)}km`);

/** 반경 지도: 고른 AI의 단골 브랜드 매장은 그 AI의 형광펜 색으로 크게, 꺼낸 적만 있는 브랜드는 테두리만 */
export function NearMap({ k, center, surface, label }) {
  const i = k.bySurface.findIndex((s) => s.surface === surface);
  const sf = k.bySurface[i];
  const topIds = new Set(sf.top.map((b) => b.id));
  const S = 160; const R = 148;
  // 서버와 브라우저의 Math.cos 끝자리가 달라 소수 첫째 자리로 맞춘다 (hydration 불일치 방지)
  const r1 = (v) => Math.round(v * 10) / 10;
  const xy = (p) => { const q = project(center, p); return [r1(S + q.x * R), r1(S + q.y * R)]; };
  const reg = k.branded.filter((b) => topIds.has(b.brand.id));
  const some = k.branded.filter((b) => !topIds.has(b.brand.id) && b.brand.m[i] > 0);
  const none = k.branded.filter((b) => b.brand.m[i] === 0);
  const color = TYPES[surface].color;
  return (
    <svg className="near-map" viewBox="0 0 320 320" role="img"
      aria-label={`${label} 반경 ${NEAR_RADIUS}m ${k.kind.label} ${k.total}곳 가운데 ${TYPES[surface].name} 단골 브랜드 매장 ${reg.length}곳`}>
      <circle cx={S} cy={S} r={R} className="near-ring" />
      <circle cx={S} cy={S} r={R / 2} className="near-ring near-ring-in" />
      {k.local.map((l, j) => { const [x, y] = xy(l.place); return <circle key={`l${j}`} cx={x} cy={y} r={2.6} className="near-dot-local" />; })}
      {none.map((b, j) => { const [x, y] = xy(b.place); return <circle key={`n${j}`} cx={x} cy={y} r={4.5} className="near-dot-hidden" />; })}
      {some.map((b, j) => { const [x, y] = xy(b.place); return <circle key={`s${j}`} cx={x} cy={y} r={4.5} className="near-dot-some" style={{ stroke: color }} />; })}
      {reg.map((b, j) => { const [x, y] = xy(b.place); return <circle key={`r${j}`} cx={x} cy={y} r={7.5} fill={color} className="near-dot" />; })}
      {sf.favorite && (() => { const [x, y] = xy(sf.favorite.place); return <circle cx={x} cy={y} r={14} className="near-fav" />; })()}
      {(k.regional?.bySurface.find((x) => x.surface === surface)?.shops ?? []).filter((s) => s.place).map((s2, j) => {
        const [x, y] = xy(s2.place);
        return <rect key={`q${j}`} x={x - 6.5} y={y - 6.5} width={13} height={13} transform={`rotate(45 ${x} ${y})`} fill={color} className="near-named" />;
      })}
      <path d={`M${S - 7} ${S}h14M${S} ${S - 7}v14`} className="near-me" />
      <text x={S + 9} y={S - 8} className="near-label">{label}</text>
      <path d={`M14 300h${R * (100 / NEAR_RADIUS)}`} className="near-scale" />
      <text x={14} y={292} className="near-label">100m</text>
    </svg>
  );
}

/** 동네 질문("종로 카페 추천해 줘")에서 AI마다 부른 가게 */
function RegionalBlock({ r, surface, setSurface }) {
  const s = r.bySurface.find((x) => x.surface === surface);
  const pctShared = Math.round((r.shared / r.total) * 100);
  const sorted = [...r.bySurface].sort((a, b) => b.named - a.named);
  const max = Math.max(1, sorted[0].named);
  return (
    <section className="near-q" aria-label="동네 질문에서 AI가 부른 가게">
      <h3 className="ck-h">&ldquo;{r.question.text}&rdquo;라고 물으면</h3>
      <p>
        최근 4주 AI 6곳이 이 질문에 이름을 부른 카페는 <strong>{r.total}곳</strong>. 그중 두 AI 이상이 함께 부른 곳은 <strong>{r.shared}곳({pctShared}%)</strong>뿐이고,
        나머지는 한 AI만 불렀어요. 어느 AI에게 묻느냐에 따라 듣는 가게가 거의 달라요.
      </p>
      <ol className="bars" aria-label="AI별로 이름을 부른 카페 수">
        {sorted.map((x) => (
          <li key={x.surface} className="bar" data-top={String(x.surface === surface)}>
            <button type="button" className="bar-name bar-btn" onClick={() => setSurface(x.surface)} aria-pressed={x.surface === surface}>{TYPES[x.surface].name}</button>
            <span className="bar-track" aria-hidden="true"><span className="bar-fill" style={{ width: `${(x.named / max) * 100}%`, '--hl': TYPES[x.surface].color }} /></span>
            <span className="bar-rate">{x.named}곳</span>
          </li>
        ))}
      </ol>
      <p className="near-pick-h">
        <span className="mark" data-ai={surface}>{TYPES[surface].name}</span>{josa(TYPES[surface].name, '이가').slice(TYPES[surface].name.length)} 부른 카페 {s.named}곳 · 혼자만 부른 곳 {s.solo}곳 · 이 반경 지도에 있는 곳 {s.near}곳
      </p>
      <ul className="near-qlist">
        {s.shops.slice(0, 8).map((x) => (
          <li key={x.id}>
            <a href={x.url} target="_blank" rel="noopener" className="near-qname">{x.name}</a>
            <span className="small muted">
              {r.trials[surface] ? `${r.trials[surface]}번 중 ${x.m[surface]}번` : `${x.m[surface]}번`}
              {' · '}{x.ais.length === 1 ? `${TYPES[surface].name}만` : `AI ${x.ais.length}곳`}
              {x.place && <> · <a href={kakaoMapLink(x.place)} target="_blank" rel="noopener">여기서 {m(x.dist)}</a></>}
            </span>
          </li>
        ))}
      </ul>
      <p className="small muted">
        데이터: <a href={r.question.url} target="_blank" rel="noopener">GenRank.com 질문 &ldquo;{r.question.text}&rdquo;</a>
        {r.question.window ? ` · ${formatWindow(r.question.window)} 답변` : ''}. 가게 이름을 누르면 GenRank.com 가게 페이지가 열려요.
      </p>
    </section>
  );
}

function KindBlock({ k, center, spotLabel, week }) {
  const [surface, setSurface] = useState(k.best.surface);
  const s = k.bySurface.find((x) => x.surface === surface);
  const sorted = [...k.bySurface].sort((a, b) => b.regular - a.regular);
  const max = Math.max(1, sorted[0].regular);
  const c = k.category;
  if (k.total === 0) {
    return <p className="notice-inline" role="status">반경 {NEAR_RADIUS}m 안에 지도(OpenStreetMap)에 등록된 {josa(k.kind.label, '이가')} 없어요.</p>;
  }
  const differ = k.best.regular !== k.worst.regular;
  const names = (top) => top.map((b, j) => <span key={b.id}>{j ? '·' : ''}<BrandLink b={b} /></span>);
  return (
    <div className="near-kind">
      <p className="near-head">
        {spotLabel} 반경 {NEAR_RADIUS}m {k.kind.label} <strong>{k.total}곳</strong> 가운데, AI가 {k.kind.label} 답에서 가장 자주 꺼내는 브랜드(3위까지)의 매장은{' '}
        {differ ? <>
          <span className="mark" data-ai={k.best.surface}>{TYPES[k.best.surface].name}</span> 기준 {k.best.regular}곳,{' '}
          <span className="mark" data-ai={k.worst.surface}>{TYPES[k.worst.surface].name}</span> 기준 {k.worst.regular}곳이에요.
        </> : <>어느 AI 기준으로나 {k.best.regular}곳이에요.</>}
      </p>

      <div className="near-ais" role="group" aria-label="어느 AI의 눈으로 볼까요">
        {k.bySurface.map((x) => (
          <button key={x.surface} type="button" className="near-ai" aria-pressed={x.surface === surface} onClick={() => setSurface(x.surface)} style={{ '--hl': TYPES[x.surface].color }}>
            {TYPES[x.surface].name}<span className="near-ai-n">{x.regular}</span>
          </button>
        ))}
      </div>

      <NearMap k={k} center={center} surface={surface} label={spotLabel} />
      <p className="small muted near-legend">
        <span className="lg lg-on" style={{ '--hl': TYPES[surface].color }} /> {TYPES[surface].name} 단골 브랜드(3위까지) 매장
        {' '}<span className="lg lg-some" style={{ '--hl': TYPES[surface].color }} /> 꺼낸 적 있는 브랜드
        {' '}<span className="lg lg-off" /> 꺼낸 적 없는 브랜드 <span className="lg lg-local" /> 자주 나오는 10개 브랜드 밖의 가게
        {k.regional && <>{' '}<span className="lg lg-named" style={{ '--hl': TYPES[surface].color }} /> 동네 질문에서 {josa(TYPES[surface].name, '이가')} 이름을 부른 가게</>}
      </p>

      <div className="near-pick" aria-live="polite">
        <p className="near-pick-h">
          <span className="mark" data-ai={surface}>{TYPES[surface].name}</span>의 {k.kind.label} 단골은 {s.top.length ? names(s.top) : '없음'}.
          이 동네에 그 매장이 <strong>{s.regular}곳</strong> 있어요
        </p>
        {s.favorite ? (
          <p className="small">
            가장 가까운 곳은 <a href={kakaoMapLink(s.favorite.place)} target="_blank" rel="noopener">{s.favorite.place.n}</a>, {m(s.favorite.dist)}
            ({josa(TYPES[surface].name, '이가')} {c.attempts}번 중 {s.favorite.n}번 꺼낸 <BrandLink b={s.favorite.brand} />).
            {' '}단골 밖 브랜드까지 치면 이름이 나올 수 있는 매장은 {s.visible}곳이에요.
          </p>
        ) : <p className="small">{TYPES[surface].name} 단골 브랜드의 매장이 이 반경 지도에 없어요. 꺼낸 적 있는 브랜드까지 치면 {s.visible}곳이에요.</p>}
        <AskAI prompt={nearPrompt(k.kind, spotLabel)} primary={surface} />
        <p className="small muted">답을 받으면 <Link href="/check/">받은 답 점검</Link>에 붙여 넣어 빠진 이름을 확인해 보세요.</p>
      </div>

      {k.regional && <RegionalBlock r={k.regional} surface={surface} setSurface={setSurface} />}

      <h3 className="ck-h">AI별 단골 브랜드 매장 수</h3>
      <ol className="bars" aria-label={`AI별 단골 3개 브랜드의 ${k.kind.label} 매장 수`}>
        {sorted.map((x) => (
          <li key={x.surface} className="bar" data-top={String(x.surface === surface)}>
            <span className="bar-name">{TYPES[x.surface].name}</span>
            <span className="bar-track" aria-hidden="true"><span className="bar-fill" style={{ width: `${(x.regular / max) * 100}%`, '--hl': TYPES[x.surface].color }} /></span>
            <span className="bar-rate">{x.regular}곳</span>
          </li>
        ))}
      </ol>

      {k.brandCounts.length > 0 && <>
        <h3 className="ck-h">이 동네의 AI 단골 브랜드 매장</h3>
        <ul className="near-list">
          {k.brandCounts.map((b) => {
            const top = b.brand.m.indexOf(Math.max(...b.brand.m));
            const zero = b.brand.m.map((v, j) => (v === 0 ? k.bySurface[j].surface : null)).filter(Boolean);
            return (
              <li key={b.brand.id}>
                <span className="near-list-name"><BrandLink b={b.brand} /> {b.count}곳</span>
                <span className="small muted">
                  가장 가까운 곳 <a href={kakaoMapLink(b.nearest.place)} target="_blank" rel="noopener">{m(b.nearest.dist)}</a>
                  {' · '}가장 자주 <span className="mark" data-ai={k.bySurface[top].surface}>{TYPES[k.bySurface[top].surface].name}</span>
                  {zero.length > 0 && <> · {zero.map((z) => TYPES[z].name).join(', ')} 0번</>}
                </span>
              </li>
            );
          })}
        </ul>
      </>}

      {k.absentTop.length > 0 && (
        <p className="small near-absent">
          AI들이 {k.kind.label} 답에서 가장 자주 꺼내는 {k.absentTop.map((b, j) => <span key={b.id}>{j ? ', ' : ''}<BrandLink b={b} /></span>)}
          {josa(k.absentTop[k.absentTop.length - 1].label, '은는').slice(k.absentTop[k.absentTop.length - 1].label.length)} 이 반경 지도에 매장이 없어요
          {k.absentTop.some((b) => /뱅크/.test(b.label)) ? ' (지점 없이 앱으로 쓰는 인터넷은행).' : '.'}
        </p>
      )}

      {k.local.length > 0 && <>
        <h3 className="ck-h">AI 단골 10개 브랜드 밖의 동네 가게 {k.local.length}곳</h3>
        <p className="small muted">GenRank.com이 센 AI {k.kind.label} 답변에서 가장 자주 나온 10개 브랜드에 들지 않는 곳이에요. AI 답보다 지도에서 찾는 게 빠를 수 있어요.</p>
        <ul className="chips near-local">
          {k.local.slice(0, 12).map((l, j) => <li key={j}><a href={kakaoMapLink(l.place)} target="_blank" rel="noopener">{l.place.n} <span className="muted">{m(l.dist)}</span></a></li>)}
        </ul>
      </>}

      <p className="small muted ck-src">
        AI 데이터: <a href={c.url} target="_blank" rel="noopener">GenRank.com {c.name}</a> · {formatWeek(week)} 측정, AI 6곳 최근 4주({formatWindow(c.window)}) 답변 {c.attempts}번의 브랜드 언급 수.
        AI 답변에 자주 나오는 정도이며 품질 순위가 아닙니다.
      </p>
    </div>
  );
}

/** 내 주변 결과: 카페 / 은행 */
export default function NearResult({ near, spotLabel, week, mapNote }) {
  const [kind, setKind] = useState(near.kinds[0]?.kind.key);
  const k = near.kinds.find((x) => x.kind.key === kind) ?? near.kinds[0];
  if (!k) return null;
  return (
    <div className="near-result">
      <div className="near-tabs" role="tablist" aria-label="무엇을 볼까요">
        {near.kinds.map((x) => (
          <button key={x.kind.key} type="button" role="tab" aria-selected={x.kind.key === k.kind.key} className="near-tab" onClick={() => setKind(x.kind.key)}>
            {x.kind.label} {x.total}곳
          </button>
        ))}
      </div>
      <KindBlock key={`${k.kind.key}-${spotLabel}`} k={k} center={near.center} spotLabel={spotLabel} week={week} />
      <p className="small muted">
        지도 데이터 © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap 기여자</a> (ODbL){mapNote ? ` · ${mapNote}` : ''}. 지도에 등록되지 않은 매장은 빠질 수 있어요.
      </p>
    </div>
  );
}
