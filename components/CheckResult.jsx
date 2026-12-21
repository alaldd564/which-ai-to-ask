import Link from 'next/link';
import AskAI from '@/components/AskAI';
import { secondPrompt } from '@/lib/check';
import { TYPES, josa, formatWindow } from '@/lib/site';

const pct = (v) => `${Math.round(v * 100)}%`;
const BrandLink = ({ b }) => (b.path ? <Link href={b.path}>{b.label}</Link> : <a href={b.url} target="_blank" rel="noopener">{b.label}</a>);

/** 받은 AI 답 점검 결과 (서버 예시와 브라우저 결과가 같은 모양) */
export default function CheckResult({ result: r, from = null }) {
  const c = r.category;
  const S = r.like.order;
  const top = r.like.shares[S[0]];
  return (
    <div className="ck-result">
      <section className="ck-block" aria-label="찾은 이름">
        <h3 className="ck-h">이 답에서 찾은 {c.label} 이름 {r.found.length}개</h3>
        <ul className="chips">{r.found.map((b) => <li key={b.id}><BrandLink b={b} /></li>)}</ul>
      </section>

      <section className="ck-block" aria-label="닮은 AI">
        <h3 className="ck-h">
          {r.like.even ? <>어느 AI의 평소 답과도 <strong>비슷한</strong> 조합이에요</>
            : <>평소 <span className="mark" data-ai={r.like.surface}>{TYPES[r.like.surface].name}</span> 답과 가장 닮았어요</>}
        </h3>
        <p className="small muted">
          이 이름들이 {TYPES[S[0]].name}의 {c.label} 언급 중 {pct(top)}를 차지해요.
          {!r.like.even && ` 6개 AI 평균의 ${r.like.lift.toFixed(1)}배예요.`}
        </p>
        <ol className="bars" aria-label="이 답에 나온 이름들이 AI별 언급에서 차지하는 비중">
          {S.map((s) => (
            <li key={s} className="bar" data-top={String(s === S[0] && !r.like.even)}>
              <span className="bar-name">{TYPES[s].name}{s === from ? ' (답 준 AI)' : ''}</span>
              <span className="bar-track" aria-hidden="true"><span className="bar-fill" style={{ width: `${(r.like.shares[s] / top) * 100}%`, '--hl': TYPES[s].color }} /></span>
              <span className="bar-rate">{pct(r.like.shares[s])}</span>
            </li>
          ))}
        </ol>
        {r.fromMissing.length > 0 && (
          <p className="ck-note">
            평소 {TYPES[from].name}는 {r.fromMissing.map((x, i) => <span key={x.brand.id}>{i ? ', ' : ''}<BrandLink b={x.brand} />({x.n}번)</span>)}
            {josa(r.fromMissing[r.fromMissing.length - 1].brand.label, '을를').slice(r.fromMissing[r.fromMissing.length - 1].brand.label.length)} 자주 꺼내는데, 이번 답에는 없어요.
          </p>
        )}
      </section>

      {r.missing.length > 0 && (
        <section className="ck-block" aria-label="빠진 이름">
          <h3 className="ck-h">다른 AI들은 자주 꺼내는데 이 답에 없는 이름</h3>
          <ul className="ck-miss">
            {r.missing.map((x) => (
              <li key={x.brand.id}>
                <span className="ck-miss-name"><BrandLink b={x.brand} /></span>
                <span className="small muted">6개 AI 합계 {x.total}번 · 가장 자주 <span className="mark" data-ai={x.ask}>{TYPES[x.ask].name}</span></span>
              </li>
            ))}
          </ul>
          {r.second && (
            <div className="ck-second">
              <p className="ck-h">두 번째 의견은 <span className="mark" data-ai={r.second}>{TYPES[r.second].name}</span>에게</p>
              <p className="small muted">빠진 이름들을 다른 AI보다 큰 비중으로 꺼내는 AI예요. 아래 버튼은 빠진 이름까지 비교해 달라는 질문을 복사하고 그 AI를 새 탭으로 열어요.</p>
              <AskAI prompt={secondPrompt(c, r.missing)} primary={r.second} />
            </div>
          )}
        </section>
      )}

      {c.sources.length > 0 && (
        <section className="ck-block" aria-label="직접 확인할 곳">
          <h3 className="ck-h">AI들이 {c.label} 답의 근거로 가장 많이 든 사이트</h3>
          <p className="small">
            {c.sources.map((d, i) => <span key={d.domain}>{i ? ', ' : ''}<a href={`https://${d.domain}`} target="_blank" rel="noopener nofollow">{d.domain}</a> {d.answers}번</span>)}
            . 받은 답을 여기서 직접 확인해 보세요.
          </p>
        </section>
      )}

      <p className="small muted ck-src">
        비교 데이터: <a href={c.url} target="_blank" rel="noopener">GenRank.com {c.name}</a> · AI 6곳 최근 4주({formatWindow(c.window)}) 답변 {c.attempts}번의 언급 수.
        AI 답변에 자주 나오는 정도이며 품질 순위가 아닙니다.
      </p>
    </div>
  );
}
