import { cache } from "react";
import "server-only";
import { catalog, loadAnswers, loadHome, snapshotAnswers, snapshotFacts, type Answers, type DataStatus } from "./genrank/load";
import { byVendor } from "./phones";
import type { Paper } from "./answers/extract";
import { ITEMS, type QuoteItem } from "./quotes/items";
import { judgePrice, marketOf, mid, vatOf, type Quote } from "./quotes/quotes";
import { sameElsewhere, type SameValue } from "./quotes/same";
import { countTerms, type TermCount } from "./quotes/terms";

export interface PriceRow {
  item: QuoteItem;
  low: number; high: number; middle: number; count: number;
  /** AI가 말한 가장 싼 값과 비싼 값 */
  min: number; max: number;
  /** 저장해 둔 주보다 가운데 값이 얼마나 달라졌는지. 같은 주면 null */
  moved: number | null;
  /** 지난 보통 범위의 가장 높은 값. 그때는 통과였는데 이번 주에는 반려면 그 단가, 아니면 null */
  flipped: number | null;
}
export interface Board { week: string; baseWeek: string; status: DataStatus; rows: PriceRow[]; phones: { vendors: number; agreed: number }; papers: Paper[]; vat: { total: number; said: Quote[] };
  /** 결재를 막는 말 네 가지를 AI가 값과 함께 밝힌 횟수 */
  terms: TermCount[];
  /** 도시를 바꿔 물었는데 같은 AI가 똑같이 말한 값 */
  same: { ranges: number; groups: SameValue[] } }

function toBoard(all: Answers[]): Board {
  const base = catalog.categories.map((c) => snapshotAnswers(c.key));
  const { week, status } = all.find((a) => a.status.source === "snapshot") ?? all[0];
  const rows = ITEMS.flatMap((item): PriceRow[] => {
    const i = catalog.categories.findIndex((c) => c.key === item.category);
    const now = marketOf(all[i].quotes, item.slug, null);
    if (!now) return [];
    const then = all[i].week === base[i].week ? null : marketOf(base[i].quotes, item.slug, null);
    const mids = now.quotes.map(mid);
    return [{ item, low: now.low, high: now.high, middle: now.middle, count: now.quotes.length, min: Math.min(...mids), max: Math.max(...mids), moved: then && now.middle - then.middle,
      flipped: then && judgePrice(item, now, then.high, 1).call === "pricey" ? then.high : null }];
  });
  // 저장본에는 010 번호가 빠져 있어, 하나라도 저장본이면 미리 세어 둔 수를 쓴다.
  const live = all.every((a) => a.status.source === "live");
  const vendors = live ? all.flatMap((a) => byVendor(a.phones)) : null;
  // 배관 추가금 같은 곁다리 값은 빼고, 견적 12종의 값만 본다.
  const values = all.flatMap((a) => a.quotes).filter((q) => ITEMS.some((i) => i.slug === q.item));
  return {
    week, status, rows, vat: { total: values.length, said: values.filter((q) => vatOf(q.text)) }, terms: countTerms(values), same: sameElsewhere(values), baseWeek: base[0].week,
    phones: vendors ? { vendors: vendors.length, agreed: vendors.filter((v) => v.phones[0].models.length > 1).length } : snapshotFacts,
    papers: (live ? all : base).flatMap((a) => a.papers),
  };
}
export const snapshotBoard = () => toBoard(catalog.categories.map((c) => snapshotAnswers(c.key)));
/** 순위 자료를 먼저 받은 뒤에 불러, 한꺼번에 몰려 분당 한도를 넘지 않게 한다. */
export const loadBoard = cache(async () => { await loadHome(); return toBoard(await Promise.all(catalog.categories.map((c) => loadAnswers(c.key)))); });
