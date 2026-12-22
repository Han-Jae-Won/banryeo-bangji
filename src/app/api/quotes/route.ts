import type { NextRequest } from "next/server";
import { loadItem } from "@/lib/quotes/load";

/** 견적 종류 하나에 대해 이번 측정 주 AI 답변이 말한 값 전부 */
export async function GET(request: NextRequest) {
  const data = await loadItem(request.nextUrl.searchParams.get("item") ?? "");
  if (!data) return Response.json({ error: "고를 수 없는 견적 종류입니다.", code: "UNKNOWN_ITEM" }, { status: 400 });
  return Response.json(data);
}
