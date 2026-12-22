import type { NextRequest } from "next/server";
import { catalog, isKnownCase, loadCase } from "@/lib/genrank/load";
import { judge } from "@/lib/verdict/rules";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const category = q.get("category") ?? "";
  const region = q.get("region") ?? "";
  if (!isKnownCase(category, region)) {
    return Response.json({ error: "고를 수 없는 업종이나 지역입니다.", code: "UNKNOWN_CASE" }, { status: 400 });
  }
  const data = await loadCase(category, region);
  const verdict = judge(data.category, data.region, q.get("vendor") ?? "", {
    category: catalog.categories.find((c) => c.key === category)!.label,
    region: catalog.regions[region],
  });
  if (!verdict) {
    return Response.json({ error: "이번 측정 주 자료에 없는 업체입니다.", code: "UNKNOWN_VENDOR", status: data.status }, { status: 404 });
  }
  return Response.json({ verdict, status: data.status, source: "GenRank.com" });
}
