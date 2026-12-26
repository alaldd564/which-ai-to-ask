import Link from 'next/link';
import data from '@/data/genrank.json';
import status from '@/data/status.json';
import SourceNote from '@/components/SourceNote';
import { dataNotice, reasonText } from '@/lib/freshness';
import { formatWeek } from '@/lib/site';
import osm from '@/data/osm-spots.json';
import { OVERPASS_ENDPOINTS } from '@/lib/near';

const title = '이번 주 데이터는 언제 받았나: 데이터 상태';
const description = 'GenRank.com API에서 받은 데이터가 언제 갱신됐는지, 갱신이 실패하거나 결과가 비었을 때 화면에서 어떻게 알리는지 보여 드려요.';
export const metadata = {
  title, description,
  alternates: { canonical: '/status/' },
  openGraph: { title, description, url: '/status/', images: [{ url: '/og/status.png', width: 1200, height: 630, alt: title }] },
  twitter: { card: 'summary_large_image', title, description, images: ['/og/status.png'] },
};

const osmDate = new Date(osm.fetchedAt).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', timeZone: 'Asia/Seoul' });

const kTime = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '알 수 없음';
  const k = new Date(d.getTime() + 9 * 3600 * 1000);
  return `${k.getUTCFullYear()}년 ${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일 ${String(k.getUTCHours()).padStart(2, '0')}:${String(k.getUTCMinutes()).padStart(2, '0')}`;
};

// 다음 정기 갱신: 측정일(일요일) 다음 월요일 12:00 KST
function nextRun(week) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(week ?? '');
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + 8));
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일(월) 12:00`;
}

// 실제 화면 문구 미리보기: 같은 함수(dataNotice)에 실패·지연 상황을 넣어 만든 결과
const failed = dataNotice({ week: data.week, status: { ok: false, code: 'HTTP_503', checkedAt: '2026-12-28T03:05:00Z' } });
const quota = dataNotice({ week: data.week, status: { ok: false, code: 'QUOTA_EXCEEDED', checkedAt: '2026-12-28T03:05:00Z' } });
const stale = dataNotice({ week: data.week, status: null, now: Date.parse('2027-01-02T03:00:00Z') });
const Preview = ({ n }) => (
  <div className="data-notice st-preview" data-level={n.level}><p><strong>{n.title}</strong> {n.detail}</p></div>
);

export default function StatusPage() {
  const ok = status?.ok !== false;
  return (
    <main id="main" className="wrap status">
      <h1 className="display cat-title">데이터 상태</h1>
      <section aria-labelledby="now-title">
        <h2 id="now-title" className="display section-title">지금 데이터</h2>
        <dl className="st-now">
          <div><dt>마지막 수집</dt><dd>{ok ? '성공' : `실패: ${reasonText(status.code)}`} · {kTime(status?.checkedAt)}</dd></div>
          <div><dt>측정 주</dt><dd>{formatWeek(data.week)} (GenRank.com 방법론 {data.methodologyVersion}). 원본 예: <a href="https://www.genrank.com/ko-kr/c/places-cafes" target="_blank" rel="noopener">GenRank.com 카페</a></dd></div>
          <div><dt>API 호출</dt><dd>{status?.calls ?? '-'}회 (runs, models, 카테고리 {data.categories.length}개 × matrix·graph)</dd></div>
          <div><dt>마지막 성공</dt><dd>{kTime(status?.lastSuccessAt)}</dd></div>
          <div><dt>다음 정기 갱신</dt><dd>{nextRun(data.week) ?? '-'} (GitHub Actions)</dd></div>
        </dl>
        <p className="small muted">수집 기록 원본: <a href="https://github.com/alaldd564/which-ai-to-ask/blob/main/data/status.json" target="_blank" rel="noopener">data/status.json</a> · 갱신 기록: <a href="https://github.com/alaldd564/which-ai-to-ask/commits/main/data/genrank.json" target="_blank" rel="noopener">data/genrank.json 커밋 이력</a></p>
      </section>

      <section aria-labelledby="fail-title">
        <h2 id="fail-title" className="display section-title">갱신이 실패하면</h2>
        <p>API 호출이 하나라도 실패하면 기존 데이터를 덮어쓰지 않고, 모든 페이지 머리글 바로 아래에 이유와 함께 알려요. 아래는 그 안내를 같은 코드로 만든 실제 문구예요.</p>
        <p className="small muted">API 서버가 응답하지 않을 때 (503)</p>
        <Preview n={failed} />
        <p className="small muted">하루 호출 한도를 넘었을 때</p>
        <Preview n={quota} />
        <p className="small muted">갱신 작업이 돌지 않아 측정일로부터 9일이 넘었을 때 (예: 13일째)</p>
        <Preview n={stale} />
      </section>

      <section aria-labelledby="empty-title">
        <h2 id="empty-title" className="display section-title">결과가 비거나 주소가 잘못되면</h2>
        <ul className="st-list">
          <li><strong>받은 답에서 아는 브랜드를 못 찾음</strong> → &ldquo;아는 브랜드 이름을 찾지 못했어요&rdquo;와 고를 수 있는 카테고리. <Link href="/check/?q=그냥 집 근처 아무 데나 가세요">직접 열어 보기</Link></li>
          <li><strong>점검할 답이 비어 있음</strong> → &ldquo;점검할 답이 비어 있어요&rdquo;. <Link href="/check/?q=">직접 열어 보기</Link></li>
          <li><strong>고른 브랜드를 어느 AI도 언급하지 않음</strong> → 추천을 내지 않고 &ldquo;이번 기간에는 어느 AI도 언급하지 않았어요&rdquo;.</li>
          <li><strong>카테고리에 이번 기간 답변 데이터가 없음</strong> → 카테고리 페이지 위에 &ldquo;이번 기간에는 이 카테고리의 AI 답변 데이터가 없어요&rdquo;.</li>
          <li><strong>공유 링크가 잘림</strong> → &ldquo;공유 링크를 읽을 수 없어요&rdquo;. <Link href="/me/?s=broken-link">직접 열어 보기</Link></li>
          <li><strong>없는 주소</strong> → 안내 페이지와 홈·빠른 시작 링크. <Link href="/b/zzzzzzzz/">직접 열어 보기</Link></li>
          <li><strong>화면 오류</strong> → &ldquo;화면을 보여 드리지 못했어요&rdquo;와 다시 시도 버튼.</li>
        </ul>
      </section>

      <section aria-labelledby="slow-title">
        <h2 id="slow-title" className="display section-title">느린 응답</h2>
        <p>
          GenRank.com 데이터는 브라우저가 API를 직접 부르지 않아요. 매주 받아 둔 데이터로 미리 만든 페이지라 화면이 API 응답을 기다리지 않고,
          수집할 때 API가 느리거나 막히면(429·503) 기다렸다 다시 시도하고, 그래도 안 되면 위 안내를 띄워요.
        </p>
        <p>
          화면에서 바깥 서버를 기다리는 곳은 <Link href="/near/">내 주변</Link>의 &ldquo;지금 있는 곳으로 보기&rdquo;예요. 공개 지도 서버(OpenStreetMap Overpass)에 반경 500m 카페·은행을 묻는데,
          이 서버는 자주 붐벼요. 그래서 이렇게 알려요.
        </p>
        <p className="small muted">불러오는 동안</p>
        <p className="notice-inline">OpenStreetMap(overpass.openstreetmap.fr)에서 반경 500m 카페·은행을 불러오는 중이에요.</p>
        <p className="small muted">6초가 지나도 답이 없을 때</p>
        <p className="notice-inline">OpenStreetMap에서 반경 500m 카페·은행을 불러오는 중이에요.<br /><strong>지도 서버가 붐벼서 평소보다 오래 걸려요.</strong> 서버마다 20초까지 기다린 뒤 다른 서버로 바꿔 시도해요.</p>
        <p className="small muted">지도 서버 {OVERPASS_ENDPOINTS.length}곳이 모두 실패했을 때 (다시 시도 버튼과 함께)</p>
        <p className="notice-inline near-error"><strong>지도 데이터를 불러오지 못했어요.</strong> 지도 서버가 붐벼요 (502). 공개 지도 서버(OpenStreetMap Overpass) {OVERPASS_ENDPOINTS.length}곳을 모두 시도했어요.</p>
        <ul className="st-list">
          <li><strong>반경 안에 카페·은행이 없음</strong> → &ldquo;반경 500m 안에 지도에 등록된 카페·은행이 없어요&rdquo;와 반경 1000m로 넓히기 버튼</li>
          <li><strong>위치 권한을 거부함</strong> → &ldquo;위치 권한이 꺼져 있어요&rdquo;와 허용 방법, 미리 받아 둔 13개 동네 링크</li>
          <li><strong>카드 이미지 저장이 12초를 넘김</strong> → 멈추고 &ldquo;이미지를 만드는 데 너무 오래 걸려서 멈췄어요&rdquo;</li>
        </ul>
        <p className="small muted">미리 받아 둔 동네 지도는 <a href="https://github.com/alaldd564/which-ai-to-ask/blob/main/data/osm-spots.json" target="_blank" rel="noopener">data/osm-spots.json</a>({osmDate} 수집)에 있어 지도 서버가 멈춰도 동네 페이지는 그대로 열려요.</p>
      </section>
      <SourceNote />
    </main>
  );
}
