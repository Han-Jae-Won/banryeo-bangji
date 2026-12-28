import type { Quote } from "./quotes.ts";

/** 도시 이름을 바꿔 물었는데 같은 AI가 똑같은 범위로 답한 값 */
export interface SameValue { item: string; model: string; low: number; high: number; said: Quote[] }

const key = (q: Quote) => [q.item, q.model, q.low, q.high].join();

/**
 * 지역 질문의 답변에서 "얼마~얼마"로 적힌 범위만 본다. 한 값짜리는 우연히 겹치기 쉬워 세지 않는다.
 * ranges는 살펴본 범위의 수, groups는 두 도시 이상에서 똑같이 나온 범위다.
 */
export function sameElsewhere(quotes: Quote[]): { ranges: number; groups: SameValue[] } {
  const ranges = quotes.filter((q) => q.region && q.low < q.high);
  const by = new Map<string, Quote[]>();
  for (const q of ranges) {
    const seen = by.get(key(q)) ?? [];
    if (!seen.some((x) => x.region === q.region)) by.set(key(q), [...seen, q]);
  }
  const groups = [...by.values()].filter((said) => said.length > 1)
    .map((said) => ({ item: said[0].item, model: said[0].model, low: said[0].low, high: said[0].high, said }))
    .sort((a, b) => b.said.length - a.said.length || b.high - a.high);
  return { ranges: ranges.length, groups };
}
