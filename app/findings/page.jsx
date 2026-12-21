import Link from 'next/link';
import data from '@/data/genrank.json';
import SourceNote from '@/components/SourceNote';
import { slimData } from '@/lib/guide';
import { buildFindings, rankOneMap } from '@/lib/findings';
import { TYPES, CALC_NOTE, formatWeek, formatWindow } from '@/lib/site';

const slim = slimData(data);
const findings = buildFindings(slim, rankOneMap(data));
const win = formatWindow(slim.categories[0]?.window);

const title = `이번 주 발견: AI마다 이렇게 달라요 (${formatWeek(data.week)})`;
const description = findings.slice(0, 3).map((f) => f.title).join('. ') + '. GenRank.com 측정 데이터를 AI끼리 견줘 매주 새로 계산해요.';

export const metadata = {
  title,
  description,
  alternates: { canonical: '/findings/' },
  openGraph: { title, description, url: '/findings/', images: [{ url: '/og/findings.png', width: 1200, height: 630, alt: title }] },
  twitter: { card: 'summary_large_image', title, description, images: ['/og/findings.png'] },
};

function Evidence({ rows }) {
  const max = Math.max(0, ...rows.map((r) => r.n ?? 0));
  return (
    <ol className="fx-rows">
      {rows.map((r) => (
        <li key={r.label} className="fx-row">
          <span className="fx-label">{r.label}</span>
          <span className="fx-track" aria-hidden="true">
            {max > 0 && <span className="fx-fill" style={{ width: `${((r.n ?? 0) / max) * 100}%`, '--hl': r.ai ? TYPES[r.ai]?.color : 'var(--ink-2)' }} />}
          </span>
          <span className="fx-value">{r.value}</span>
        </li>
      ))}
    </ol>
  );
}

export default function FindingsPage() {
  return (
    <main id="main" className="wrap findings">
      <p className="crumb small muted">{formatWeek(data.week)} 측정 · 매주 월요일 갱신</p>
      <h1 className="display cat-title">이번 주 발견</h1>
      <p className="cat-lede">
        GenRank.com은 카테고리마다 브랜드 순위를 보여 줘요. 여기서는 같은 측정 숫자를 <strong>AI끼리</strong> 견줘서,
        순위표만 봐서는 알 수 없는 차이를 찾았어요. 모든 문장은 데이터에서 자동으로 계산되고, 새 주차 데이터가 들어오면 다시 계산돼요.
      </p>

      {findings.length === 0 ? (
        <p className="notice-inline">이번 주 데이터에서 계산할 수 있는 발견이 없어요. 데이터가 갱신되면 다시 채워져요.</p>
      ) : (
        <div className="fx-list">
          {findings.map((f) => (
            <article key={f.id} id={f.id} className="fx" aria-labelledby={`${f.id}-t`}>
              <h2 id={`${f.id}-t`} className="display fx-title">{f.title}</h2>
              <p className="fx-body">{f.body}</p>
              <Evidence rows={f.rows} />
              {f.note && <p className="small muted fx-note">{f.note}</p>}
              {f.links.length > 0 && (
                <ul className="fx-links">
                  {f.links.map((l) => (
                    <li key={l.href}>
                      {l.external
                        ? <a href={l.href} target="_blank" rel="noopener">{l.label}</a>
                        : <Link href={l.href}>{l.label}</Link>}
                    </li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </div>
      )}

      <section className="landing-block" aria-labelledby="fx-how">
        <h2 id="fx-how" className="display section-title">어떻게 계산했나</h2>
        <p className="small">
          GenRank.com API의 카테고리별 AI·브랜드 언급 수(최근 4주, {win})를 씁니다. &ldquo;○번&rdquo;은 그 기간 동안 해당 카테고리
          질문에 대한 AI 답변 가운데 그 이름이 나온 횟수예요. 이 페이지의 문장과 점수는 이 서비스가 계산한 값이며 GenRank.com의 공식 지표가 아닙니다.
        </p>
        <div className="empty-actions">
          <Link href="/start/" className="btn">내 취향으로 물어볼 AI 찾기</Link>
          <Link href="/#categories" className="btn btn-ghost">카테고리 둘러보기</Link>
        </div>
      </section>

      <SourceNote extra={<p>{CALC_NOTE}</p>} />
    </main>
  );
}
