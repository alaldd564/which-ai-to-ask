import Link from 'next/link';
import { notFound } from 'next/navigation';
import data from '@/data/genrank.json';
import SourceNote from '@/components/SourceNote';
import { TYPES, TYPE_KEYS, CALC_NOTE, formatWindow, josa } from '@/lib/site';
import { categoryShares } from '@/lib/score';

export const dynamicParams = false;

export function generateStaticParams() {
  return TYPE_KEYS.map((key) => ({ key }));
}

export async function generateMetadata({ params }) {
  const { key } = await params;
  const t = TYPES[key];
  if (!t) return {};
  const title = `${t.name}형: ${t.nickname}`;
  const description = `${t.summary}. ${josa(t.name, "이가")} 카페·라면·OTT·여행지 등에서 가장 자주 언급한 브랜드와 함께 확인해 보세요. 데이터: GenRank.com`;
  return {
    title,
    description,
    alternates: { canonical: `/type/${key}/` },
    openGraph: { title, description, url: `/type/${key}/` },
    twitter: { title, description },
  };
}

// 결과 화면의 "가장 자주 언급한 AI"와 같은 기준: 보기 브랜드마다 6개 AI 중 언급 비중이 가장 큰 AI를 찾고,
// 그 AI가 이 유형인 브랜드만 모은다 (α=1 평활, 동점이면 모두 포함)
function favorites(key) {
  const out = [];
  for (const c of data.categories) {
    const shares = Object.fromEntries(data.surfaces.map((s) => [s.key, categoryShares(c, s.key) ?? {}]));
    for (const b of c.brands) {
      const vals = data.surfaces.map((s) => shares[s.key][b.id] ?? 0);
      const best = Math.max(...vals);
      const mine = shares[key]?.[b.id] ?? 0;
      if (mine > 0 && best - mine <= 1e-9) {
        const avg = vals.reduce((a, v) => a + v, 0) / vals.length;
        out.push({ cat: c, brand: b, share: Math.round(mine * 100), avg: Math.round(avg * 100) });
      }
    }
  }
  return out;
}

export default async function TypePage({ params }) {
  const { key } = await params;
  const t = TYPES[key];
  if (!t) notFound();
  const favs = favorites(key);

  return (
    <main id="main" className="wrap">
      <Link href="/" className="small muted">AI 성향 테스트</Link>

      <header className="type-hero">
        <h1 className="display type-name">
          <span className="mark" data-ai={key}>{t.name}</span>형
        </h1>
        <p className="card-nick">{t.nickname}</p>
        <p className="muted" style={{ margin: 0 }}>{t.summary}</p>
      </header>

      <ul className="type-traits">
        {t.traits.map((x) => <li key={x}>{x}</li>)}
      </ul>

      <Link href="/test/" className="btn">나도 {t.name}형일까? 테스트하기</Link>

      <h2 className="display section-title">{josa(t.name, '이가')} 유독 자주 언급한 보기</h2>
      <p className="small muted" style={{ marginTop: '-.5rem' }}>
        테스트 보기 브랜드 가운데, 6개 AI 중 {t.name} 답변에서 언급 비중이 가장 큰 것들이에요. 언급 비중은 같은 카테고리 보기들의 언급 합 대비예요({formatWindow(data.categories[0]?.window)}).
      </p>
      <ul className="picks">
        {favs.map(({ cat, brand, share, avg }) => (
          <li key={brand.id} className="pick">
            <div className="pick-row">
              <a className="pick-brand" href={brand.url} target="_blank" rel="noopener">{brand.label}</a>
              <a className="pick-cat" href={cat.url} target="_blank" rel="noopener">{cat.label} 순위 보기</a>
            </div>
            <p className="pick-who muted">{t.name} {share}%, 6개 AI 평균 {avg}%</p>
          </li>
        ))}
      </ul>

      <h2 className="display section-title">다른 유형</h2>
      <ul className="type-others">
        {TYPE_KEYS.filter((k) => k !== key).map((k) => (
          <li key={k}><Link href={`/type/${k}/`}>{TYPES[k].name}형</Link></li>
        ))}
      </ul>

      <SourceNote extra={<p>{CALC_NOTE}</p>} />
    </main>
  );
}
