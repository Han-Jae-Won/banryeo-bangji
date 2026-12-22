import type { Editions } from "./genrank/load";
import { regionalMentions } from "./verdict/rules";

export interface BrandRow { category: string; region: string; asked: number; said: number; aiCount: number }
export interface Brand {
  id: string; slug: string | null; name: string;
  /** 전국 순위에 든 업종 */
  ranks: { category: string; weeks: string[]; ranks: (number | null)[] }[];
  rows: BrandRow[];
}

/** slug나 id로 업체를 찾아, 순위에 든 업종의 모든 지역 답변을 모은다. 지역 업체는 자기 지역만 나온다. */
export function findBrand({ editions }: Editions, key: string): Brand | null {
  let brand: Brand | null = null;
  for (const { category: c, regions } of editions) {
    const v = c.vendors.find((x) => x.slug === key || x.id === key);
    if (v) {
      brand ??= { id: v.id, slug: v.slug, name: v.name, ranks: [], rows: [] };
      brand.ranks.push({ category: c.category, weeks: c.weeks, ranks: v.ranks });
      for (const r of regions) brand.rows.push(row(c.category, r.region, r.trials, regionalMentions(r, v.id) ?? []));
      continue;
    }
    for (const r of regions) {
      const local = r.vendors.find((x) => x.slug === key || x.id === key);
      if (!local) continue;
      brand ??= { id: local.id, slug: local.slug, name: local.name, ranks: [], rows: [] };
      brand.rows.push(row(c.category, r.region, r.trials, local.mentions));
    }
  }
  return brand;
}

function row(category: string, region: string, trials: number[], mentions: number[]): BrandRow {
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  return { category, region, asked: sum(trials), said: sum(mentions), aiCount: mentions.filter((m) => m > 0).length };
}
