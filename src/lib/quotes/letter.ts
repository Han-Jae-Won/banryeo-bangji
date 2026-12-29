import { EXTRAS, itemOf, type QuoteItem } from "./items.ts";
import { marketOf, range, won, type Market, type PriceVerdict, type Quote } from "./quotes.ts";

/** 업체가 보낸 견적 문자를 읽는다. 브라우저 안에서만 돌고, 문자는 어디로도 보내지 않는다. */
export interface Letter {
  item: string | null;
  region: string | null;
  qty: number | null;
  total: number | null;
  /** 총액으로 읽은 글자의 자리 */
  at: [start: number, end: number] | null;
}
export interface Mark { start: number; end: number; kind: "total" | "extra" | "ask"; note: string; tone: "bad" | "good";
  /** 이 말을 두고 업체에 물어볼 한 문장 */
  ask?: string }

interface Found { start: number; end: number; value: number }

const MONEY = /(\d[\d,]*(?:\.\d+)?)\s?(억|천만|백만|만|천)?(?:\s?(\d[\d,]*)\s?(만|천)?)?\s?(원)?/g;
const SCALE: Record<string, number> = { 억: 1e8, 천만: 1e7, 백만: 1e6, 만: 1e4, 천: 1e3 };
const num = (s: string) => Number(s.replaceAll(",", ""));

/** "48만원", "48만", "480,000원", "480000"을 찾는다. 평수나 날짜, 전화번호 같은 숫자는 거른다. */
export function findMoney(text: string): Found[] {
  const out: Found[] = [];
  for (const m of text.matchAll(MONEY)) {
    const [all, a, unit, b, unit2, wonMark] = m;
    if (!unit && !wonMark && !/^\d{1,3}(,\d{3})+$/.test(a) && !/^[1-9]\d*0{3}$/.test(a)) continue;
    if (/[\d-]$/.test(text.slice(0, m.index)) || /^\s?(?:-\d|년|평|명|인분|대|층|시|개월|㎡)/.test(text.slice(m.index + all.length))) continue;
    // "48만 30평"처럼 뒤 숫자가 금액이 아니면 앞부분만 쓴다.
    const joined = b && (unit2 || wonMark);
    const head = b && !joined ? all.slice(0, all.lastIndexOf(b)).trimEnd() : all.trimEnd();
    const value = num(a) * (unit ? SCALE[unit] : 1) + (joined ? num(b) * (unit2 ? SCALE[unit2] : 1) : 0);
    if (value >= 1_000) out.push({ start: m.index, end: m.index + head.length, value });
  }
  return out;
}

const KINDS: [RegExp, string, RegExp?][] = [
  [/스탠드/, "aircon-stand", /청소|세척/], [/벽걸이|에어컨/, "aircon-wall", /청소|세척/],
  [/법인[\s\S]*기장|기장[\s\S]*법인/, "bookkeeping-company"], [/기장/, "bookkeeping"], [/노무/, "labor-visit"],
  [/케이터링|뷔페|부페|도시락|다과|핑거푸드/, "catering"],
  [/(?:방역|해충|바퀴|소독)[\s\S]*(?:월(?! ?\d+ ?일)|매달|정기)|(?:월(?! ?\d+ ?일)|매달|정기)[\s\S]*(?:방역|해충|소독)/, "pest-monthly"], [/방역|해충|바퀴/, "pest-once"],
  [/인테리어|리모델링/, "remodeling"], [/청소/, "move-in-cleaning", /사무실|정기/],
  [/이사[\s\S]*(?<![\d.])5톤|(?<![\d.])5톤[\s\S]*이사/, "moving-5t"], [/이사[\s\S]*(?:(?<![\d.])1톤|원룸)|(?:(?<![\d.])1톤|원룸)[\s\S]*이사/, "moving-1t"],
];
const QTY: Record<string, RegExp> = { 평: /(\d+(?:\.\d+)?)\s?평/, 명: /(\d+)\s?(?:명|인분|인(?!당))/, 대: /(\d+)\s?대/ };

/** regions는 "부산" 같은 짧은 이름에서 slug로 가는 표 */
export function readLetter(text: string, regions: Record<string, string>): Letter {
  const kind = KINDS.find(([yes, , no]) => yes.test(text) && !no?.test(text))?.[1] ?? null;
  const region = Object.entries(regions).find(([name]) => text.includes(name))?.[1] ?? null;
  const item = kind ? itemOf(kind)! : null;
  const asked = item?.qty && text.match(QTY[item.qty.unit]);
  const qty = asked ? Number(asked[1]) : null;

  const score = ({ start, end, value }: Found) => {
    const before = text.slice(Math.max(0, start - 14), start).split("\n").at(-1)!;
    const after = text.slice(end, end + 12).split("\n")[0];
    if (/(?:추가|별도|출장비|세팅비|배관|사다리차?|조정료|계약금|선금|m당)[^\d,.]*$/.test(before) || /^\s*(?:추가|별도)/.test(after)) return -1;
    return (/(?:총|합계|견적|금액|비용|기장료|합)[^\d]*$/.test(before) ? 1e12 : 0) + value;
  };
  const best = findMoney(text).map((f) => ({ f, s: score(f) })).filter((x) => x.s >= 0).sort((a, b) => b.s - a.s)[0]?.f;
  if (!best) return { item: kind, region, qty, total: null, at: null };
  const perUnit = item?.qty && /(?:평당|인당|1인|대당|1대)[^\d]{0,6}$/.test(text.slice(0, best.start));
  return { item: kind, region, qty, total: perUnit ? Math.round(best.value * (qty ?? item.qty!.initial)) : best.value, at: [best.start, best.end] };
}

/** 금액은 정해지지 않았는데 나중에 돈이 붙는 말. 부장님이 물어볼 말을 옆에 적는다. */
const TRAPS: [RegExp, (total: number) => string, (words: string) => string][] = [
  [/(?:부가세|VAT|vat)\s?(?:는|은)?\s?(?:별도|미포함|제외)/, (t) => `그럼 ${won(t * 1.1)}이네`, () => "부가세를 더한 총액을 적어 주세요."],
  [/(?:당일|현장)[^\n.,]{0,14}(?:추가|변동|달라|올라)[^\n.,]{0,8}/, () => "당일에 더 달라면 어떡해?", () => "당일에 금액이 늘어나는 경우가 있다면 어떤 때 얼마인지 미리 적어 주세요."],
  [/(?<=\d\s?(?:만|천)?\s?원?\s?)부터/, () => "그래서 끝은 얼마인데?", () => "시작 가격 말고 모두 더한 금액을 적어 주세요."],
  [/[가-힣A-Za-z·]+(?: [가-힣]+)?\s?(?:은|는|비용은|비용)?\s?(?:별도|추가\s?(?:요금|비용|금)(?:\s?있음)?)/, () => "이건 얼마?", (w) => `‘${w}’ 부분은 금액이 얼마인지 숫자로 적어 주세요.`],
  [/[가-힣]+(?: [가-힣]+)?\s?(?:협의|추후\s?(?:결정|안내|통보))/, () => "언제 정하는데?", (w) => `‘${w}’ 부분은 계약하기 전에 어떻게 할지 정해서 적어 주세요.`],
  [/(?:선금|선불|전액\s?입금)[^\n.,]{0,8}/, () => "다 끝나고 주면 안 돼?", () => "대금은 일이 끝난 것을 확인한 뒤에 드려도 될까요?"],
  [/현금[^\n.,]{0,8}/, () => "세금계산서는 되고?", () => "현금으로 내더라도 세금계산서나 현금영수증을 받을 수 있는지 알려 주세요."],
];

/** 문자 위에 빨간펜으로 적을 것들. 서로 겹치면 먼저 찾은 것을 남긴다. */
export function markLetter(text: string, letter: Letter, item: QuoteItem, market: Market | null, verdict: PriceVerdict | null, extras: Quote[]): Mark[] {
  const marks: Mark[] = [];
  const free = (s: number, e: number) => marks.every((m) => e <= m.start || s >= m.end);
  if (letter.at && market && verdict) {
    const [start, end] = letter.at;
    marks.push({
      start, end, kind: "total", tone: verdict.call === "approve" ? "good" : "bad",
      note: verdict.call === "pricey" ? `${won(verdict.over)} 비싸` : verdict.call === "cheap" ? "너무 싼데?" : "이 값이면 됐어",
    });
  }
  for (const m of findMoney(text)) {
    if (!free(m.start, m.end)) continue;
    const before = text.slice(Math.max(0, m.start - 16), m.start).split("\n").at(-1)!;
    const kind = EXTRAS.find((e) => e.category === item.category && (e.slug === "pipe" ? /배관/ : /출장|세팅/).test(before));
    const usual = kind && marketOf(extras, kind.slug, null);
    if (!usual) continue;
    const high = m.value > usual.high * 1.02;
    marks.push({ start: m.start, end: m.end, kind: "extra", tone: high ? "bad" : "good", note: high ? `보통 ${range(usual.low, usual.high)}이야` : "이건 보통이네",
      ...(high && { ask: `추가금 ${won(m.value)}은 AI 답변에 나온 ${range(usual.low, usual.high)}보다 높은데, 조정이 가능할까요?` }) });
  }
  for (const [re, note, ask] of TRAPS) {
    for (const m of text.matchAll(new RegExp(re, "g"))) {
      const end = m.index + m[0].trimEnd().length;
      // "조정료 별도 50만원"처럼 금액을 밝혔으면 묻지 않는다.
      if (/별도|추가/.test(m[0]) && /^[ :]*\d/.test(text.slice(end))) continue;
      if (free(m.index, end)) marks.push({ start: m.index, end, kind: "ask", tone: "bad", note: note(letter.total ?? 0), ask: ask(text.slice(m.index, end)) });
    }
  }
  return marks.sort((a, b) => a.start - b.start).slice(0, 8);
}
