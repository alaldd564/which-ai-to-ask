import { TYPES, formatWeek, josa } from '@/lib/site';
import { pct1 } from '@/lib/tour';

/** 동네 질문을 합쳐 이 서비스가 계산한 사실. 문장마다 근거가 되는 GenRank.com 페이지를 붙인다. show개까지만 펼치고 나머지는 접는다 */
export default function TourFacts({ show = Infinity, same = null, facts, questions, week, soloTotal }) {
  const naver = facts.pairs.find((p) => p.a === 'naver-briefing');
  const top = facts.soloShare[0];
  const surfaces = facts.soloShare.map((x) => x.surface);
  const alwaysBy = surfaces.map((k) => ({ k, n: facts.always.filter((x) => x.surface === k).length })).sort((a, b) => b.n - a.n);
  const none = alwaysBy.filter((x) => x.n === 0).map((x) => x.k);
  // 가장 많은 AI 셋에서 하나씩, 서로 다른 동네로
  const sample = alwaysBy.slice(0, 3).filter((x) => x.n > 0).reduce((acc, { k }) => {
    const hit = facts.always.find((x) => x.surface === k && !acc.some((y) => y.region === x.region));
    return hit ? [...acc, hit] : acc;
  }, []);
  const cafe = <a href="https://www.genrank.com/ko-kr/c/places-cafes" target="_blank" rel="noopener">GenRank.com 카페</a>;
  const list = [
    same?.mean != null && (
      <li key="same">
        <strong>둘이 서로 다른 AI에게 물어 카페를 하나씩 고르면, 같은 곳일 확률은 {pct1(same.mean)}예요.</strong>{' '}
        {same.rows.map((x, i) => <span key={x.spot}>{i ? ', ' : ''}<a href={x.url} target="_blank" rel="noopener">{x.region}</a> {pct1(x.p)}</span>)}. AI 두 곳씩 15짝을 모두 견줘 평균 냈고, 자주 부른 카페일수록 고를 가능성이 크다고 봤어요.
      </li>
    ),
    facts.always.length > 0 && (
      <li key="always">
        <strong>한 AI는 물을 때마다 부르는데 다른 AI 5곳은 4주 내내 한 번도 부르지 않은 카페가 {facts.always.length}곳 있어요.</strong>{' '}
        그중 {alwaysBy[0].n}곳이 <span className="mark" data-ai={alwaysBy[0].k}>{TYPES[alwaysBy[0].k].name}</span>만의 단골이에요. 예:{' '}
        {sample.map((x, i) => <span key={x.url}>{i ? ', ' : ''}<a href={x.url} target="_blank" rel="noopener">{x.name}</a>({x.region}, {TYPES[x.surface].name} {x.times}번 중 {x.times}번)</span>)}
        {none.length > 0 && `. ${none.map((k) => TYPES[k].name).join(', ')}에는 그런 카페가 한 곳도 없어요.`}
      </li>
    ),
    (<li key="all">
      <strong>AI 6곳이 모두 부른 카페는 {facts.total.toLocaleString()}곳 중 {facts.all.length}곳뿐이에요.</strong>{' '}
      {facts.all.map((x, i) => <span key={x.url}>{i ? ', ' : ''}<a href={x.url} target="_blank" rel="noopener">{x.name}</a></span>)}. {soloTotal.toLocaleString()}곳({Math.round((soloTotal / facts.total) * 100)}%)은 한 AI만 불렀어요. {cafe}
    </li>),
    naver && (
      <li key="naver">
        <strong>같은 네이버인데 AI 브리핑과 AI탭이 함께 부른 카페는 {Math.round(naver.share * 100)}%예요.</strong>{' '}
        둘 중 하나라도 부른 {naver.either}곳 가운데 {naver.both}곳만 겹쳤어요. {cafe}
      </li>
    ),
    facts.allTopsDiffer.length > 0 && (
      <li key="tops">
        <strong>{facts.allTopsDiffer.map((x, i, a) => (i < a.length - 1 ? josa(x.region, '과와') : x.region)).join(' ')}에서는 AI 6곳이 가장 자주 부른 카페가 전부 달랐어요.</strong>{' '}
        {facts.allTopsDiffer.map((x, i) => <span key={x.url}>{i ? ', ' : ''}<a href={x.url} target="_blank" rel="noopener">GenRank.com {x.region} 질문</a></span>)}
      </li>
    ),
    (<li key="solo">
      <strong>{josa(TYPES[top.surface].name, '이가')} 부른 카페의 {Math.round(top.share * 100)}%는 다른 AI가 한 번도 부르지 않았어요.</strong>{' '}
      {top.named}곳 중 {top.solo}곳이에요. {cafe}
    </li>),
  ].filter(Boolean);
  const rest = list.slice(show);
  return (
    <>
      <ul className="tour-facts">{list.slice(0, show)}</ul>
      {rest.length > 0 && <details className="fold tour-fold"><summary>안 겹치는 증거 {rest.length}가지 더 보기</summary><ul className="tour-facts">{rest}</ul></details>}
      <p className="small muted">{questions}개 동네의 &ldquo;○○ 카페 추천해 줘&rdquo; 답변, {formatWeek(week)} 측정까지 최근 4주. 이름만 다른 같은 상호는 한 곳으로 셌어요.</p>
    </>
  );
}
