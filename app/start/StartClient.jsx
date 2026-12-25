'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePicks } from '@/lib/usePicks';

export default function StartClient({ categories, children }) {
  const router = useRouter();
  const [saved, { merge }] = usePicks();
  const [step, setStep] = useState(0);
  const [picks, setPicks] = useState({});
  // 이미 저장된 취향이 있으면 미리 선택해 둔다 (다시 할 때 바꾸기 쉽게)
  useEffect(() => {
    setPicks((p) => (Object.keys(p).length ? p : Object.fromEntries(categories.filter((c) => c.brands.some((b) => b.id === saved[c.key])).map((c) => [c.key, saved[c.key]]))));
  }, [saved, categories]);
  const headingRef = useRef(null);
  const n = categories.length;
  const cat = categories[step];
  const chosen = picks[cat.key];
  const isLast = step === n - 1;

  // 질문이 바뀌면 제목으로 초점 이동 (스크린리더·키보드 사용자)
  useEffect(() => { if (step > 0) headingRef.current?.focus(); }, [step]);

  function choose(id) {
    setPicks((p) => ({ ...p, [cat.key]: id }));
  }

  function next() {
    if (!chosen) return;
    if (!isLast) { setStep(step + 1); return; }
    merge(picks);
    router.push('/me/');
  }

  return (
    <main id="main" className="wrap">
      <div className="test-head">
        <Link href="/" className="muted">처음으로</Link>
        <span aria-live="polite">{step + 1} / {n}</span>
      </div>
      <div className="progress" style={{ '--n': n }} aria-hidden="true">
        {categories.map((c, i) => (
          <span key={c.key} data-done={String(i < step)} data-current={String(i === step)} />
        ))}
      </div>

      <p className="muted small" style={{ margin: 0 }}>{cat.label} · <a href={cat.url} target="_blank" rel="noopener">GenRank.com 순위</a></p>
      <h1 className="display test-q" tabIndex={-1} ref={headingRef}>{cat.question}</h1>

      <ul className="choices">
        {cat.brands.map((b) => (
          <li key={b.id}>
            <button type="button" className="choice" aria-pressed={chosen === b.id} onClick={() => choose(b.id)}>
              <span className="label">{b.label}</span>
            </button>
          </li>
        ))}
      </ul>

      <div className="test-nav">
        <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)} disabled={step === 0}>이전</button>
        <button type="button" className="btn" onClick={next} disabled={!chosen}>
          {isLast ? '내 길잡이 보기' : '다음'}
        </button>
      </div>
      <p className="small muted" style={{ marginTop: '1rem' }}>
        딱 맞는 답이 없으면 가장 가까운 것을 골라 주세요. 다른 브랜드는 카테고리 페이지에서 고를 수 있어요.
      </p>
      {children}
    </main>
  );
}
