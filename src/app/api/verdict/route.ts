import type { NextRequest } from "next/server";
import { getVerdict } from "@/lib/cases";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const result = await getVerdict({
    category: q.get("category") ?? "", region: q.get("region") ?? "", vendor: q.get("vendor") ?? "",
  });
  if (result.kind === "unknown_case") {
    return Response.json({ error: "고를 수 없는 업종이나 지역입니다.", code: "UNKNOWN_CASE" }, { status: 400 });
  }
  if (result.kind === "unknown_vendor") {
    return Response.json({ error: "이번 측정 주 자료에 없는 업체입니다.", code: "UNKNOWN_VENDOR", status: result.status }, { status: 404 });
  }
  return Response.json({ verdict: result.verdict, status: result.status, source: "GenRank.com" });
}
