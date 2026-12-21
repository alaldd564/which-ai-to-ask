import Link from 'next/link';
import data from '@/data/genrank.json';
import status from '@/data/status.json';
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
      <p>
        데이터 상태: {status?.ok === false ? '최근 갱신 실패, 지난 데이터 표시 중' : '정상'}
        {status?.lastSuccessAt ? ` · 마지막 수집 성공 ${status.lastSuccessAt.slice(5, 10).replace('-', '월 ')}일` : ''}
        {' · '}<Link href="/status/">상태와 오류 안내 보기</Link>
      </p>
      {extra}
    </footer>
  );
}
