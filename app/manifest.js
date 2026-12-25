import { SITE } from '@/lib/site';

export const dynamic = 'force-static';

/** 홈 화면에 추가하면 앱처럼 열린다 */
export default function manifest() {
  return {
    name: SITE.name, short_name: '어느 AI에게', description: SITE.description, lang: 'ko', start_url: '/', display: 'standalone',
    background_color: '#f7f8fa', theme_color: '#f7f8fa',
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }],
  };
}
