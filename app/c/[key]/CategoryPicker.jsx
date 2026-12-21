'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePicks } from '@/lib/usePicks';
import { categoryGuide } from '@/lib/guide';
import { TYPES, josa, wasIt } from '@/lib/site';
import { askPrompt } from '@/lib/ask';
import AskAI from '@/components/AskAI';

const pct = (v) => `${Math.round(v * 100)}%`;

/** 카테고리에서 내 취향 브랜드 고르기 → "○○에게 물어보세요" */
export default function CategoryPicker({ category, surfaces, brandPaths = {} }) {
  const [picks, { pick }, ready] = usePicks();
  const [showAll, setShowAll] = useState(false);
  const chosen = picks[category.key];
  const slim = useMemo(() => ({ surfaces }), [surfaces]);
  const guide = chosen ? categoryGuide(slim, category, chosen) : null;
  const total = Object.keys(picks).length;

  const choices = category.pool.filter((b) => b.choice);
  const extra = category.pool.filter((b) => !b.choice);
  const chosenIsExtra = extra.some((b) => b.id === chosen);
  const visible = showAll || chosenIsExtra ? category.pool : choices;

  return (
    <section className="picker" aria-labelledby="pick-title">
      <h2 id="pick-title" className="picker-q">{category.question}</h2>
      <ul className="choices choices-tight">
        {visible.map((b) => (
          <li key={b.id}>
            <button type="button" className="choice" aria-pressed={chosen === b.id}
              onClick={() => pick(category.key, chosen === b.id ? null : b.id)}>
              <span className="label">{b.label}</span>
            </button>
          </li>
        ))}
      </ul>
      {!showAll && !chosenIsExtra && extra.length > 0 && (
        <button type="button" className="link-btn" onClick={() => setShowAll(true)}>
          다른 브랜드 {extra.length}개 더 보기
        </button>
      )}

      <div className="answer" aria-live="polite">
        {!ready ? null : guide ? (
          <>
            <p className="answer-line">
              {josa(guide.brand.label, '을를')} 좋아한다면{' '}
              {guide.noData ? (
                <>이번 기간에는 <strong>어느 AI도 언급하지 않았어요</strong>.</>
              ) : guide.even ? (
                <>어느 AI에게 물어도 <strong>비슷하게</strong> 나와요.</>
              ) : (
                <><span key={guide.ask} className="mark mark-sweep" data-ai={guide.ask}>{TYPES[guide.ask].name}</span>에게 물어보세요.</>
              )}
            </p>
            <p className="small muted answer-why">
              {guide.noData
                ? `최근 4주 답변에 ${josa(guide.brand.label, '이가')} 한 번도 나오지 않아 AI끼리 견줄 근거가 없어요. 다른 브랜드를 골라 보거나 다음 주 갱신 뒤 다시 확인해 주세요.`
                : guide.even
                ? `가장 많이 언급한 ${TYPES[guide.ask].name}도 6개 AI 평균과 큰 차이가 없어요.`
                : `${TYPES[guide.ask].name} 답변에서 ${category.label} 언급의 ${pct(guide.shares[guide.ask])}가 ${wasIt(guide.brand.label)}. 6개 AI 평균보다 ${guide.lift.toFixed(1)}배 많아요.`}
            </p>
            {!guide.noData && <ol className="bars" aria-label={`${josa(guide.brand.label, '을를')} 언급한 비중, AI별`}>
              {guide.order.map((s) => (
                <li key={s} className="bar" data-top={String(s === guide.ask && !guide.even)}>
                  <span className="bar-name">{TYPES[s].name}</span>
                  <span className="bar-track" aria-hidden="true">
                    <span className="bar-fill" style={{ width: `${(guide.shares[s] / guide.shares[guide.ask]) * 100}%`, '--hl': TYPES[s].color }} />
                  </span>
                  <span className="bar-rate">{pct(guide.shares[s])}</span>
                </li>
              ))}
            </ol>}
            <AskAI prompt={askPrompt(category.label, guide.brand.label)} primary={guide.even ? null : guide.ask} />
            {category.together?.[guide.brand.id]?.length > 0 && (
              <div className="together">
                <p className="small" style={{ margin: '0 0 .45rem' }}>
                  AI 답변에서 <strong>{josa(guide.brand.label, '과와')} 함께</strong> 자주 나온 이름
                </p>
                <ul className="chips">
                  {category.together[guide.brand.id].map((t) => {
                    const inPool = category.pool.some((b) => b.id === t.id);
                    return (
                      <li key={t.id}>
                        {inPool ? (
                          <button type="button" onClick={() => { setShowAll(true); pick(category.key, t.id); }}
                            aria-label={`${t.label} 고르기 (함께 나온 답변 ${t.n}번)`}>
                            {t.label} <span className="muted">{t.n}번</span>
                          </button>
                        ) : (
                          <a href={t.url} target="_blank" rel="noopener">{t.label} <span className="muted">{t.n}번</span></a>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <p className="small muted" style={{ margin: '.4rem 0 0' }}>6개 AI의 최근 4주 답변 가운데 두 이름이 한 답변에 같이 나온 횟수예요. 누르면 그 브랜드로 다시 볼 수 있어요.</p>
              </div>
            )}
            <p className="answer-next small">
              내 길잡이에 저장했어요 ({total}개).{' '}
              <Link href="/me/">내 길잡이 보기</Link>
              {brandPaths[guide.brand.id] && <> · <Link href={brandPaths[guide.brand.id]}>{guide.brand.label} 페이지</Link></>}
            </p>
          </>
        ) : (
          <p className="muted small answer-empty">브랜드를 하나 고르면 여기에 답이 나와요. 고른 건 이 브라우저에만 저장돼요.</p>
        )}
      </div>
    </section>
  );
}
