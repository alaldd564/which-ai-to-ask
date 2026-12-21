import Link from 'next/link';
import { listBrands, brandPathMap } from '@/lib/brands';
import { notFound } from 'next/navigation';
import data from '@/data/genrank.json';
import SourceNote from '@/components/SourceNote';
import { slimData, surfaceFavorites, categoryGuide } from '@/lib/guide';
import { TYPES, TYPE_KEYS, CALC_NOTE, josa } from '@/lib/site';

const slim = slimData(data);
const brandPaths = brandPathMap(listBrands(slim));
const pct = (v) => `${Math.round(v * 100)}%`;

export const dynamicParams = false;
export function generateStaticParams() {
  return TYPE_KEYS.map((key) => ({ key }));
}

/** 이 AI 에게 물어보라고 안내되는 카테고리 수 (선택지 기준) */
function askCount(key) {
  let n = 0;
  let total = 0;
  for (const c of slim.categories) for (const b of c.pool.filter((x) => x.choice)) {
    const g = categoryGuide(slim, c, b.id);
    total++;
    if (!g.even && g.ask === key) n++;
  }
  return { n, total };
}

export async function generateMetadata({ params }) {
  const { key } = await params;
  const t = TYPES[key];
  if (!t) return {};
  const fav = surfaceFavorites(slim, key, { choicesOnly: true }).slice(0, 3).map((f) => `${f.category.label} ${f.brand.label}`).join(', ');
  const title = `${t.name}에게 물으면 자주 나오는 브랜드`;
  const description = `${josa(t.name, '은는')} 다른 AI보다 ${fav} 같은 이름을 유독 자주 꺼내요. 26개 카테고리에서 ${t.name} 답변의 특징을 GenRank.com 데이터로 정리했어요.`;
  return {
    title, description,
    alternates: { canonical: `/ai/${key}/` },
    openGraph: { title, description, url: `/ai/${key}/`, images: [{ url: `/og/ai-${key}.png`, width: 1200, height: 630, alt: title }] },
    twitter: { card: 'summary_large_image', title, description, images: [`/og/ai-${key}.png`] },
  };
}

export default async function AiPage({ params }) {
  const { key } = await params;
  const t = TYPES[key];
  if (!t) notFound();
  const favs = surfaceFavorites(slim, key, { choicesOnly: true });
  const { n, total } = askCount(key);

  return (
    <main id="main" className="wrap ai">
      <p className="crumb small muted"><Link href="/#ai">AI 프로필</Link></p>
      <h1 className="display ai-title"><span className="mark" data-ai={key}>{t.name}</span></h1>
      <p className="ai-lede">
        {slim.categories.length}개 카테고리의 보기 브랜드 {total}개 중 <strong>{n}개</strong>는
        {' '}{josa(t.name, '이가')} 가장 큰 비중으로 언급했어요. 그 브랜드를 좋아한다면 {t.name}에게 먼저 물어보세요.
      </p>

      <section aria-labelledby="fav-title">
        <h2 id="fav-title" className="display section-title">{josa(t.name, '이가')} 유독 자주 꺼내는 이름</h2>
        <p className="small muted">카테고리마다, 6개 AI 평균보다 {t.name} 답변에서 비중이 가장 크게 높은 보기 브랜드예요.</p>
        <ul className="fav-list">
          {favs.map((f) => (
            <li key={f.category.key} className="fav">
              <Link href={`/c/${f.category.key}/`} className="fav-cat">{f.category.label}</Link>
              <Link href={brandPaths[f.brand.id]} className="fav-brand">{f.brand.label}</Link>
              <span className="fav-num small muted">
                {pct(f.share)} · 평균 {pct(f.mean)} · <strong>{f.lift.toFixed(1)}배</strong> · <a href={f.brand.url} target="_blank" rel="noopener">GenRank</a>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="mood-title">
        <h2 id="mood-title" className="display section-title">{josa(t.name, "과와")} 잘 맞는 취향이라면</h2>
        <p className="ai-nick">{t.nickname}</p>
        <p className="muted">{t.summary}</p>
        <ul className="type-traits">{t.traits.map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="small muted">재미로 붙인 별명이에요. 데이터와는 관계없어요.</p>
        <Link href="/start/" className="btn ai-cta">내 취향은 어느 AI와 맞을까</Link>
      </section>

      <section aria-labelledby="others-title">
        <h2 id="others-title" className="display section-title">다른 AI</h2>
        <ul className="chips">
          {TYPE_KEYS.filter((k) => k !== key).map((k) => (
            <li key={k}><Link href={`/ai/${k}/`}>{TYPES[k].name}</Link></li>
          ))}
        </ul>
      </section>

      <SourceNote extra={<p>{CALC_NOTE}</p>} />
    </main>
  );
}
