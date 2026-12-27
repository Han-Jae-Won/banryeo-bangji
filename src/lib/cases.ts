import "server-only";
import { catalog, isKnownCase, loadCase, snapshotEditions, type DataStatus } from "./genrank/load";
import { leafOf, vendorKey, type CaseRef } from "./labels";
import { REGION_PASS } from "./verdict/questions";
import { judge } from "./verdict/rules";
import type { Verdict } from "./verdict/types";

export type CaseResult =
  | { kind: "ok"; verdict: Verdict; status: DataStatus }
  | { kind: "unknown_case" }
  | { kind: "unknown_vendor"; status: DataStatus };

export async function getVerdict(ref: CaseRef): Promise<CaseResult> {
  if (!isKnownCase(ref.category, ref.region)) return { kind: "unknown_case" };
  const data = await loadCase(ref.category, ref.region);
  const verdict = judge(data.category, data.region, ref.vendor, {
    category: catalog.categories.find((c) => c.key === ref.category)!.label,
    region: catalog.regions[ref.region],
  });
  return verdict ? { kind: "ok", verdict, status: data.status } : { kind: "unknown_vendor", status: data.status };
}

/** 미리 만들어 둘 업체 페이지: 지역마다 AI 절반 이상이 말한 업체와 전국 1~3위 */
export const topCases = () => snapshotEditions().editions.flatMap(({ category: c, regions }) => regions.flatMap((r) => {
  const local = r.vendors.filter((v) => v.mentions.filter((m) => m > 0).length >= REGION_PASS);
  const national = c.vendors.filter((v) => (v.ranks.at(-1) ?? 99) <= 3);
  return [...new Set([...local, ...national].map(vendorKey))].map((vendor) => ({ category: leafOf(c.category), region: r.region, vendor }));
}));
