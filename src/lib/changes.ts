import type { BoxQuote } from "./quote-box.ts";
import { itemOf } from "./quotes/items.ts";
import { judgePrice, marketOf, range, type PriceCall, type Quote } from "./quotes/quotes.ts";

/** 저장한 견적 한 건이 새 측정 주에 어떻게 달라졌는지. 도장이 바뀌었으면 to, 보통 범위만 움직였으면 ranges */
export interface Change { id: string; name: string; label: string; from: PriceCall; to: PriceCall; before: string; after: string }

/** 저장한 주와 같은 주이거나 달라진 것이 없으면 null */
export function changeOf(q: BoxQuote, data: { week: string; quotes: Quote[] } | undefined): Change | null {
  const item = itemOf(q.item);
  if (!item || !data || data.week <= q.week) return null;
  const market = marketOf(data.quotes, q.item, q.region || null);
  if (!market) return null;
  const to = judgePrice(item, market, q.total, q.qty).call;
  const after = `${item.per} ${range(market.low, market.high)}`;
  const before = q.low && q.high ? `${item.per} ${range(q.low, q.high)}` : "";
  if (to === q.call && (!before || before === after)) return null;
  return { id: q.id, name: q.name, label: item.label, from: q.call, to, before, after };
}
