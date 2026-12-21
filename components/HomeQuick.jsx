'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePicks } from '@/lib/usePicks';
import { categoryGuide } from '@/lib/guide';
import { askPrompt } from '@/lib/ask';
import { TYPES, josa, wasIt } from '@/lib/site';
import AskAI from '@/components/AskAI';

/**
 * 홈 첫 화면: 설명을 읽지 않아도 바로 고르고 답을 받는 질문 카드.
 * 빠른 시작 카테고리를 하나씩 보여 주고, 고르는 즉시 "○○에게 물어보세요"와 바로 묻기 버튼을 낸다.
 * 고른 것은 내 길잡이에 그대로 저장된다.
 */
export default function HomeQuick({ categories, surfaces }) {
  const [picks, { pick }, ready] = usePicks();
  const slim = useMemo(() => ({ surfaces }), [surfaces]);
  const [idx, setIdx] = useState(0);
  const started = useRef(false);
  const qRef = useRef(null);

  // 처음 열 때: 아직 안 고른 첫 카테고리부터
  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    const first = categories.findIndex((c) => !picks[c.key]);
    setIdx(first < 0 ? 0 : first);
  }, [ready, picks, categories]);

  const n = categories.length;
  const c = categories[idx];
  const chosen = picks[c.key];
  const guide = chosen ? categoryGuide(slim, c, chosen) : null;
  const done = categories.filter((x) => picks[x.key]).length;
  const choices = c.pool.filter((b) => b.choice);

  function go(step) {
    setIdx((i) => (i + step + n) % n);
    requestAnimationFrame(() => qRef.current?.focus());
  }

  return (
    <section className="hq" aria-labelledby="hq-q">
      <div className="hq-head small">
        <span><span className="hq-cat">{c.label}</span> · <a href={c.url} target="_blank" rel="noopener">GenRank.com 순위</a></span>
        <span aria-live="polite">{idx + 1} / {n}{done > 0 ? ` · ${done}개 고름` : ''}</span>
      </div>
      <h2 id="hq-q" className="hq-q" tabIndex={-1} ref={qRef}>{c.question}</h2>
      <ul className="hq-choices">
        {choices.map((b) => (
          <li key={b.id}>
            <button type="button" className="hq-choice" aria-pressed={chosen === b.id}
              onClick={() => pick(c.key, chosen === b.id ? null : b.id)}>
              {b.label}
            </button>
          </li>
        ))}
      </ul>

      <div className="hq-answer" aria-live="polite">
        {guide ? (
          <>
            <p className="hq-line">
              {guide.noData ? (
                <>이번 기간에는 어느 AI도 {josa(guide.brand.label, '을를')} 언급하지 않았어요. 다른 브랜드를 골라 보세요.</>
              ) : guide.even ? (
                <>{josa(guide.brand.label, '을를')} 좋아한다면 어느 AI에게 물어도 <strong>비슷하게</strong> 나와요.</>
              ) : (
                <>{josa(guide.brand.label, '을를')} 좋아한다면{' '}
                  <span key={guide.ask} className="mark mark-sweep" data-ai={guide.ask}>{TYPES[guide.ask].name}</span>에게 물어보세요.</>
              )}
            </p>
            {!guide.even && (
              <p className="small muted hq-why">
                {TYPES[guide.ask].name} 답변에서 {c.label} 언급의 {Math.round(guide.shares[guide.ask] * 100)}%가 {wasIt(guide.brand.label)}.
                6개 AI 평균의 {guide.lift.toFixed(1)}배예요. <Link href={`/c/${c.key}/`}>자세히</Link>
              </p>
            )}
            {!guide.noData && <AskAI minimal prompt={askPrompt(c.label, guide.brand.label)} primary={guide.even ? null : guide.ask} />}
          </>
        ) : (
          <p className="small muted hq-empty">하나를 누르면 바로 답이 나와요. 로그인 없이 이 브라우저에만 저장돼요.</p>
        )}
      </div>

      <div className="hq-nav">
        <button type="button" className="btn btn-ghost btn-small" onClick={() => go(-1)} aria-label="이전 질문">이전</button>
        <button type="button" className="btn btn-small" onClick={() => go(1)}>다음 질문</button>
        {done > 0 && <Link href="/me/" className="hq-me small">내 길잡이 보기 ({done}개)</Link>}
      </div>
    </section>
  );
}
