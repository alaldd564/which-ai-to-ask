import Link from 'next/link';
import { notFound } from 'next/navigation';
import data from '@/data/genrank.json';
import SourceNote from '@/components/SourceNote';
import { slimData, topBrandBySurface, poolShares, hasData } from '@/lib/guide';
import { TYPES, CALC_NOTE, formatWindow, josa } from '@/lib/site';
import CategoryPicker from './CategoryPicker';

const slim = slimData(data);
const byKey = Object.fromEntries(slim.categories.map((c) => [c.key, c]));

export const dynamicParams = false;
export function generateStaticParams() {
  return slim.categories.map((c) => ({ key: c.key }));
}

export async function generateMetadata({ params }) {
  const { key } = await params;
  const c = byKey[key];
  if (!c) return {};
  const lead = topBrandBySurface(slim, c).map((t) => `${TYPES[t.surface].short} ${t.brand.label}`).join(', ');
  const title = `${c.label} 추천, 어느 AI에게 물어볼까`;
  const description = `${josa(c.label, "을를")} 물으면 AI마다 자주 꺼내는 이름이 달라요. ${lead}. 내 취향 브랜드를 고르면 어느 AI에게 물어보면 좋을지 알려 드려요. 데이터: GenRank.com`;
  return {
    title,
    description,
    alternates: { canonical: `/c/${key}/` },
    openGraph: { title, description, url: `/c/${key}/`, images: [{ url: `/og/c-${key}.png`, width: 1200, height: 630, alt: title }] },
    twitter: { card: 'summary_large_image', title, description, images: [`/og/c-${key}.png`] },
  };
}

export default async function CategoryPage({ params }) {
  const { key } = await params;
  const c = byKey[key];
  if (!c) notFound();

  const leaders = topBrandBySurface(slim, c);
  const group = slim.groups.find((g) => g.key === c.group);
  const siblings = slim.categories.filter((x) => x.group === c.group && x.key !== c.key);
  // 비교표: 풀 전체, 표면별 언급 수와 그 AI 안에서의 비중
  const sharesBySurface = slim.surfaces.map((_, i) => poolShares(c, i));
  const rowMax = c.pool.map((_, r) => Math.max(...sharesBySurface.map((col) => col[r])));

  return (
    <main id="main" className="wrap cat">
      <p className="crumb small muted">
        <Link href="/#categories">카테고리</Link>{group ? ` · ${group.label}` : ''}
      </p>
      <h1 className="display cat-title">{c.label}</h1>
      <p className="cat-lede">
        &ldquo;{c.label} 추천해 줘&rdquo;라고 물으면 AI마다 먼저 꺼내는 이름이 달라요.
        내가 좋아하는 브랜드를 고르면, 그 브랜드를 가장 자주 언급하는 AI를 알려 드려요.
      </p>

      {!hasData(c) && (
        <p className="notice-inline" role="status">
          이번 기간({formatWindow(c.window) || '최근 4주'})에는 이 카테고리의 AI 답변 데이터가 없어요. 고를 수는 있지만 AI끼리 견줄 근거가 없어서, 다음 주 갱신 뒤 다시 확인해 주세요.
        </p>
      )}
      <CategoryPicker category={c} surfaces={slim.surfaces} />

      <section aria-labelledby="leaders-title">
        <h2 id="leaders-title" className="display section-title">AI마다 가장 자주 꺼낸 이름</h2>
        <ul className="leaders">
          {leaders.map((t) => (
            <li key={t.surface} className="leader">
              <span className="leader-ai">{TYPES[t.surface].name}</span>
              <span className="leader-brand">
                <a href={t.brand.url} target="_blank" rel="noopener" className="mark" data-ai={t.surface}>{t.brand.label}</a>
              </span>
              <span className="leader-n small muted">{t.mentions}회{c.attempts ? ` / ${c.attempts}번 답변` : ''}</span>
            </li>
          ))}
        </ul>
        <p className="small muted">
          최근 4주({formatWindow(c.window)}) 같은 질문들에 대한 답변에서 언급된 횟수예요.{' '}
          <a href={c.url} target="_blank" rel="noopener">GenRank.com {c.name} 순위</a>
        </p>
      </section>

      <section aria-labelledby="table-title">
        <h2 id="table-title" className="display section-title">브랜드별로 펼쳐 보면</h2>
        <p className="small muted">숫자는 언급 횟수예요. 색이 칠해진 칸이 그 브랜드를 가장 큰 비중으로 언급한 AI예요.<span className="scroll-hint"> 표는 옆으로 밀어 볼 수 있어요.</span></p>
        <div className="table-scroll" role="region" aria-labelledby="table-title" tabIndex={0}>
          <table className="cmp">
            <thead>
              <tr>
                <th scope="col">브랜드</th>
                {slim.surfaces.map((s) => <th key={s} scope="col">{TYPES[s].short}</th>)}
              </tr>
            </thead>
            <tbody>
              {c.pool.map((b, r) => (
                <tr key={b.id}>
                  <th scope="row"><a href={b.url} target="_blank" rel="noopener">{b.label}</a></th>
                  {slim.surfaces.map((s, i) => {
                    const top = sharesBySurface[i][r] === rowMax[r];
                    return (
                      <td key={s} data-ai={top ? s : undefined}>
                        {b.m[i]}{top && <span className="sr-only"> (가장 큰 비중)</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {siblings.length > 0 && (
        <section aria-labelledby="more-title">
          <h2 id="more-title" className="display section-title">{group?.label} 더 보기</h2>
          <ul className="chips">
            {siblings.map((x) => <li key={x.key}><Link href={`/c/${x.key}/`}>{x.label}</Link></li>)}
          </ul>
        </section>
      )}

      <SourceNote extra={<p>{CALC_NOTE}</p>} />
    </main>
  );
}
