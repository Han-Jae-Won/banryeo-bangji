import "server-only";
import { catalog, isKnownCase, loadCase, type DataStatus } from "./genrank/load";
import type { CaseRef } from "./labels";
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
