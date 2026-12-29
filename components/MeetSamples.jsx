import { TYPES, formatWeek } from '@/lib/site';
import { distance } from '@/lib/near';
import { bearing, dirName, walkMinutes } from '@/lib/walk';

const shown = (url) => decodeURIComponent(url.replace('https://www.', ''));

/** 도착하면 열리는 실제 결과. 첫 HTML에 그대로 들어간다 */
export default function MeetSamples({ samples, week }) {
  return (
    <ol className="sm">
      {samples.map((c) => {
        const d = distance(c.station, c); const ai = TYPES[c.ais[0]].name;
        return (
          <li key={c.id}>
            <p className="small sm-way">{c.station.name}에서 {dirName(bearing(c.station, c))}쪽으로 {Math.round(d / 10) * 10}m, 걸어서 약 {walkMinutes(d)}분</p>
            <p className="display sm-name"><a href={c.url} target="_blank" rel="noopener">{c.name}</a></p>
            <p><span className="mark" data-ai={c.ais[0]}>{ai}</span>만 불렀어요. <a href={c.qurl} target="_blank" rel="noopener">&ldquo;{c.question}&rdquo;</a>에 {c.trials ? `${c.trials}번 중 ` : ''}{c.times}번, 나머지 AI 5곳은 0번. {formatWeek(week)} 측정</p>
            <p className="small sm-src"><a href={c.qurl} target="_blank" rel="noopener">{shown(c.qurl)}</a> <a href={`https://map.kakao.com/link/to/${encodeURIComponent(c.name)},${c.lat},${c.lon}`} target="_blank" rel="noopener">카카오맵 길찾기</a></p>
          </li>
        );
      })}
    </ol>
  );
}
