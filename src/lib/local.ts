import { REGION_PASS } from "./verdict/questions.ts";
import type { CategoryEdition, RegionEdition } from "./genrank/types.ts";
import { regionalMentions } from "./verdict/rules.ts";

export interface LocalVendor { id: string; slug: string | null; name: string; rank: number | null; said: number; aiCount: number }

/** 지역 질문 하나의 업체를 결재 관점으로 나눈다. */
export function sortLocal(c: CategoryEdition, r: RegionEdition) {
  const count = (m: number[]) => ({ said: m.reduce((a, b) => a + b, 0), aiCount: m.filter((x) => x > 0).length });
  const known = new Set(c.vendors.map((v) => v.id));
  const national = c.vendors.map((v): LocalVendor => ({
    id: v.id, slug: v.slug, name: v.name, rank: v.ranks.at(-1) ?? null, ...count(regionalMentions(r, v.id) ?? []),
  }));
  const local = r.vendors.filter((v) => !v.nationalId || !known.has(v.nationalId))
    .map((v): LocalVendor => ({ id: v.id, slug: v.slug, name: v.name, rank: null, ...count(v.mentions) }));
  const named = [...local, ...national].filter((v) => v.aiCount > 0).sort((a, b) => b.aiCount - a.aiCount || b.said - a.said);
  return {
    asked: r.trials.reduce((a, b) => a + b, 0),
    /** AI 절반 이상이 언급 */
    ready: named.filter((v) => v.aiCount >= REGION_PASS),
    weak: named.filter((v) => v.aiCount < REGION_PASS),
    /** 전국 상위 5위인데 이 지역에서는 0번 */
    absent: national.filter((v) => v.aiCount === 0 && v.rank !== null && v.rank <= 5),
  };
}
