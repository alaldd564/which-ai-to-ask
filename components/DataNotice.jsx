'use client';

import { useEffect, useState } from 'react';
import { dataNotice } from '@/lib/freshness';

/**
 * 모든 페이지 머리글 아래: 주간 갱신 실패·데이터 지연을 알린다 (정상이면 아무것도 안 보임).
 * 갱신 실패 기록은 빌드 때 들어오고, 지연 여부는 방문 시각으로 계산하므로 브라우저에서 판단한다.
 */
export default function DataNotice({ week, status }) {
  const [notice, setNotice] = useState(() => (status?.ok === false ? dataNotice({ week, status }) : null));
  useEffect(() => { setNotice(dataNotice({ week, status, now: Date.now() })); }, [week, status]);
  if (!notice) return null;
  return (
    <div className="data-notice" data-level={notice.level} role={notice.level === 'error' ? 'alert' : 'status'}>
      <p><strong>{notice.title}</strong> {notice.detail}</p>
    </div>
  );
}
