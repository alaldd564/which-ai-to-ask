'use client';

import Link from 'next/link';

/** 화면을 그리다 오류가 나면 빈 화면 대신 보여 준다 (저장한 취향은 그대로) */
export default function Error({ reset }) {
  return (
    <main id="main" className="wrap">
      <div className="empty" role="alert">
        <h1 className="display me-empty-title">화면을 보여 드리지 못했어요</h1>
        <p className="muted">
          이 페이지를 그리는 중에 문제가 생겼어요. 고른 취향은 이 브라우저에 그대로 남아 있어요.
          다시 시도해도 안 되면 브라우저를 새로 고치거나 홈에서 다시 시작해 주세요.
        </p>
        <div className="empty-actions">
          <button type="button" className="btn" onClick={() => reset()}>다시 시도</button>
          <Link href="/" className="btn btn-ghost">홈으로</Link>
        </div>
      </div>
    </main>
  );
}
