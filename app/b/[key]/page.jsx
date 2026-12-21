import Link from 'next/link';
import { notFound } from 'next/navigation';
import data from '@/data/genrank.json';
import SourceNote from '@/components/SourceNote';
import AskAI from '@/components/AskAI';
import { slimData } from '@/lib/guide';
import { listBrands, brandPathMap } from '@/lib/brands';
import { askPrompt } from '@/lib/ask';
import { TYPES, SITE, formatWindow, formatWeek, josa, wasIt } from '@/lib/site';

const slim = slimData(data);
const brands = listBrands(slim);
const byKey = Object.fromEntries(brands.map((b) => [b.key, b]));
const paths = brandPathMap(brands);
const pct = (v) => `${Math.round(v * 100)}%`;

export const dynamicParams = false;
export function generateStaticParams() {
  return brands.map((b) => ({ key: b.key }));
}

function verdict(b, g) {
  if (g.noData) return `이번 기간에는 어느 AI도 ${josa(b.label, '을를')} 언급하지 않았어요`;
  if (g.even) return `${josa(b.label, '을를')} 좋아한다면 어느 AI에게 물어도 비슷해요`;
  return `${josa(b.label, '을를')} 좋아한다면 ${TYPES[g.ask].name}에게 물어보세요`;
}

export async function generateMetadata({ params }) {
  const { key } = await params;
  const b = byKey[key];
  if (!b) return {};
  const e = b.entries[0];
  const title = `${josa(b.label, "을를")} 좋아한다면 어느 AI에게 물어볼까`;
  const description = `${verdict(b, e.guide)}. ${e.category.label} 질문에 대한 AI 6곳의 최근 4주 답변에서 ${josa(b.label, '이가')} 차지한 비중을 견줬어요. 데이터: GenRank.com`;
  const og = `/og/b-${key}.png`;
  return {
    title,
    description,
    alternates: { canonical: `/b/${key}/` },
    openGraph: { title, description, url: `/b/${key}/`, images: [{ url: og, width: 1200, height: 630, alt: title }] },
    twitter: { card: 'summary_large_image', title, description, images: [og] },
  };
}

export default async function BrandPage({ params }) {
  const { key } = await params;
  const b = byKey[key];
  if (!b) notFound();
  const first = b.entries[0];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: `${josa(b.label, "을를")} 좋아한다면 어느 AI에게 물어볼까`,
    url: `${SITE.url}/b/${key}/`,
    inLanguage: 'ko-KR',
    about: { '@type': 'Brand', name: b.label, sameAs: b.url },
    isBasedOn: b.url,
  };

  return (
    <main id="main" className="wrap cat brand">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <p className="crumb small muted">
        <Link href="/#categories">카테고리</Link>
        {b.entries.map((e) => <span key={e.category.key}> · <Link href={`/c/${e.category.key}/`}>{e.category.label}</Link></span>)}
      </p>
      <h1 className="display cat-title">{b.label}</h1>
      <p className="small muted">
        데이터: <a href={b.url} target="_blank" rel="noopener">GenRank.com {b.label} 브랜드 페이지</a> · {formatWeek(slim.week)} 측정
      </p>

      {b.entries.map(({ category: c, guide: g }) => {
        const together = c.together?.[b.id] ?? [];
        const others = c.pool.filter((x) => x.id !== b.id);
        return (
          <section key={c.key} className="brand-entry" aria-labelledby={`v-${c.key}`}>
            <h2 id={`v-${c.key}`} className="answer-line brand-verdict">
              {g.noData || g.even ? verdict(b, g) : (
                <>{josa(b.label, '을를')} 좋아한다면 <span className="mark" data-ai={g.ask}>{TYPES[g.ask].name}</span>에게 물어보세요</>
              )}
            </h2>
            <p className="small muted">
              {g.noData
                ? `최근 4주 ${c.label} 질문 답변에 ${josa(b.label, '이가')} 한 번도 나오지 않았어요. 다음 주 갱신 뒤 다시 확인해 주세요.`
                : g.even
                ? `가장 많이 언급한 ${TYPES[g.ask].name}도 6개 AI 평균과 큰 차이가 없어요.`
                : `${TYPES[g.ask].name} 답변에서 ${c.label} 언급의 ${pct(g.shares[g.ask])}가 ${wasIt(b.label)}. 6개 AI 평균보다 ${g.lift.toFixed(1)}배 많아요.`}
            </p>
            {!g.noData && (
              <ol className="bars" aria-label={`${josa(b.label, '을를')} 언급한 비중과 횟수, AI별`}>
                {g.order.map((s) => {
                  const i = slim.surfaces.indexOf(s);
                  return (
                    <li key={s} className="bar" data-top={String(s === g.ask && !g.even)}>
                      <span className="bar-name">{TYPES[s].name}</span>
                      <span className="bar-track" aria-hidden="true">
                        <span className="bar-fill" style={{ width: `${(g.shares[s] / g.shares[g.ask]) * 100}%`, '--hl': TYPES[s].color }} />
                      </span>
                      <span className="bar-rate">{pct(g.shares[s])} <span className="muted small">{g.brand.m[i]}번</span></span>
                    </li>
                  );
                })}
              </ol>
            )}
            <p className="small muted">
              퍼센트는 그 AI의 {c.label} 언급 가운데 {b.label}의 비중, 횟수는 최근 4주({formatWindow(c.window)}) 언급 수예요.{' '}
              <a href={c.url} target="_blank" rel="noopener">GenRank.com {c.name} 순위</a>
            </p>
            {!g.noData && <AskAI prompt={askPrompt(c.label, b.label)} primary={g.even ? null : g.ask} />}

            {together.length > 0 && (
              <div className="together">
                <p className="small" style={{ margin: '0 0 .45rem' }}>AI 답변에서 <strong>{josa(b.label, '과와')} 함께</strong> 자주 나온 이름</p>
                <ul className="chips">
                  {together.map((t) => (
                    <li key={t.id}>
                      {paths[t.id]
                        ? <Link href={paths[t.id]}>{t.label} <span className="muted">{t.n}번</span></Link>
                        : <a href={t.url} target="_blank" rel="noopener">{t.label} <span className="muted">{t.n}번</span></a>}
                    </li>
                  ))}
                </ul>
                <p className="small muted" style={{ margin: '.4rem 0 0' }}>6개 AI의 최근 4주 답변 가운데 두 이름이 한 답변에 같이 나온 횟수예요.</p>
              </div>
            )}

            <h3 className="brand-others-title">{c.label}의 다른 브랜드</h3>
            <ul className="chips">
              {others.map((x) => <li key={x.id}><Link href={paths[x.id]}>{x.label}</Link></li>)}
            </ul>
            <p className="small"><Link href={`/c/${c.key}/`}>{c.label}에서 내 취향 고르기</Link></p>
          </section>
        );
      })}

      <SourceNote />
    </main>
  );
}
