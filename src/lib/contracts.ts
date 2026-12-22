import { localList } from "./local-list";

/** 맡긴 일과 끝나는 날. 이 브라우저에만 저장한다. */
export interface Contract { id: string; item: string; region: string; name: string; total: number; qty: number; end: string }

export const contracts = localList<Contract>(
  "banryeo:contracts",
  (c) => typeof c.item === "string" && typeof c.total === "number" && /^\d{4}-\d{2}-\d{2}$/.test(c.end),
  (a, b) => a.end.localeCompare(b.end),
);

const DAY = 86_400_000;
const time = (date: string) => Date.parse(`${date}T00:00:00Z`);
export const daysLeft = (end: string, today: string) => Math.round((time(end) - time(today)) / DAY);
/** 한국 날짜로 오늘 */
export const todayKst = (now = Date.now()) => new Date(now + 9 * 3_600_000).toISOString().slice(0, 10);
export const addDays = (date: string, n: number) => new Date(time(date) + n * DAY).toISOString().slice(0, 10);
/** 오늘보다 뒤에 오는 첫 월요일. 새 값은 일요일에 나온다. */
export const nextMonday = (today: string) => addDays(today, ((8 - new Date(time(today)).getUTCDay()) % 7) || 7);
/** 견적을 다시 받기 시작할 날. 끝나기 30일 전이고, 이미 지났으면 내일 */
export function renewDay(end: string, today: string): string {
  const day = addDays(end, -30);
  return day > today ? day : addDays(today, 1);
}
export const dayName = (date: string) => { const [y, m, d] = date.split("-").map(Number); return `${y}년 ${m}월 ${d}일`; };
