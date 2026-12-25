import Link from 'next/link';

export const metadata = { title: '페이지를 찾을 수 없어요', description: '주소가 바뀌었거나 없어진 페이지예요. 홈에서 카페 약속을 숨기거나 카테고리를 둘러보세요.', robots: { index: false } };

export default function NotFound() {
  return (
    <main id="main" className="wrap">
      <div className="empty">
        <h1 className="display me-empty-title">페이지를 찾을 수 없어요</h1>
        <p className="muted">주소가 바뀌었거나 없어진 페이지예요. 카테고리를 둘러보거나 빠른 시작으로 내 길잡이를 만들어 보세요.</p>
        <div className="empty-actions">
          <Link href="/" className="btn">홈으로</Link>
          <Link href="/start/" className="btn btn-ghost">빠른 시작</Link>
        </div>
      </div>
    </main>
  );
}
