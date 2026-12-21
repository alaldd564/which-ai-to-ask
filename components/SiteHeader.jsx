'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { usePicks } from '@/lib/usePicks';
import { SITE } from '@/lib/site';

/** 모든 페이지 상단: 서비스 이름, 카테고리, 내 길잡이(고른 수) */
export default function SiteHeader() {
  const path = usePathname();
  const [picks, , ready] = usePicks();
  const n = ready ? Object.keys(picks).length : 0;
  const here = (p) => (path === p || path?.startsWith(p) ? 'page' : undefined);
  return (
    <header className="site-head">
      <Link href="/" className="site-name">{SITE.name}</Link>
      <nav aria-label="주요 메뉴" className="site-nav">
        <Link href="/#categories" className="nav-cat">카테고리</Link>
        <Link href="/near/" aria-current={here('/near')}>내 주변</Link>
        <Link href="/tour/" aria-current={here('/tour')}>투어</Link>
        <Link href="/check/" aria-current={here('/check')}>답 점검</Link>
        <Link href="/play/" aria-current={here('/play')}>퀴즈</Link>
        <Link href="/findings/" aria-current={here('/findings')} className="nav-extra">발견</Link>
        <Link href="/me/" aria-current={here('/me')}>
          내 길잡이{n > 0 && <span className="site-count" aria-label={`${n}개 고름`}>{n}</span>}
        </Link>
      </nav>
    </header>
  );
}
