import { Black_Han_Sans, IBM_Plex_Sans_KR } from 'next/font/google';
import { SITE } from '@/lib/site';
import SiteHeader from '@/components/SiteHeader';
import DataNotice from '@/components/DataNotice';
import data from '@/data/genrank.json';
import status from '@/data/status.json';
import './globals.css';

const display = Black_Han_Sans({ weight: '400', subsets: ['latin'], preload: false, variable: '--font-display', display: 'swap' });
const body = IBM_Plex_Sans_KR({ weight: ['400', '500', '700'], subsets: ['latin'], preload: false, variable: '--font-body', display: 'swap' });

const OG_HOME = [{ url: '/og/home.png', width: 1200, height: 630, alt: '같은 질문에도 AI마다 답이 달라요' }];

export const metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.title, template: `%s | ${SITE.name}` },
  description: SITE.description,
  openGraph: { type: 'website', locale: 'ko_KR', siteName: SITE.name, title: SITE.title, description: SITE.description, images: OG_HOME },
  twitter: { card: 'summary_large_image', title: SITE.title, description: SITE.description, images: OG_HOME },
};

export const viewport = { themeColor: '#F7F8FA', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="ko" className={`${display.variable} ${body.variable}`}>
      <body>
        <a className="skip" href="#main">본문으로 건너뛰기</a>
        <SiteHeader />
        <DataNotice week={data.week} status={status} />
        {children}
      </body>
    </html>
  );
}
