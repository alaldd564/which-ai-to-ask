import { formatWeek, QUALITY_NOTE } from '@/lib/site';

// 클라이언트 컴포넌트 안에서 쓰는 출처 표기 (data 를 prop 으로 받음)
export default function SourceFooter({ data }) {
  return (
    <footer className="source">
      <p>
        출처: <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener">GenRank.com</a>
        {' '}({formatWeek(data.week)} 측정, 방법론 {data.methodologyVersion})
      </p>
      <p>{QUALITY_NOTE}</p>
    </footer>
  );
}
