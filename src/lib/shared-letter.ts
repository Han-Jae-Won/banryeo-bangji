let letter: string | null = null;

/** 주소의 #m= 뒤에 담겨 온 견적 문자. 없으면 null, 글 없이 왔으면 빈 글자. */
export function parseShared(hash: string): string | null {
  if (!hash.startsWith("#m=")) return null;
  try { return decodeURIComponent(hash.slice(3)).trim().slice(0, 2000); } catch { return ""; }
}

/** 문자가 주소나 방문 기록에 남지 않게 읽자마자 지운다. 화면이 다시 그려져도 같은 글을 돌려준다. */
export function sharedLetter(): string | null {
  const found = parseShared(location.hash);
  if (found !== null) {
    letter = found;
    history.replaceState(history.state, "", location.pathname + location.search);
  }
  return letter;
}
export const clearShared = () => { letter = null; };
