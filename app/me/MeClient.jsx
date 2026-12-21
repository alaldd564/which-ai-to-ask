'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { usePicks } from '@/lib/usePicks';
import { summarize, encodeShare, decodeShare, cleanPicks } from '@/lib/guide';
import { TYPES, SITE, QUALITY_NOTE, CALC_NOTE, formatWeek, josa } from '@/lib/site';
import SourceFooter from './SourceFooter';
import { askPrompt } from '@/lib/ask';
import AskAI from '@/components/AskAI';
import { snapshot, advanceRecord } from '@/lib/changes';
import { readRecord, writeRecord, clearRecord } from '@/lib/record';

const name = (s) => TYPES[s]?.name ?? s;

export default function MeClient({ slim }) {
  const params = useSearchParams();
  const code = params.get('s');
  const [stored, { merge, clear }, ready] = usePicks();
  const shared = useMemo(() => (code ? decodeShare(slim, code) : null), [slim, code]);
  const badLink = Boolean(code) && !shared;
  const mine = useMemo(() => cleanPicks(slim, stored), [slim, stored]);
  const viewing = shared ?? mine;
  const result = useMemo(() => summarize(slim, viewing), [slim, viewing]);

  const cardRef = useRef(null);
  const [toast, setToast] = useState('');
  const [saving, setSaving] = useState(false);
  const [copyBox, setCopyBox] = useState(false);
  const [last, setLast] = useState(null);

  // 내 길잡이를 볼 때마다 기록을 남기고, 새 주차면 지난번과 달라진 곳을 계산한다 (공유 링크 보기는 제외)
  useEffect(() => {
    if (shared || !ready || !result) return;
    const { next, last: l } = advanceRecord(readRecord(), snapshot(slim.week, result));
    writeRecord(next);
    setLast(l);
  }, [shared, ready, result, slim.week]);

  if (!ready && !shared) {
    return <main id="main" className="wrap"><p className="muted">길잡이를 불러오고 있어요.</p></main>;
  }

  if (!result) {
    return (
      <main id="main" className="wrap">
        <div className="empty">
          {badLink && <p className="notice-inline">공유 링크를 읽을 수 없어요. 링크가 잘렸거나 카테고리 구성이 바뀌기 전에 만든 링크예요.</p>}
          <h1 className="display me-empty-title">아직 고른 취향이 없어요</h1>
          <p className="muted">
            좋아하는 브랜드를 고르면, 카테고리마다 어느 AI에게 물어보면 좋을지 여기에 모아 드려요.
            빠른 시작으로 {slim.categories.filter((c) => c.quick).length}가지를 한 번에 고르거나, 궁금한 카테고리부터 골라 보세요.
          </p>
          <div className="empty-actions">
            <Link href="/start/" className="btn">빠른 시작</Link>
            <Link href="/#categories" className="btn btn-ghost">카테고리 둘러보기</Link>
          </div>
        </div>
        <SourceFooter slim={slim} />
      </main>
    );
  }

  const top = result.ranking[0];
  const t = TYPES[result.top];
  const shareCode = encodeShare(slim, viewing);
  const shareUrl = `${SITE.url}/me/?s=${shareCode}`;
  const shareText = `내 취향에 가장 잘 맞는 AI는 ${t.name}! 카테고리별로 어느 AI에게 물어볼지 정리해 봤어요.`;
  const byGroup = slim.groups.map((g) => ({
    ...g,
    rows: slim.categories.filter((c) => c.group === g.key).map((c) => ({
      category: c,
      item: result.items.find((it) => it.category.key === c.key) ?? null,
    })),
  }));
  const unpicked = slim.categories.length - result.count;

  async function saveImage() {
    if (!cardRef.current) return;
    setSaving(true);
    try {
      // 느린 기기에서 멈춘 것처럼 보이지 않게 12초가 넘으면 포기하고 안내한다
      const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 12000));
      const url = await Promise.race([
        import('html-to-image').then(({ toPng }) => toPng(cardRef.current, { pixelRatio: 2, backgroundColor: '#ffffff', cacheBust: true })),
        timeout,
      ]);
      const a = document.createElement('a');
      a.href = url;
      a.download = `which-ai-${result.top}.png`;
      a.click();
      setToast('길잡이 카드 이미지를 저장했어요.');
    } catch (err) {
      setToast(err?.message === 'timeout'
        ? '이미지를 만드는 데 너무 오래 걸려서 멈췄어요. 잠시 뒤 다시 누르거나 화면을 캡처해 주세요.'
        : '이미지를 만들지 못했어요. 화면을 캡처해서 저장해 주세요.');
    } finally {
      setSaving(false);
    }
  }

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: SITE.name, text: shareText, url: shareUrl });
        setToast('공유했어요.');
        return;
      }
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      setToast('길잡이 링크를 복사했어요. 원하는 곳에 붙여 넣으세요.');
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setCopyBox(true);
      setToast('자동으로 복사하지 못했어요. 아래 링크를 길게 눌러 복사해 주세요.');
    }
  }

  function reset() {
    if (window.confirm('이 브라우저에 저장한 취향을 모두 지울까요?')) {
      clear();
      clearRecord();
      setToast('저장한 취향을 지웠어요.');
    }
  }

  return (
    <main id="main" className="wrap">
      {badLink && <p className="notice-inline">공유 링크를 읽을 수 없어서 내 길잡이를 보여 드려요.</p>}
      {shared && (
        <div className="shared-bar">
          <p>친구가 공유한 길잡이예요. {result.count}개 카테고리를 골랐어요.</p>
          <div className="shared-actions">
            <button type="button" className="btn btn-small" onClick={() => { merge(shared); setToast('이 취향을 내 길잡이에 저장했어요.'); }}>이 취향 내 길잡이에 담기</button>
            <Link href="/start/" className="btn btn-ghost btn-small">내 길잡이 만들기</Link>
          </div>
        </div>
      )}

      <div ref={cardRef} className="card">
        <p className="card-kicker">{shared ? '이 취향에' : '내 취향에'} 가장 잘 맞는 AI는</p>
        <h1 className="display card-title"><span className="mark" data-ai={result.top}>{t.name}</span></h1>
        <p className="card-nick">{t.nickname}</p>
        <p className="card-sum">
          고른 {result.count}개 카테고리 중 {top.wins}개에서 {josa(t.name, '이가')} 가장 잘 맞았어요.
        </p>
        <ol className="bars" aria-label="AI별로 내 취향과 맞는 정도">
          {result.ranking.map((r, i) => (
            <li key={r.surface} className="bar" data-top={String(i === 0)}>
              <span className="bar-name">{name(r.surface)}</span>
              <span className="bar-track" aria-hidden="true">
                <span className="bar-fill" style={{ width: `${r.rate}%`, '--hl': TYPES[r.surface]?.color }} />
              </span>
              <span className="bar-rate">{r.rate}</span>
            </li>
          ))}
        </ol>
        <div className="card-foot">
          <span>출처: GenRank.com, {formatWeek(slim.week)}</span>
          <span>{SITE.url.replace(/^https?:\/\//, '')}</span>
        </div>
      </div>

      <div className="actions">
        <button type="button" className="btn" onClick={share}>길잡이 공유하기</button>
        <button type="button" className="btn btn-ghost" onClick={saveImage} disabled={saving}>
          {saving ? '이미지 만드는 중…' : '이미지로 저장'}
        </button>
      </div>
      <p className="toast" role="status" aria-live="polite">{toast}</p>
      {copyBox && (
        <label className="copy-box">
          <span className="sr-only">공유 링크</span>
          <input readOnly value={shareUrl} onFocus={(e) => e.target.select()} />
        </label>
      )}
      {result.tie && <p className="small muted">맞는 정도가 같은 AI가 있어서, 카테고리 1위를 더 많이 차지한 AI를 앞에 두었어요.</p>}

      {!shared && <WeeklyNote slim={slim} last={last} />}

      <h2 className="display section-title">카테고리별로 물어볼 AI</h2>
      {!shared && unpicked > 0 && (
        <p className="small muted">아직 {unpicked}개 카테고리를 고르지 않았어요. 고를수록 길잡이가 정확해져요.</p>
      )}
      {byGroup.map((g) => {
        const rows = shared ? g.rows.filter((r) => r.item) : g.rows;
        if (rows.length === 0) return null;
        return (
          <section key={g.key} className="me-group" aria-labelledby={`g-${g.key}`}>
            <h3 id={`g-${g.key}`} className="me-group-title">{g.label}</h3>
            <ul className="guide-list">
              {rows.map(({ category: c, item }) => (
                <li key={c.key} className="guide-row" data-empty={String(!item)}>
                  <Link href={`/c/${c.key}/`} className="guide-cat">{c.label}</Link>
                  {item ? (
                    <span className="guide-ans">
                      <a href={item.guide.brand.url} target="_blank" rel="noopener" className="guide-brand">{item.guide.brand.label}</a>
                      {item.guide.noData
                        ? <span className="muted"> · 이번 기간 언급 없음</span>
                        : item.guide.even
                        ? <span className="muted"> · 어느 AI든 비슷</span>
                        : <> · <span className="mark" data-ai={item.guide.ask}>{name(item.guide.ask)}</span>에게</>}
                      {!item.guide.noData && <AskAI compact prompt={askPrompt(c.label, item.guide.brand.label)} primary={item.guide.ask} />}
                    </span>
                  ) : (
                    <Link href={`/c/${c.key}/`} className="guide-todo">고르기</Link>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <h2 className="display section-title">이렇게 계산했어요</h2>
      <p className="small">
        GenRank.com은 매주 6개 AI 서비스에 같은 질문을 하고, 답변에 나온 브랜드를 셉니다. 카테고리마다 최근 4주 언급 수로
        &ldquo;고른 브랜드가 그 AI의 언급에서 차지하는 비중&rdquo;을 구해 가장 큰 AI를 추천해요. 위 숫자는 카테고리마다
        가장 잘 맞는 AI를 100으로 놓고 각 AI가 얼마나 가까운지 평균한 값이에요.
      </p>
      <div className="notice">
        <p>{QUALITY_NOTE}</p>
        <p>{CALC_NOTE}</p>
      </div>
      {!shared && (
        <p className="small" style={{ marginTop: '1.25rem' }}>
          <Link href="/start/">빠른 시작 다시 하기</Link>
          {' · '}
          <button type="button" className="link-btn" onClick={reset}>저장한 취향 지우기</button>
        </p>
      )}

      <SourceFooter slim={slim} />
    </main>
  );
}

const aiName = (a) => (a === 'even' ? '어느 AI든 비슷' : TYPES[a]?.name ?? a);

/** 다시 찾아올 이유: 새 주차에 물어볼 AI가 바뀐 카테고리 */
function WeeklyNote({ slim, last }) {
  if (!last) {
    return (
      <p className="weekly weekly-quiet small">
        {formatWeek(slim.week)} 측정 기준이에요. 매주 월요일 새 측정이 반영되면, 다시 들어왔을 때 물어볼 AI가 바뀐 곳을 여기서 알려 드려요.
      </p>
    );
  }
  const rows = last.changes.map((ch) => {
    const c = slim.categories.find((x) => x.key === ch.key);
    const b = c?.pool.find((x) => x.id === ch.brand);
    return c && b ? { ...ch, c, b } : null;
  }).filter(Boolean);
  return (
    <section className="weekly" aria-labelledby="weekly-t">
      <h2 id="weekly-t" className="weekly-title">
        {formatWeek(last.from)} → {formatWeek(last.to)}: {rows.length > 0 ? `물어볼 AI가 바뀐 곳 ${rows.length}개` : '내 길잡이는 그대로예요'}
      </h2>
      {rows.length > 0 ? (
        <ul className="weekly-list">
          {rows.map((r) => (
            <li key={r.key}>
              <Link href={`/c/${r.c.key}/`}>{r.c.label}</Link> ({r.b.label}){' '}
              <span className="muted">{aiName(r.before)}</span> → {r.after === 'even' ? <strong>어느 AI든 비슷</strong> : <span className="mark" data-ai={r.after}>{aiName(r.after)}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="small muted" style={{ margin: 0 }}>새 측정에서도 고른 카테고리마다 물어볼 AI가 지난번과 같아요.</p>
      )}
    </section>
  );
}
