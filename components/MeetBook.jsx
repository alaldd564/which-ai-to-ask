import { formatWeek } from '@/lib/site';
import { visitDay } from '@/lib/walk';

/**
 * 고른 동네에 숨은 카페 전부: 한 곳이 검은 펜 자국 하나. 만나서 점수를 매긴 곳만 이름으로 바뀌어 이 휴대폰에 남는다.
 * list는 역에서 걸어 20분 안 카페, log는 visits() 결과.
 */
export default function MeetBook({ spot, list, log, week }) {
  const by = new Map(log.map((v) => [v.id, v]));
  const open = list.filter((c) => by.has(c.id)).sort((a, b) => by.get(b.id).at - by.get(a.id).at);
  const solo = list.filter((c) => c.ais.length === 1).length;
  const left = list.length - open.length; const last = open[0] && by.get(open[0].id);
  return (
    <div className="bk" aria-live="polite">
      <p className="bk-h"><strong>{spot.region}에 숨은 카페 {list.length}곳</strong> <span>{open.length}곳 열었어요</span></p>
      <p className="bk-bars">
        {open.map((c) => <a key={c.id} className="mark" data-ai={c.ais[0]} href={c.url} target="_blank" rel="noopener">{c.name}</a>)}
        {list.filter((c) => !by.has(c.id)).map((c) => <span key={c.id} className="tape" aria-hidden="true" />)}
      </p>
      {solo > 0 && <p className="bk-fact">{solo === list.length ? `${solo}곳 모두` : `${list.length}곳 중 ${solo}곳은`} AI 6곳 가운데 <strong>딱 한 곳만 불렀어요.</strong></p>}
      <p className="small">
        {!open.length && '만날 때마다 한 곳씩 이름이 열려 이 휴대폰에 남아요. 다음 약속엔 안 가 본 곳만 숨겨요.'}
        {open.length > 0 && left > 0 && <>{last.at ? `지난번은 ${visitDay(last.at)} ${last.name}. ` : ''}다음 약속은 안 가 본 {left}곳 가운데 하나예요.</>}
        {open.length > 0 && left === 0 && '이 동네는 다 열었어요. 다른 동네를 골라 보세요.'}
      </p>
      <p className="small bk-src">카페 출처 <a href={spot.url} target="_blank" rel="noopener">GenRank.com &ldquo;{spot.question}&rdquo;</a> {formatWeek(week)} 측정</p>
    </div>
  );
}
