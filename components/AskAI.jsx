'use client';

import { useState } from 'react';
import { askLink, ASK_SURFACES } from '@/lib/ask';
import { TYPES } from '@/lib/site';

/**
 * 길잡이 다음 행동: 추천받은 AI를 새 탭으로 열어 바로 묻는다.
 * 누를 때마다 질문을 클립보드에 복사해서, 주소로 질문이 안 넘어가는 AI에서도 붙여 넣어 이어 갈 수 있다.
 * @param prompt  AI에게 보낼 질문
 * @param primary 추천 AI 키 (없으면 6개를 같은 크기로)
 * @param compact 목록 안에서 쓰는 작은 모양 (추천 AI 버튼 하나만)
 * @param minimal 질문 문구 없이 버튼만 (홈 질문 카드용, 추천 AI가 없으면 6개 칩)
 */
export default function AskAI({ prompt, primary = null, compact = false, minimal = false }) {
  const [status, setStatus] = useState('');
  const main = primary ? askLink(primary, prompt) : null;
  const others = ASK_SURFACES.filter((s) => s !== primary).map((s) => askLink(s, prompt)).filter(Boolean);
  if (!prompt || (!main && others.length === 0)) return null;

  function onOpen(link) {
    // 새 탭에서 할 일: 안내가 있으면 그것, 없으면 질문이 비었을 때 붙여 넣기
    const next = link.hint ? `${link.hint}.` : '질문이 비어 있으면 붙여 넣으세요.';
    const done = (copied) => setStatus(
      copied
        ? `질문을 복사했어요. 새 탭에서 ${next}`
        : `새 탭을 열었어요. ${link.prefill ? next.replace('붙여 넣으세요', '위 질문을 입력하세요') : '위 질문을 입력창에 입력하세요.'}`,
    );
    try {
      const p = navigator.clipboard?.writeText(prompt);
      if (p) p.then(() => done(true), () => done(false));
      else done(false);
    } catch {
      done(false);
    }
  }

  const label = (l) => `${TYPES[l.surface].name}에서 묻기`;

  if (compact) {
    if (!main) return null;
    return (
      <a href={main.href} target="_blank" rel="noopener noreferrer" className="ask-mini" data-ai={main.surface}
        onClick={() => onOpen(main)} aria-label={`${TYPES[main.surface].name}에서 "${prompt}" 묻기 (새 탭)`}>
        묻기
      </a>
    );
  }

  const status_ = <p className="toast ask-status" role="status" aria-live="polite">{status}</p>;
  const chips = (list) => (
    <ul className="ask-list">
      {list.map((l) => (
        <li key={l.surface}>
          <a href={l.href} target="_blank" rel="noopener noreferrer" className="ask-chip" onClick={() => onOpen(l)}>
            <span className="ask-dot" style={{ '--hl': TYPES[l.surface].color }} aria-hidden="true" />
            {TYPES[l.surface].name}
            <span className="sr-only"> (새 탭)</span>
          </a>
        </li>
      ))}
    </ul>
  );

  if (minimal) {
    return (
      <div className="ask ask-minimal">
        {main ? (
          <a href={main.href} target="_blank" rel="noopener noreferrer" className="btn ask-main" onClick={() => onOpen(main)}>
            <span className="ask-dot" style={{ '--hl': TYPES[main.surface].color }} aria-hidden="true" />
            {label(main)}
            <span className="sr-only"> (새 탭, 질문: {prompt})</span>
          </a>
        ) : chips(others)}
        {status_}
      </div>
    );
  }

  return (
    <div className="ask">
      <p className="ask-q">
        <span className="ask-q-label">이렇게 물어보세요</span>
        <q>{prompt}</q>
      </p>
      {main && (
        <a href={main.href} target="_blank" rel="noopener noreferrer" className="btn ask-main"
          onClick={() => onOpen(main)}>
          <span className="ask-dot" style={{ '--hl': TYPES[main.surface].color }} aria-hidden="true" />
          {label(main)}
          <span className="sr-only"> (새 탭)</span>
        </a>
      )}
      <p className="ask-more-title small muted">{main ? '다른 AI에서도 견줘 보기' : '원하는 AI에서 바로 묻기'}</p>
      {chips(others)}
      {status_}
    </div>
  );
}
