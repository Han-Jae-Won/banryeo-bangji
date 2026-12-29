import { won } from "./quotes/quotes.ts";
import { localList } from "./local-list.ts";
import type { QuoteItem } from "./quotes/items.ts";
import type { PriceCall } from "./quotes/quotes.ts";

/** 비교견적함에 넣은 견적 한 장. week와 call은 넣을 때의 측정 주와 판정이다. */
export interface BoxQuote { id: string; item: string; region: string; name: string; total: number; qty: number; week: string; call: PriceCall;
  /** 넣을 때의 보통 범위. 다음 주에 얼마나 움직였는지 견준다. */
  low?: number; high?: number;
  /** 포렌식에서 나온 확인할 조건의 이름. 붙여 넣은 문자는 저장하지 않는다. */
  checks?: string[];
  /** 값이 나온 GenRank 질문의 slug */
  sources?: string[] }

/** 회사에서 흔히 요구하는 비교견적 수 */
export const FULL = 3;
export const quoteBox = localList<BoxQuote>(
  "banryeo:quote-box",
  (q) => typeof q.item === "string" && typeof q.name === "string" && q.total > 0 && q.qty > 0,
  () => 0,
);

export interface Bundle { item: string; region: string; quotes: BoxQuote[] }
/** 같은 일, 같은 지역끼리 묶고 단가가 낮은 순서로 놓는다. 평수가 달라도 단가로 견준다. */
export function bundle(list: BoxQuote[]): Bundle[] {
  const out: Bundle[] = [];
  for (const q of list) {
    const b = out.find((x) => x.item === q.item && x.region === q.region);
    if (b) b.quotes.push(q); else out.push({ item: q.item, region: q.region, quotes: [q] });
  }
  for (const b of out) b.quotes.sort((x, y) => x.total / x.qty - y.total / y.qty);
  return out.reverse();
}

export const CALL_LABEL: Record<PriceCall, string> = { approve: "승인", pricey: "반려", cheap: "보류" };

/** 승인된 견적 가운데 단가가 가장 낮은 것. 너무 싼 견적은 빠진 항목을 물어보기 전에는 고르지 않는다. */
export const pickOf = <T extends { call: PriceCall | null }>(rows: T[]): T | null => rows.find((r) => r.call === "approve") ?? null;

/** 결재 문서에 붙이는 비교견적표 */
export function compareMemo(item: QuoteItem, place: string, rows: { quote: BoxQuote; call: PriceCall | null }[], usual: string, week: string): string {
  const pick = pickOf(rows);
  return [
    `[비교견적] ${place && `${place} `}${item.label}, 업체 ${rows.length}곳`,
    ...rows.map(({ quote: q, call }, i) => `${i + 1}. ${q.name}: ${won(q.total)}${item.qty ? ` (${item.per} ${won(q.total / q.qty)})` : ""}${call ? `, ${CALL_LABEL[call]}` : ""}${q.checks?.length ? `, 확인할 것: ${q.checks.join(", ")}` : ""}`),
    `AI 답변에 나온 보통 범위: ${usual}`,
    pick ? `검토 의견: 보통 범위 안에서 가장 낮은 ${pick.quote.name} 견적을 올립니다.` : "검토 의견: 보통 범위 안의 견적이 없어 조정이나 추가 견적이 필요합니다.",
    `측정 주 ${week}, 출처: GenRank.com. 범위는 AI 답변 문장에서 반려방지가 계산한 값이며 검증된 시세가 아님`,
  ].join("\n");
}
