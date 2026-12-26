import { REGION_PASS } from "./verdict/questions";

/** 지역 언급 하나만 본 표시. 네 가지 질문을 모두 본 승인·반려 판정과 헷갈리지 않게 다른 말을 쓴다. */
export type Evidence = "지역 근거 충분" | "지역 근거 부족" | "지역 근거 없음";
export const evidence = (aiCount: number): Evidence =>
  aiCount >= REGION_PASS ? "지역 근거 충분" : aiCount > 0 ? "지역 근거 부족" : "지역 근거 없음";
export const TONE: Record<Evidence, string> = { "지역 근거 충분": "text-pass", "지역 근거 부족": "text-fix", "지역 근거 없음": "text-seal" };
