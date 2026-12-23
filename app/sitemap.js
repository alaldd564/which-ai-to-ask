import data from '@/data/genrank.json';
import { SITE, TYPE_KEYS } from '@/lib/site';
import { slimData } from '@/lib/guide';
import { listBrands } from '@/lib/brands';
import osm from '@/data/osm-spots.json';
import { SPOTS } from '@/lib/near';
import { meetPlaces } from '@/lib/walk-data';

export const dynamic = 'force-static';

// 색인 대상: 홈, 빠른 시작, 주간 퀴즈, 이번 주 발견, 카테고리 26, AI 프로필 6, 브랜드 261. 내 길잡이(/me)는 사람마다 달라 제외
export default function sitemap() {
  const lastModified = data.fetchedAt ? new Date(data.fetchedAt) : new Date();
  const u = (p) => `${SITE.url}${p}`;
  return [
    { url: u('/'), lastModified, changeFrequency: 'weekly', priority: 1 },
    { url: u('/start/'), lastModified, changeFrequency: 'monthly', priority: 0.6 },
    { url: u('/status/'), lastModified, changeFrequency: 'weekly', priority: 0.3 },
    { url: u('/check/'), lastModified, changeFrequency: 'weekly', priority: 0.95 },
    { url: u('/near/'), lastModified, changeFrequency: 'weekly', priority: 0.95 },
    ...SPOTS.filter((s) => osm.spots[s.key]).map((s) => ({ url: u(`/near/${s.key}/`), lastModified, changeFrequency: 'monthly', priority: 0.7 })),
    ...meetPlaces.map((s) => ({ url: u(`/meet/${s.key}/`), lastModified, changeFrequency: 'weekly', priority: 0.9 })),
    { url: u('/walk/'), lastModified, changeFrequency: 'weekly', priority: 0.95 },
    { url: u('/tour/'), lastModified, changeFrequency: 'weekly', priority: 0.95 },
    ...SPOTS.filter((s) => data.regional?.[s.key]).map((s) => ({ url: u(`/tour/${s.key}/`), lastModified, changeFrequency: 'weekly', priority: 0.75 })),
    { url: u('/play/'), lastModified, changeFrequency: 'weekly', priority: 0.9 },
    { url: u('/findings/'), lastModified, changeFrequency: 'weekly', priority: 0.9 },
    ...data.categories.map((c) => ({ url: u(`/c/${c.key}/`), lastModified, changeFrequency: 'weekly', priority: 0.8 })),
    ...TYPE_KEYS.map((k) => ({ url: u(`/ai/${k}/`), lastModified, changeFrequency: 'weekly', priority: 0.7 })),
    ...listBrands(slimData(data)).map((b) => ({ url: u(`/b/${b.key}/`), lastModified, changeFrequency: 'weekly', priority: 0.6 })),
  ];
}
