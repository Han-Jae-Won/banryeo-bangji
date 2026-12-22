import type { CategoryEdition } from "./genrank/types.ts";

/** 지난 측정 주와 견줘 전국 순위가 달라진 업체 */
export interface Move { category: string; vendor: { id: string; slug: string | null; name: string }; from: number; to: number }

/** 상위권에서 크게 움직인 순서. 한 업종이 목록을 다 차지하지 않게 업종마다 하나만 고른다. */
export function findMoves(categories: CategoryEdition[]): Move[] {
  const weight = (m: Move) => Math.abs(m.to - m.from) / Math.min(m.from, m.to);
  return categories
    .flatMap((c) => {
      const moved = c.vendors.flatMap((v): Move[] => {
        const [from, to] = v.ranks.slice(-2);
        return from && to && from !== to && Math.min(from, to) <= 10
          ? [{ category: c.category, vendor: { id: v.id, slug: v.slug, name: v.name }, from, to }] : [];
      });
      return moved.sort((a, b) => weight(b) - weight(a)).slice(0, 1);
    })
    .sort((a, b) => weight(b) - weight(a));
}
