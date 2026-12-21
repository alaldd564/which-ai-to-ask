'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { checkAnswer } from '@/lib/check';
import { TYPES } from '@/lib/site';
import CheckResult from '@/components/CheckResult';

const MAX = 6000;

/** 받은 AI 답 붙여 넣기 → 점검 */
export default function CheckClient({ index, example }) {
  const [text, setText] = useState('');
  const [from, setFrom] = useState('');
  const [cat, setCat] = useState('');
  const [submitted, setSubmitted] = useState(null);
  const [note, setNote] = useState('');
  const outRef = useRef(null);

  const result = useMemo(
    () => (submitted ? checkAnswer(index, submitted.text, { categoryKey: submitted.cat || null, from: submitted.from || null }) : null),
    [index, submitted],
  );

  // 주소의 ?q= 로 답을 넘겨받으면 바로 점검 (공유·데이터 상태 페이지의 재현 링크)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q');
    if (q !== null) { const t = q.slice(0, MAX); setText(t); setSubmitted({ text: t, from: '', cat: '' }); }
  }, []);

  function run(e) {
    e?.preventDefault();
    setSubmitted({ text, from, cat });
    requestAnimationFrame(() => outRef.current?.focus());
  }

  async function paste() {
    try {
      const t = await navigator.clipboard.readText();
      if (t) { setText(t.slice(0, MAX)); setNote('붙여 넣었어요.'); } else setNote('클립보드가 비어 있어요.');
    } catch {
      setNote('붙여넣기 권한이 없어요. 입력칸을 길게 눌러 직접 붙여 넣어 주세요.');
    }
  }

  return (
    <>
      <form className="ck-form" onSubmit={run}>
        <label htmlFor="ck-text" className="ck-label">AI에게 받은 추천 답</label>
        <textarea id="ck-text" className="ck-text" rows={6} maxLength={MAX} value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="예: ChatGPT에게 ‘카페 추천해 줘’라고 물어서 받은 답을 그대로 붙여 넣으세요." />
        <div className="ck-tools">
          <button type="button" className="btn btn-ghost btn-sm" onClick={paste}>클립보드에서 붙여넣기</button>
          <button type="button" className="link-btn" onClick={() => { setText(example); setNote('예시 문장을 넣었어요. 이 서비스가 쓴 문장이에요.'); }}>예시 문장 넣기</button>
          <span className="small muted" aria-live="polite">{note}</span>
        </div>
        <div className="ck-opts">
          <label className="small">답을 준 AI
            <select value={from} onChange={(e) => setFrom(e.target.value)}>
              <option value="">모름</option>
              {index.surfaces.map((s) => <option key={s} value={s}>{TYPES[s].name}</option>)}
            </select>
          </label>
          <label className="small">카테고리
            <select value={cat} onChange={(e) => setCat(e.target.value)}>
              <option value="">자동으로 찾기</option>
              {index.categories.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
            </select>
          </label>
        </div>
        <button type="submit" className="btn">이 답 점검하기</button>
        <p className="small muted">붙여 넣은 글은 이 브라우저 안에서만 읽고, 어디에도 보내거나 저장하지 않아요.</p>
      </form>

      <div ref={outRef} tabIndex={-1} className="ck-out" aria-live="polite">
        {result?.status === 'empty' && <p className="notice-inline" role="status">점검할 답이 비어 있어요. AI에게 받은 답을 붙여 넣어 주세요.</p>}
        {result?.status === 'none' && (
          <div className="notice-inline" role="status">
            <p style={{ margin: 0 }}>
              {result.category ? `‘${result.category.label}’ 브랜드 이름을 찾지 못했어요.` : '아는 브랜드 이름을 찾지 못했어요.'}{' '}
              지금은 GenRank.com이 측정하는 {index.categories.length}개 카테고리의 브랜드만 알아봐요. 카테고리를 직접 고르거나, 브랜드 이름이 들어 있는 답인지 확인해 주세요.
            </p>
            <p className="small" style={{ margin: '.4rem 0 0' }}>
              {index.categories.slice(0, 8).map((c, i) => <span key={c.key}>{i ? ' · ' : ''}<Link href={`/c/${c.key}/`}>{c.label}</Link></span>)} …
            </p>
          </div>
        )}
        {result?.status === 'ok' && <CheckResult result={result} from={submitted.from || null} />}
      </div>
    </>
  );
}
