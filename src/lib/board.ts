import keptJson from "@/data/kept.json";
import { cache } from "react";
import "server-only";
import { catalog, loadAnswers, loadHome, snapshotAnswers, snapshotFacts, type Answers, type DataStatus } from "./genrank/load";
import { keptOf, type Kept } from "./kept";
import { byVendor } from "./phones";
import type { Paper } from "./answers/extract";
import { ITEMS, type QuoteItem } from "./quotes/items";
import { marketOf, mid, vatOf, type Quote } from "./quotes/quotes";

export interface PriceRow {
  item: QuoteItem;
  low: number; high: number; middle: number; count: number;
  /** AI가 말한 가장 싼 값과 비싼 값 */
  min: number; max: number;
  /** 저장해 둔 주보다 가운데 값이 얼마나 달라졌는지. 같은 주면 null */
  moved: number | null;
}
export interface Board { week: string; baseWeek: string; status: DataStatus; rows: PriceRow[]; phones: { vendors: number; agreed: number }; papers: Paper[]; vat: { total: number; said: Quote[] };
  /** 저장해 둔 주에 AI가 말한 값이 새 주에도 그대로인지. 새 주의 자료가 아직 없으면 미리 세어 둔 것 */
  kept: Kept }

function toBoard(all: Answers[]): Board {
  const base = catalog.categories.map((c) => snapshotAnswers(c.key));
  const { week, status } = all.find((a) => a.status.source === "snapshot") ?? all[0];
  const rows = ITEMS.flatMap((item): PriceRow[] => {
    const i = catalog.categories.findIndex((c) => c.key === item.category);
    const now = marketOf(all[i].quotes, item.slug, null);
    if (!now) return [];
    const then = all[i].week === base[i].week ? null : marketOf(base[i].quotes, item.slug, null);
    const mids = now.quotes.map(mid);
    return [{ item, low: now.low, high: now.high, middle: now.middle, count: now.quotes.length, min: Math.min(...mids), max: Math.max(...mids), moved: then && now.middle - then.middle }];
  });
  // 저장본에는 010 번호가 빠져 있어, 하나라도 저장본이면 미리 세어 둔 수를 쓴다.
  const live = all.every((a) => a.status.source === "live");
  const vendors = live ? all.flatMap((a) => byVendor(a.phones)) : null;
  // 배관 추가금 같은 곁다리 값은 빼고, 견적 12종의 값만 본다.
  const values = all.flatMap((a) => a.quotes).filter((q) => ITEMS.some((i) => i.slug === q.item));
  const kept = live && week > base[0].week ? keptOf(base.flatMap((a) => a.quotes), all.flatMap((a) => a.quotes), base[0].week, week) : (keptJson as unknown as Kept);
  return {
    kept, week, status, rows, vat: { total: values.length, said: values.filter((q) => vatOf(q.text)) }, baseWeek: base[0].week,
    phones: vendors ? { vendors: vendors.length, agreed: vendors.filter((v) => v.phones[0].models.length > 1).length } : snapshotFacts,
    papers: (live ? all : base).flatMap((a) => a.papers),
  };
}
export const snapshotBoard = () => toBoard(catalog.categories.map((c) => snapshotAnswers(c.key)));
/** 순위 자료를 먼저 받은 뒤에 불러, 한꺼번에 몰려 분당 한도를 넘지 않게 한다. */
export const loadBoard = cache(async () => { await loadHome(); return toBoard(await Promise.all(catalog.categories.map((c) => loadAnswers(c.key)))); });
