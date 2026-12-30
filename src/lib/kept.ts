import { ITEMS } from "./quotes/items.ts";
import { judgePrice, marketOf, type PriceCall, type Quote } from "./quotes/quotes.ts";

type Span = [low: number, high: number];
/** 같은 AI가 같은 질문에 두 주 모두 "얼마~얼마"를 하나씩 말했는데 서로 다른 경우 */
export interface Turned { item: string; model: string; question: string; region: string | null; before: Span; after: Span }
/** 같은 금액인데 두 주의 값으로 찍은 도장이 서로 다른 경우. 금액은 단위당 원 */
export interface Flip { item: string; unit: number; from: PriceCall; to: PriceCall }
export interface Kept {
  from: string; to: string;
  /** 앞 주에 AI가 말한 값의 수와, 그 가운데 뒤 주에도 같은 AI가 같은 질문에 똑같이 말한 수 */
  total: number; kept: number;
  /** 같은 AI가 같은 질문에 두 주 모두 값을 말한 답변의 수와, 그 가운데 값이 모두 똑같은 수 */
  both: number; same: number;
  turned: Turned[]; flips: Flip[];
}

/** 값이 이보다 적으면 도장이 바뀐 예로 들지 않는다. */
const MANY = 10;
const spot = (q: Quote) => [q.item, q.model, q.question].join("|");
const value = (q: Quote) => [spot(q), q.low, q.high].join("|");

/** AI가 앞 주에 말한 값이 뒤 주의 답변에도 남아 있는지 센다. */
export function keptOf(before: Quote[], after: Quote[], from: string, to: string): Kept {
  const main = (q: Quote) => ITEMS.some((i) => i.slug === q.item);
  const old = before.filter(main), now = after.filter(main);
  const said = new Set(now.map(value));
  const a = Map.groupBy(old, spot), b = Map.groupBy(now, spot);
  const pairs = [...a].flatMap(([key, was]) => { const is = b.get(key); return is ? [{ was, is }] : []; });
  const shape = (quotes: Quote[]) => quotes.map(value).sort().join();
  const far = (t: Turned) => { const r = (t.after[0] + t.after[1]) / (t.before[0] + t.before[1]); return Math.max(r, 1 / r); };
  const turned = pairs.filter((p) => p.was.length === 1 && p.is.length === 1 && [...p.was, ...p.is].every((q) => q.low < q.high) && shape(p.was) !== shape(p.is))
    .map(({ was: [w], is: [i] }): Turned => ({ item: w.item, model: w.model, question: w.question, region: w.region, before: [w.low, w.high], after: [i.low, i.high] }))
    .sort((x, y) => far(y) - far(x));
  const flips = ITEMS.flatMap((item): Flip[] => {
    const was = marketOf(old, item.slug, null), is = marketOf(now, item.slug, null);
    if (!was || !is || Math.min(was.quotes.length, is.quotes.length) < MANY) return [];
    // 한쪽 주에서 딱 통과하던 가장 높은 단가를 다른 주의 값으로 다시 판정한다.
    return [was.high, is.high].map((unit) => ({ item: item.slug, unit, from: judgePrice(item, was, unit, 1).call, to: judgePrice(item, is, unit, 1).call })).filter((f) => f.from !== f.to).slice(0, 1);
  }).sort((x, y) => Number(y.to === "pricey") - Number(x.to === "pricey"));
  return { from, to, total: old.length, kept: old.filter((q) => said.has(value(q))).length, both: pairs.length, same: pairs.filter((p) => shape(p.was) === shape(p.is)).length, turned, flips };
}

