import "server-only";
import { loadAnswers, snapshotAnswers, type Answers, type DataStatus } from "../genrank/load";
import { EXTRAS, itemOf } from "./items";
import type { Quote } from "./quotes";

export interface ItemQuotes { item: string; week: string; quotes: Quote[];
  /** 같은 업종의 추가 비용 */
  extras: Quote[]; status: DataStatus }

const only = (item: string, a: Answers): ItemQuotes => ({ item, week: a.week, status: a.status, quotes: a.quotes.filter((q) => q.item === item), extras: a.quotes.filter((q) => EXTRAS.some((e) => e.slug === q.item)) });

export async function loadItem(slug: string): Promise<ItemQuotes | null> {
  const item = itemOf(slug);
  return item ? only(slug, await loadAnswers(item.category)) : null;
}
export const snapshotItem = (slug: string) => only(slug, snapshotAnswers(itemOf(slug)!.category));
