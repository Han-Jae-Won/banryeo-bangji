import type { NextRequest } from "next/server";
import { catalog, isKnownCase, loadCase } from "@/lib/genrank/load";

/** 업종·지역 목록. 둘 다 주면 그 기안에서 고를 수 있는 업체까지 돌려준다. */
export async function GET(request: NextRequest) {
  const category = request.nextUrl.searchParams.get("category");
  const region = request.nextUrl.searchParams.get("region");
  if (!category && !region) return Response.json({ catalog });
  if (!category || !region || !isKnownCase(category, region)) {
    return Response.json({ error: "고를 수 없는 업종이나 지역입니다.", code: "UNKNOWN_CASE" }, { status: 400 });
  }
  const data = await loadCase(category, region);
  const nationalIds = new Set(data.category.vendors.map((v) => v.id));
  return Response.json({
    status: data.status,
    national: data.category.vendors.map((v) => ({ id: v.id, name: v.name, rank: v.ranks.at(-1) ?? null })),
    regional: data.region.vendors
      .filter((v) => !v.nationalId || !nationalIds.has(v.nationalId))
      .map((v) => ({ id: v.id, name: v.name, aiCount: v.mentions.filter((m) => m > 0).length })),
  });
}
