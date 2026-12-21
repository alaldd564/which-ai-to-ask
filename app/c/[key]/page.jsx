import Link from 'next/link';
import { notFound } from 'next/navigation';
import data from '@/data/genrank.json';
import SourceNote from '@/components/SourceNote';
import { slimData, topBrandBySurface, poolShares, hasData, categoryGuide } from '@/lib/guide';
import { askPrompt } from '@/lib/ask';
import AskAI from '@/components/AskAI';
import { sourceSummary, typeName } from '@/lib/sources';
import { TYPES, CALC_NOTE, formatWindow, josa } from '@/lib/site';
import CategoryPicker from './CategoryPicker';
import { listBrands, brandPathMap } from '@/lib/brands';

const slim = slimData(data);
const byKey = Object.fromEntries(slim.categories.map((c) => [c.key, c]));
const brandPaths = brandPathMap(listBrands(slim));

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
  // 브랜드마다 물어볼 AI (정적 생성: 누르지 않아도 HTML에 결과가 들어 있음)
  const answers = c.pool.map((b) => ({ b, g: categoryGuide(slim, c, b.id) })).filter((x) => x.g);
  const answerRow = ({ b, g }) => (
    <li key={b.id} className="ans">
      <span className="ans-brand"><Link href={brandPaths[b.id]}>{b.label}</Link> <a href={b.url} target="_blank" rel="noopener" className="ans-src">GenRank</a></span>
      <span className="ans-ai">
        {g.noData ? <span className="muted">이번 기간 언급 없음</span>
          : g.even ? <span className="muted">어느 AI든 비슷</span>
          : <><span className="mark" data-ai={g.ask}>{TYPES[g.ask].name}</span><span className="small muted"> {Math.round(g.shares[g.ask] * 100)}%</span></>}
      </span>
      {!g.even && <AskAI compact prompt={askPrompt(c.label, b.label)} primary={g.ask} />}
    </li>
  );
  const src = sourceSummary(c);
  const picks = answers.filter((x) => x.b.choice);
  const rest = answers.filter((x) => !x.b.choice);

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
      <p className="small muted">데이터: <a href={c.url} target="_blank" rel="noopener">GenRank.com {c.name} 순위</a> · {formatWindow(c.window)}</p>

      {!hasData(c) && (
        <p className="notice-inline" role="status">
          이번 기간({formatWindow(c.window) || '최근 4주'})에는 이 카테고리의 AI 답변 데이터가 없어요. 고를 수는 있지만 AI끼리 견줄 근거가 없어서, 다음 주 갱신 뒤 다시 확인해 주세요.
        </p>
      )}
      <CategoryPicker category={c} surfaces={slim.surfaces} brandPaths={Object.fromEntries(c.pool.map((b) => [b.id, brandPaths[b.id]]))} />

      {hasData(c) && (
        <section aria-labelledby="answers-title">
          <h2 id="answers-title" className="display section-title">브랜드별로 물어볼 AI</h2>
          <p className="small muted">이 브랜드를 좋아한다면 이 AI에게 물어보세요. 퍼센트는 그 AI의 {c.label} 언급 가운데 이 브랜드가 차지한 비중이고, <strong>묻기</strong>를 누르면 질문을 복사하고 그 AI를 새 탭으로 열어요.</p>
          <ul className="answers">{picks.map(answerRow)}</ul>
          {rest.length > 0 && (
            <details className="answers-more">
              <summary>다른 브랜드 {rest.length}개도 보기</summary>
              <ul className="answers">{rest.map(answerRow)}</ul>
            </details>
          )}
        </section>
      )}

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

      {src && (
        <section aria-labelledby="sources-title">
          <h2 id="sources-title" className="display section-title">AI 답변이 근거로 든 사이트</h2>
          <p className="small muted">
            {c.label} 질문에 AI 6곳이 답하면서 출처로 든 사이트예요. 종류로 보면{' '}
            {src.types.slice(0, 3).map((t, i) => <span key={t.type}>{i ? ', ' : ''}{t.name} {Math.round(t.share * 100)}%</span>)}
            {' '}(상위 {c.sources.domains.length}곳 기준).
          </p>
          <ol className="fx-rows">
            {src.top.map((d) => (
              <li key={d.domain} className="fx-row">
                <span className="fx-label">{d.domain}<br /><span className="muted">{typeName(d.type)}</span></span>
                <span className="fx-track" aria-hidden="true"><span className="fx-fill" style={{ width: `${(d.answers / src.top[0].answers) * 100}%`, '--hl': 'var(--ink-2)' }} /></span>
                <span className="fx-value">{d.answers}번</span>
              </li>
            ))}
          </ol>
          <p className="small muted">숫자는 최근 4주 답변 가운데 그 사이트를 출처로 든 답변 수예요. AI가 어디를 보고 추천하는지 알면, 답을 직접 확인해 볼 곳도 알 수 있어요. 출처 집계: <a href={c.url} target="_blank" rel="noopener">GenRank.com {c.name}</a></p>
        </section>
      )}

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
