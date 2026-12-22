import type { Paper } from "./answers/extract.ts";

export interface PaperCount { model: string; total: number; phone: number; price: number; both: Paper[]; neither: number }

/** AI마다 지역 답변에 업체 전화번호와 금액을 적었는지 센다. 둘 다 적은 답변이 많은 순서 */
export function countPapers(papers: Paper[]): PaperCount[] {
  return [...Map.groupBy(papers, (p) => p.model)].map(([model, list]) => ({
    model, total: list.length,
    phone: list.filter((p) => p.phone).length,
    price: list.filter((p) => p.price).length,
    both: list.filter((p) => p.phone && p.price),
    neither: list.filter((p) => !p.phone && !p.price).length,
  })).sort((a, b) => b.both.length - a.both.length || b.phone - a.phone || b.price - a.price);
}
