'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { decodePicks } from '@/lib/picks';
import { computeResult } from '@/lib/score';
import { TYPES, SITE, QUALITY_NOTE, CALC_NOTE, formatWeek, formatWindow, quickCategories } from '@/lib/site';
import SourceFooter from './SourceFooter';

const typeName = (key) => TYPES[key]?.name ?? key;

export default function ResultClient({ data }) {
  const params = useSearchParams();
  const p = params.get('p');
  const result = useMemo(() => {
    const picks = decodePicks({ ...data, categories: quickCategories(data) }, p);
    return picks ? computeResult(data, picks) : null;
  }, [data, p]);

  const cardRef = useRef(null);
  const [toast, setToast] = useState('');
  const [saving, setSaving] = useState(false);

  if (!result) {
    return (
      <main id="main" className="wrap">
        <div className="empty">
          <h1 className="display" style={{ fontSize: 'var(--step-3)' }}>결과를 불러올 수 없어요</h1>
          <p className="muted">
            링크가 잘렸거나, 테스트 문항이 바뀌기 전에 만든 링크예요. 테스트를 처음부터 하면 1분 안에 새 결과를 볼 수 있어요.
          </p>
          <Link href="/test/" className="btn">테스트 처음부터 하기</Link>
        </div>
        <SourceFooter data={data} />
      </main>
    );
  }

  const type = TYPES[result.type];
  const top = result.ranking[0];
  const shareUrl = `${SITE.url}/result/?p=${p}`;
  const shareText = `나는 ${type.name}형! 내 취향을 가장 자주 언급한 AI는 ${type.name} (일치율 ${top.rate}%)`;

  async function saveImage() {
    if (!cardRef.current) return;
    setSaving(true);
    try {
      const { toPng } = await import('html-to-image');
      const url = await toPng(cardRef.current, { pixelRatio: 2, backgroundColor: '#ffffff', cacheBust: true });
      const a = document.createElement('a');
      a.href = url;
      a.download = `ai-type-${result.type}.png`;
      a.click();
      setToast('결과 카드 이미지를 저장했어요.');
    } catch {
      setToast('이미지를 만들지 못했어요. 화면을 캡처해서 저장해 주세요.');
    } finally {
      setSaving(false);
    }
  }

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: SITE.name, text: shareText, url: shareUrl });
        setToast('공유했어요.');
        return;
      }
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      setToast('결과 링크를 복사했어요. 원하는 곳에 붙여 넣으세요.');
    } catch (err) {
      if (err?.name === 'AbortError') return; // 사용자가 공유 창을 닫음
      setToast('링크를 복사하지 못했어요. 주소창의 링크를 직접 복사해 주세요.');
    }
  }

  return (
    <main id="main" className="wrap">
      <div ref={cardRef} className="card">
        <p className="card-kicker">내 선택을 가장 자주 언급한 AI는</p>
        <h1 className="display card-title">
          <span className="mark" data-ai={result.type}>{type.name}</span>형
        </h1>
        <p className="card-nick">{type.nickname}</p>
        <p className="card-sum">{type.summary}</p>

        <ol className="bars" aria-label="AI별 일치율">
          {result.ranking.map((r, i) => (
            <li key={r.key} className="bar" data-top={String(i === 0)}>
              <span className="bar-name">{typeName(r.key)}</span>
              <span className="bar-track" aria-hidden="true">
                <span className="bar-fill" style={{ width: `${r.rate}%`, '--hl': TYPES[r.key]?.color, display: 'block' }} />
              </span>
              <span className="bar-rate">{r.rate}%</span>
            </li>
          ))}
        </ol>

        <div className="card-foot">
          <span>출처: GenRank.com, {formatWeek(data.week)}</span>
          <span>{SITE.url.replace(/^https?:\/\//, '')}</span>
        </div>
      </div>

      <div className="actions">
        <button type="button" className="btn" onClick={share}>결과 공유하기</button>
        <button type="button" className="btn btn-ghost" onClick={saveImage} disabled={saving}>
          {saving ? '이미지 만드는 중' : '이미지로 저장'}
        </button>
        <Link href="/test/" className="btn btn-ghost wide">테스트 다시 하기</Link>
      </div>
      <p className="toast" role="status" aria-live="polite">{toast}</p>
      {result.tie && (
        <p className="small muted">1위 점수가 같은 AI가 있어서, 카테고리별 1위를 더 많이 차지한 AI를 결과로 골랐어요.</p>
      )}

      <h2 className="display section-title">카테고리별로 보면</h2>
      <ul className="picks">
        {result.categories.map((c) => (
          <li key={c.key} className="pick">
            <div className="pick-row">
              <a className="pick-brand" href={c.brandUrl} target="_blank" rel="noopener">{c.brandLabel}</a>
              <a className="pick-cat" href={c.url} target="_blank" rel="noopener">{c.label} 순위 보기</a>
            </div>
            <p className="pick-who">
              가장 자주 언급한 AI:{' '}
              {c.topSurfaces.map((s, i) => (
                <span key={s}>
                  <span className="mark" data-ai={s}>{typeName(s)}</span>
                  {i < c.topSurfaces.length - 1 ? ', ' : ''}
                </span>
              ))}
            </p>
          </li>
        ))}
      </ul>

      <h2 className="display section-title">이렇게 계산했어요</h2>
      <p className="small">
        GenRank.com이 매주 6개 AI 서비스에 같은 질문을 하고, 답변에 어떤 브랜드가 나오는지 셉니다.
        이 테스트는 최근 4주({formatWindow(data.categories[0]?.window)}) 동안 각 AI가 보기 브랜드들을 언급한 횟수로,
        내가 고른 브랜드가 그 AI의 언급에서 차지하는 비율을 구해 카테고리별로 평균했어요.
      </p>
      <div className="notice">
        <p>{QUALITY_NOTE}</p>
        <p>{CALC_NOTE}</p>
      </div>

      <SourceFooter data={data} />
    </main>
  );
}
