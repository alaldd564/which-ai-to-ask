// 선택 ↔ URL 파라미터 p 인코딩
// 형식: "1" + 카테고리 순서대로 선택지 번호 한 글자(0~9)씩. 예) p=1031240213
//   - 앞의 "1" 은 형식 버전. 카테고리·선택지 구성이 바뀌면 버전을 올려 옛 링크를 안전하게 거부
//   - 선택지는 카테고리당 최대 10개(0~9)
// decode 는 형식이 틀리면 null → 화면에서 "테스트 처음으로" 안내

export const PICKS_VERSION = '1';

/** picks { [categoryKey]: brandId } → "1…" (모든 카테고리를 골랐을 때만) */
export function encodePicks(data, picks) {
  const cats = data?.categories ?? [];
  if (cats.length === 0) return null;
  let out = PICKS_VERSION;
  for (const c of cats) {
    const i = c.brands.findIndex((b) => b.id === picks?.[c.key]);
    if (i < 0 || i > 9) return null;
    out += String(i);
  }
  return out;
}

/** "1…" → picks { [categoryKey]: brandId } 또는 null */
export function decodePicks(data, p) {
  const cats = data?.categories ?? [];
  if (typeof p !== 'string' || cats.length === 0) return null;
  if (!/^\d+$/.test(p) || p[0] !== PICKS_VERSION || p.length !== cats.length + 1) return null;
  const picks = {};
  for (let k = 0; k < cats.length; k++) {
    const brand = cats[k].brands[Number(p[k + 1])];
    if (!brand) return null;
    picks[cats[k].key] = brand.id;
  }
  return picks;
}
