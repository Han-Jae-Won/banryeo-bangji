/** 맡긴 일과 끝나는 날. 이 브라우저에만 저장한다. */
export interface Contract { id: string; item: string; region: string; name: string; total: number; qty: number; end: string }

const KEY = "banryeo:contracts";
const EVENT = "banryeo:contracts-changed";
const NONE: Contract[] = [];
let cache: { raw: string | null; list: Contract[] } = { raw: null, list: NONE };

const valid = (c: Contract) => c && typeof c.item === "string" && typeof c.total === "number" && /^\d{4}-\d{2}-\d{2}$/.test(c.end);

export function readContracts(): Contract[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw !== cache.raw) {
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      cache = { raw, list: Array.isArray(parsed) ? parsed.filter(valid) : NONE };
    }
    return cache.list;
  } catch {
    return NONE;
  }
}
export const noContracts = () => NONE;

function write(list: Contract[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify([...list].sort((a, b) => a.end.localeCompare(b.end))));
    window.dispatchEvent(new Event(EVENT));
    return true;
  } catch {
    return false;
  }
}
export const addContract = (c: Contract) => write([...readContracts().filter((x) => x.id !== c.id), c]);
export const removeContract = (id: string) => write(readContracts().filter((c) => c.id !== id));
export function subscribeContracts(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(EVENT, onChange); window.removeEventListener("storage", onChange); };
}

const DAY = 86_400_000;
const time = (date: string) => Date.parse(`${date}T00:00:00Z`);
export const daysLeft = (end: string, today: string) => Math.round((time(end) - time(today)) / DAY);
/** 한국 날짜로 오늘 */
export const todayKst = (now = Date.now()) => new Date(now + 9 * 3_600_000).toISOString().slice(0, 10);
export const addDays = (date: string, n: number) => new Date(time(date) + n * DAY).toISOString().slice(0, 10);
/** 견적을 다시 받기 시작할 날. 끝나기 30일 전이고, 이미 지났으면 내일 */
export function renewDay(end: string, today: string): string {
  const day = addDays(end, -30);
  return day > today ? day : addDays(today, 1);
}
export const dayName = (date: string) => { const [y, m, d] = date.split("-").map(Number); return `${y}년 ${m}월 ${d}일`; };
