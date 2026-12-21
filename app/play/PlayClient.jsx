'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { TYPES, josa } from '@/lib/site';
import { shareText, scoreLine } from '@/lib/quiz';

const KEY = 'which-ai:play:v1';

function load(week, n) {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? 'null');
    if (v?.week === week && Array.isArray(v.picks) && v.picks.length === n) return v.picks;
  } catch {}
  return null;
}
function save(week, picks) {
  try { window.localStorage.setItem(KEY, JSON.stringify({ week, picks })); } catch {}
}

const optLabel = (q, o) => (q.type === 'who' ? TYPES[o.key].name : o.label);

function questionText(q) {
  if (q.type === 'who') return `${josa(q.brand.label, '을를')} 가장 자주 꺼낸 AI는?`;
  return `${TYPES[q.surface].name}에게 ${q.category.label} 추천을 물으면 가장 자주 나오는 이름은?`;
}

function answerText(q) {
  const row = q.rows[q.answer];
  if (q.type === 'who') {
    const ai = TYPES[q.options[q.answer].key].name;
    return `${josa(ai, '은는')} ${q.category.label} 답변 ${q.category.attempts}번 가운데 ${row.n}번 ${josa(q.brand.label, '을를')} 꺼냈어요.`;
  }
  return `${josa(TYPES[q.surface].name, '은는')} ${q.category.label} 답변 ${q.category.attempts}번 가운데 ${row.n}번 ${josa(row.label, '을를')} 꺼냈어요.`;
}

function Evidence({ q }) {
  const max = Math.max(1, ...q.rows.map((r) => r.n));
  return (
    <ol className="fx-rows" aria-label="AI 답변 속 언급 횟수">
      {q.rows.map((r, i) => (
        <li key={r.key} className="fx-row" data-answer={i === q.answer ? 'true' : undefined}>
          <span className="fx-label">{q.type === 'who' ? TYPES[r.ai].name : r.label}</span>
          <span className="fx-track" aria-hidden="true">
            <span className="fx-fill" style={{ width: `${(r.n / max) * 100}%`, '--hl': TYPES[r.ai].color }} />
          </span>
          <span className="fx-value">{r.n}번</span>
        </li>
      ))}
    </ol>
  );
}

export default function PlayClient({ quiz, week, weekLabel, windowLabel, url }) {
  const n = quiz.length;
  const [picks, setPicks] = useState(() => Array(n).fill(null));
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState('');
  const headRef = useRef(null);
  const moved = useRef(false); // 사용자가 넘겼을 때만 제목으로 초점 이동 (저장된 기록 복원 때는 아님)

  // 이번 주에 이미 푼 기록이 있으면 이어서 (다 풀었으면 결과부터)
  useEffect(() => {
    const saved = load(week, n);
    if (!saved) return;
    setPicks(saved);
    const next = saved.findIndex((p) => p === null);
    setStep(next < 0 ? n : next);
  }, [week, n]);

  useEffect(() => { if (moved.current) headRef.current?.focus(); }, [step]);
  const go = (i) => { moved.current = true; setStep(i); };

  const done = step >= n;
  const results = quiz.map((q, i) => picks[i] === q.answer);
  const score = results.filter(Boolean).length;

  function choose(i) {
    if (picks[step] !== null) return;
    const next = picks.map((p, j) => (j === step ? i : p));
    setPicks(next);
    save(week, next);
  }

  function restart() {
    const empty = Array(n).fill(null);
    setPicks(empty); save(week, empty); go(0); setStatus('');
  }

  async function share() {
    const text = shareText({ week, weekLabel, results, url });
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text);
      setStatus('결과를 복사했어요. 원하는 곳에 붙여 넣으세요.');
    } catch (e) {
      if (e?.name !== 'AbortError') setStatus('복사하지 못했어요. 아래 결과를 길게 눌러 복사해 주세요.');
    }
  }

  if (done) {
    return (
      <>
        <p className="crumb small muted">{weekLabel} 측정 · 매주 월요일 새 문제</p>
        <h1 className="display cat-title" tabIndex={-1} ref={headRef}>{n}문제 중 {score}개 맞혔어요</h1>
        <p className="cat-lede">{scoreLine(score, n)}</p>
        <div className="play-card">
          <p className="play-grid" aria-label={`맞힘 ${score}개, 틀림 ${n - score}개`}>{results.map((r) => (r ? '🟩' : '🟥')).join('')}</p>
          <p className="small muted" style={{ margin: 0 }}>이 답은 어느 AI가 했을까? {weekLabel}</p>
        </div>
        <div className="test-nav">
          <button type="button" className="btn btn-ghost" onClick={restart}>다시 풀기</button>
          <button type="button" className="btn" onClick={share}>결과 공유하기</button>
        </div>
        <p className="toast" role="status" aria-live="polite">{status}</p>

        <h2 className="display section-title">정답과 근거</h2>
        <ol className="play-recap">
          {quiz.map((q, i) => (
            <li key={q.id}>
              <p className="play-recap-q"><span aria-hidden="true">{results[i] ? '🟩' : '🟥'}</span> <span className="muted small">{q.category.label}</span><br />{questionText(q)}</p>
              <p className="small" style={{ margin: '.2rem 0 .4rem' }}>
                정답 <strong className="mark" data-ai={q.type === 'who' ? q.options[q.answer].key : q.surface}>{optLabel(q, q.options[q.answer])}</strong>
                {picks[i] !== null && !results[i] && <span className="muted"> · 내 답 {optLabel(q, q.options[picks[i]])}</span>}
              </p>
              <p className="small muted" style={{ margin: 0 }}>{answerText(q)}</p>
              <p className="small" style={{ margin: '.3rem 0 0' }}>
                <Link href={`/c/${q.category.key}/`}>{q.category.label}에서 내가 물어볼 AI 찾기</Link>
              </p>
            </li>
          ))}
        </ol>
        <p className="small muted">새 측정이 들어오는 다음 주 월요일에 문제가 바뀌어요. 최근 4주({windowLabel}) 답변 기준.</p>
      </>
    );
  }

  const q = quiz[step];
  const picked = picks[step];
  const answered = picked !== null;
  const correct = picked === q.answer;
  const answerUrl = q.type === 'who' ? q.brand.url : q.options[q.answer].url;
  const answerName = q.type === 'who' ? q.brand.label : q.options[q.answer].label;

  return (
    <>
      <div className="test-head">
        <span>이 답은 어느 AI가 했을까? · {weekLabel}</span>
        <span aria-live="polite">{step + 1} / {n}</span>
      </div>
      <div className="progress" style={{ '--n': n }} aria-hidden="true">
        {quiz.map((x, i) => <span key={x.id} data-done={String(i < step)} data-current={String(i === step)} />)}
      </div>

      <p className="muted small" style={{ margin: 0 }}>{q.category.label} · 최근 4주 같은 질문에 대한 답변 {q.category.attempts}번 · <a href={q.category.url} target="_blank" rel="noopener">GenRank.com</a></p>
      <h1 className="display test-q" tabIndex={-1} ref={headRef}>{questionText(q)}</h1>

      <ul className={`choices${q.type === 'who' ? ' play-ai' : ''}`}>
        {q.options.map((o, i) => {
          const state = !answered ? undefined : i === q.answer ? 'correct' : i === picked ? 'wrong' : 'other';
          return (
            <li key={o.key}>
              <button type="button" className="choice" data-state={state} aria-pressed={picked === i} disabled={answered && picked !== i && i !== q.answer} onClick={() => choose(i)}>
                {q.type === 'who' && <span className="ask-dot" style={{ '--hl': TYPES[o.key].color }} aria-hidden="true" />}
                <span className="label">{optLabel(q, o)}</span>
                {state === 'correct' && <span className="play-tag">정답</span>}
                {state === 'wrong' && <span className="play-tag">내 답</span>}
              </button>
            </li>
          );
        })}
      </ul>

      {answered && (
        <section className="play-reveal" aria-live="polite">
          <p className="play-verdict">{correct ? '맞았어요!' : `아쉬워요. 정답은 ${optLabel(q, q.options[q.answer])}.`}</p>
          <p style={{ margin: '0 0 .9rem' }}>{answerText(q)}</p>
          <Evidence q={q} />
          <ul className="fx-links">
            <li><a href={q.category.url} target="_blank" rel="noopener">GenRank.com {q.category.label} 순위</a></li>
            {answerUrl && <li><a href={answerUrl} target="_blank" rel="noopener">GenRank.com {answerName}</a></li>}
          </ul>
        </section>
      )}

      <div className="test-nav">
        <button type="button" className="btn" onClick={() => go(step + 1)} disabled={!answered}>
          {step === n - 1 ? '결과 보기' : '다음 문제'}
        </button>
      </div>
      <p className="small muted" style={{ marginTop: '1rem' }}>
        정답은 GenRank.com이 이번 주 측정한 AI 답변 속 언급 횟수로 정해요. 많이 언급됐다고 더 좋은 브랜드라는 뜻은 아니에요.
      </p>
    </>
  );
}
