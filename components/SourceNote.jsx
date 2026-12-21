import data from '@/data/genrank.json';
import { formatWeek, QUALITY_NOTE } from '@/lib/site';

/** 모든 페이지 하단: 출처·측정 주차·품질 순위 아님 안내 */
export default function SourceNote({ extra }) {
  return (
    <footer className="source">
      <p>
        출처: <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener">GenRank.com</a>
        {' '}({formatWeek(data.week)} 측정, 방법론 {data.methodologyVersion})
      </p>
      <p>{QUALITY_NOTE}</p>
      {extra}
    </footer>
  );
}
