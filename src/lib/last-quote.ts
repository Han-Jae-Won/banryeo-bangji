/** 지난번에 판정한 견적. 다시 온 사람은 그 주의 값으로 바로 다시 판정한다. 이 브라우저에만 저장하고, 붙여 넣은 문자는 저장하지 않는다. */
export interface LastQuote { item: string; region: string; total: number; qty: number; week: string; call: string }

const KEY = "banryeo:last-quote";
let cache: { raw: string | null; quote: LastQuote | null } = { raw: null, quote: null };

export function readLastQuote(): LastQuote | null {
  try {
    const raw = sessionStart();
    if (raw !== cache.raw) {
      const v = raw ? JSON.parse(raw) : null;
      cache = { raw, quote: typeof v?.item === "string" && typeof v?.region === "string" && v?.total > 0 && v?.qty > 0 ? v : null };
    }
    return cache.quote;
  } catch {
    return null;
  }
}
/** 이번에 적는 동안 안내가 바뀌지 않도록, 화면을 연 순간의 값을 쓴다. */
let opened: string | null | undefined;
function sessionStart() { return (opened === undefined ? (opened = localStorage.getItem(KEY)) : opened); }

export const noLastQuote = () => null;
export const keepLastQuote = () => () => {};
export function saveLastQuote(q: LastQuote) {
  try { readLastQuote(); localStorage.setItem(KEY, JSON.stringify(q)); } catch { /* 저장하지 못해도 판정은 된다 */ }
}
