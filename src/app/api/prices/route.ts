import type { NextRequest } from "next/server";
import { categoryFromLeaf, loadAnswers } from "@/lib/genrank/load";

/** 이번 측정 주 AI 답변에 나온 업종별 값과 전화번호 */
export async function GET(request: NextRequest) {
  const c = categoryFromLeaf(request.nextUrl.searchParams.get("category") ?? "");
  if (!c) return Response.json({ error: "고를 수 없는 업종입니다.", code: "UNKNOWN_CATEGORY" }, { status: 400 });
  return Response.json({ ...await loadAnswers(c.key), source: "GenRank.com" });
}
