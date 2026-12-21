import { formatWeek, QUALITY_NOTE } from '@/lib/site';

// 클라이언트 화면용 출처 표기 (데이터를 prop 으로 받음)
export default function SourceFooter({ slim }) {
  return (
    <footer className="source">
      <p>
        출처: <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener">GenRank.com</a>
        {' '}({formatWeek(slim.week)} 측정, 방법론 {slim.methodologyVersion})
      </p>
      <p>{QUALITY_NOTE}</p>
    </footer>
  );
}
