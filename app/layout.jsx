import { Black_Han_Sans, IBM_Plex_Sans_KR } from 'next/font/google';
import { SITE } from '@/lib/site';
import SiteHeader from '@/components/SiteHeader';
import './globals.css';

const display = Black_Han_Sans({ weight: '400', subsets: ['latin'], preload: false, variable: '--font-display', display: 'swap' });
const body = IBM_Plex_Sans_KR({ weight: ['400', '500', '700'], subsets: ['latin'], preload: false, variable: '--font-body', display: 'swap' });

export const metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.title, template: `%s | ${SITE.name}` },
  description: SITE.description,
  openGraph: { type: 'website', locale: 'ko_KR', siteName: SITE.name, title: SITE.title, description: SITE.description },
  twitter: { card: 'summary_large_image', title: SITE.title, description: SITE.description },
};

export const viewport = { themeColor: '#F7F8FA', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="ko" className={`${display.variable} ${body.variable}`}>
      <body>
        <a className="skip" href="#main">본문으로 건너뛰기</a>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
