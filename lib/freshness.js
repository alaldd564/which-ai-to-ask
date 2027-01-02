// 데이터 상태 안내 (순수 함수, 테스트 대상)
// - 주간 갱신이 실패했으면(data/status.json ok=false) 그 사실과 오류 종류를 알린다
// - 실패 기록이 없어도 측정일로부터 너무 오래 지났으면 알린다 (갱신 작업 자체가 안 돌았을 때)

import { formatWeek } from './site.js';

// 측정(일요일) 다음 주 월요일 12시(KST)에 갱신 → 측정일 + 9일이 지나도 그대로면 늦은 것
export const STALE_DAYS = 9;

const REASONS = {
  QUOTA_EXCEEDED: 'API 호출 한도를 넘었어요',
  RATE_LIMITED: 'API가 잠시 요청을 막았어요',
  TIMEOUT: 'API가 제때 답하지 않았어요',
  NETWORK: '네트워크 연결이 안 됐어요',
  BAD_RESPONSE: 'API 응답을 읽을 수 없었어요',
  VALIDATION: '받은 데이터가 검사를 통과하지 못했어요',
  BUILD: '새 데이터로 화면을 만들지 못했어요',
  UNAUTHORIZED: 'API 인증에 실패했어요',
  NOT_FOUND: '요청한 데이터를 찾지 못했어요',
};

/** 오류 코드 → 사람이 읽는 이유 */
export function reasonText(code) {
  if (!code) return 'API 오류가 났어요';
  if (REASONS[code]) return REASONS[code];
  const m = /^HTTP_(\d{3})$/.exec(code);
  if (m) return Number(m[1]) >= 500 ? `API 서버가 응답하지 않았어요 (${m[1]})` : `API 요청이 거절됐어요 (${m[1]})`;
  return 'API 오류가 났어요';
}

/** "2026-12-20" 측정일로부터 now 까지 지난 일수 (KST 자정 기준, 날짜가 이상하면 null) */
export function daysSince(week, now = Date.now()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(week ?? '');
  if (!m) return null;
  const start = Date.UTC(+m[1], +m[2] - 1, +m[3]) - 9 * 3600 * 1000; // KST 자정
  return Math.floor((now - start) / 86400000);
}

const kDate = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const k = new Date(d.getTime() + 9 * 3600 * 1000);
  return `${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일`;
};

/** /status 에 보여 줄 안내 예시. 날짜를 측정 주에서 세어야 새 주차가 들어와도 예시가 비지 않는다 */
export function noticeExamples(week) {
  const after = (days, time) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(week ?? '') ?? [0, 2026, 1, 4]; return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + days, ...time)); };
  const checkedAt = after(8, [3, 5]).toISOString(); // 다음 정기 갱신
  return {
    failed: dataNotice({ week, status: { ok: false, code: 'HTTP_503', checkedAt } }),
    quota: dataNotice({ week, status: { ok: false, code: 'QUOTA_EXCEEDED', checkedAt } }),
    stale: dataNotice({ week, status: null, now: after(13, [3, 0]).getTime() }),
  };
}

/**
 * 화면에 띄울 안내. 문제가 없으면 null.
 * @returns { level: 'error'|'warn', title, detail } | null
 */
export function dataNotice({ week, status, now = Date.now() }) {
  const shown = formatWeek(week);
  if (status && status.ok === false) {
    return {
      level: 'error',
      title: `${kDate(status.checkedAt) || '최근'} 주간 갱신에 실패했어요`,
      detail: `${reasonText(status.code)}. 지난 측정(${shown}) 데이터를 그대로 보여 드려요. 다음 갱신 때 다시 시도해요.`,
    };
  }
  const days = daysSince(week, now);
  if (days === null) {
    return { level: 'error', title: '측정 주차 정보를 읽지 못했어요', detail: '데이터가 손상됐을 수 있어요. 숫자를 참고만 해 주세요.' };
  }
  if (days > STALE_DAYS) {
    return {
      level: 'warn',
      title: `데이터가 ${days - 7}일째 갱신되지 않았어요`,
      detail: `지금 보이는 건 ${shown} 측정이에요. 주간 갱신이 늦어지고 있어요.`,
    };
  }
  return null;
}
