// 공유 미리보기(OG) 이미지 공통 틀. next/og ImageResponse(빌드 때 정적 생성)로 그린다.
// 한글 글꼴은 빌드 때 Google Fonts에서 이 이미지에 쓰인 글자만 받아 온다(OFL 글꼴, 저장소에 파일을 두지 않음).
// 받지 못하면 글꼴 없이 그려서 빌드가 멈추지 않게 한다.
import { ImageResponse } from 'next/og';
import { TYPES, SITE, formatWeek } from '@/lib/site';

export const OG_SIZE = { width: 1200, height: 630 };

async function googleFont(family, weight, text) {
  try {
    const css = await (await fetch(
      `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&text=${encodeURIComponent(text)}`,
    )).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    const res = await fetch(url);
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

/**
 * @param title 큰 제목 (Black Han Sans)
 * @param rows [{ ai: surfaceKey, left: string, right: string, hide?: 검은 펜 길이 }] 형광펜 줄. ai가 없으면 색을 칠하지 않는다 (가려야 할 때)
 * @param week 측정 주차
 */
export async function ogImage({ title, rows, week, note = '' }) {
  const foot = `${SITE.name} · 데이터: GenRank.com · ${formatWeek(week)}`;
  const bodyText = rows.map((r) => r.left + r.right).join('') + foot + note;
  const [display, body] = await Promise.all([
    googleFont('Black Han Sans', 400, title),
    googleFont('IBM Plex Sans KR', 700, bodyText),
  ]);
  const fonts = [
    display && { name: 'Display', data: display, weight: 400, style: 'normal' },
    body && { name: 'Body', data: body, weight: 700, style: 'normal' },
  ].filter(Boolean);

  const tight = rows.length > 5;
  const titleSize = title.length > 22 ? 54 : title.length > 18 ? 64 : 76;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#F7F8FA', color: '#1B2030', padding: '64px 72px', fontFamily: 'Body' }}>
        <div style={{ display: 'flex', fontFamily: 'Display', fontSize: titleSize, lineHeight: 1.15, letterSpacing: -1 }}>{title}</div>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: tight ? 28 : 40, gap: tight ? 6 : 14 }}>
          {rows.map((r) => (
            <div key={r.left + r.right} style={{ display: 'flex', alignItems: 'center', fontSize: tight ? 31 : 34 }}>
              <div style={{ display: 'flex', width: 300, color: '#5B6275' }}>{r.left}</div>
              {r.hide && <div style={{ display: 'flex', width: r.hide, height: 30, marginRight: 18, background: '#1B2030', transform: 'rotate(-1deg)' }} />}
              <div style={{ display: 'flex', padding: '0 10px', background: !r.ai ? 'transparent' : `linear-gradient(transparent 40%, ${TYPES[r.ai]?.color ?? '#FFE14D'} 40%, ${TYPES[r.ai]?.color ?? '#FFE14D'} 92%, transparent 92%)` }}>{r.right}</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', marginTop: 'auto', flexDirection: note.length > 16 ? 'column-reverse' : 'row', gap: 4, justifyContent: 'space-between', fontSize: 24, color: '#5B6275', borderTop: '2px solid #DDE1EA', paddingTop: 20 }}>
          <span>{foot}</span>
          <span>{note}</span>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts },
  );
}

/** 약속 공유 그림: 두 화살표가 가운데 검은 펜 자국(카페)을 가리킨다. 카페 이름도 방향도 드러내지 않는다 */
export async function ogMeet({ title, sub, week }) {
  const foot = `${SITE.name} · 데이터: GenRank.com · ${formatWeek(week)}`;
  const [display, body] = await Promise.all([googleFont('Black Han Sans', 400, title), googleFont('IBM Plex Sans KR', 700, `${sub}${foot}나친구`)]);
  const fonts = [display && { name: 'Display', data: display, weight: 400, style: 'normal' }, body && { name: 'Body', data: body, weight: 700, style: 'normal' }].filter(Boolean);
  const arrow = (deg) => <svg width="120" height="120" viewBox="-30 -30 60 60"><path d="M0 -24 L19 18 L0 8 L-19 18 Z" fill="#fff" transform={`rotate(${deg})`} /></svg>;
  const who = (name, deg) => <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: 34 }}>{arrow(deg)}<span>{name}</span></div>;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#1B2030', color: '#fff', padding: '60px 72px', fontFamily: 'Body' }}>
        <div style={{ display: 'flex', fontFamily: 'Display', fontSize: title.length > 14 ? 82 : 96, lineHeight: 1.1, letterSpacing: -1 }}>{title}</div>
        <div style={{ display: 'flex', fontSize: 34, marginTop: 14, color: '#C9CFDE' }}>{sub}</div>
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'space-between', padding: '0 40px' }}>
          {who('나', 90)}
          <svg width="560" height="110" viewBox="0 0 560 110"><path d="M10 34 C120 18 300 46 548 26 M14 74 C200 58 380 88 544 68" stroke="#fff" strokeWidth="44" fill="none" /></svg>
          {who('친구', -90)}
        </div>
        <div style={{ display: 'flex', fontSize: 24, color: '#C9CFDE' }}>{foot}</div>
      </div>
    ),
    { ...OG_SIZE, fonts },
  );
}
