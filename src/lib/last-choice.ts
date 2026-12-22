/** 지난번에 고른 지역과 업종. 다시 온 사람은 같은 자리에서 이번 주 답을 본다. 이 브라우저에만 저장한다. */
export interface Choice { region: string; category: string }

const KEY = "banryeo:last";
let cache: { raw: string | null; choice: Choice | null } = { raw: null, choice: null };

export function readLast(): Choice | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw !== cache.raw) {
      const v = raw ? JSON.parse(raw) : null;
      cache = { raw, choice: typeof v?.region === "string" && typeof v?.category === "string" ? v : null };
    }
    return cache.choice;
  } catch {
    return null;
  }
}
export const noLast = () => null;
export function saveLast(choice: Choice) {
  try { localStorage.setItem(KEY, JSON.stringify(choice)); } catch { /* 저장하지 못해도 고르기는 된다 */ }
}
export function subscribeLast(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}
