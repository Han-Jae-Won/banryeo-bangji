import type { NextRequest } from "next/server";
import { categoryFromLeaf, loadAnswers } from "@/lib/genrank/load";

/** 이번 측정 주 AI 답변에서 찾은 가격 문장과 전화번호 */
export async function GET(request: NextRequest) {
  const c = categoryFromLeaf(request.nextUrl.searchParams.get("category") ?? "");
  if (!c) return Response.json({ error: "고를 수 없는 업종입니다.", code: "UNKNOWN_CATEGORY" }, { status: 400 });
  const found = await loadAnswers(c.key);
  if ("reason" in found) return Response.json({ error: "지금은 AI 답변을 받지 못했습니다.", code: "UNAVAILABLE", reason: found.reason }, { status: 503 });
  return Response.json({ week: found.week, ...found.answers, source: "GenRank.com" });
}
