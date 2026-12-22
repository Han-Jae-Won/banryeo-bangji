import type { Surface } from "./genrank/types.ts";
import type { Outcome, Stamp } from "./verdict/types.ts";

const SURFACES: Record<string, string> = {
  "serpapi/naver-ai-overview": "네이버 AI 브리핑",
  "serpapi/naver-ai-mode": "네이버 AI 탭",
  "serpapi/google-ai-overview": "구글 AI 개요",
};
const PROVIDERS: Record<string, string> = { openai: "ChatGPT 계열", anthropic: "Claude", google: "Gemini" };

/** 측정 모델은 바뀔 수 있어, 모르는 AI는 API가 준 이름을 그대로 쓴다. */
export function surfaceLabel(s: Surface): string {
  return SURFACES[s.id] ?? PROVIDERS[s.id.split("/")[0]] ?? s.name;
}

export const STAMP_LABEL: Record<Stamp, string> = { pass: "통과", fix: "보완", reject: "반려", none: "자료 없음" };
export const OUTCOME_LABEL: Record<Outcome, string> = { approved: "승인", conditional: "조건부 승인", rejected: "반려" };
export const OUTCOME_LINE: Record<Outcome, string> = {
  approved: "이대로 올려도 되겠어.",
  conditional: "막힌 질문만 보완해서 올려.",
  rejected: "근거 다시 챙겨 와.",
};

export const DISCLAIMER = "AI 답변에 언급된 근거를 점검한 결과이며, 업체의 품질이나 가격을 평가한 것이 아닙니다.";
export const SOURCE = "출처: GenRank.com";

export function weekLabel(week: string): string {
  return `측정 주: ${week} 시작`;
}

/** "서울특별시 강남구"는 강남, "부산광역시"는 부산 */
export function shortRegion(label: string): string {
  return label.split(" ").at(-1)!.replace(/(특별자치시|특별시|광역시|시|구)$/, "");
}

/** 문장 속에서 쓰는 주 이름. "12월 20일 주" */
export function weekName(week: string): string {
  const [, m, d] = week.split("-").map(Number);
  return `${m}월 ${d}일 주`;
}

export interface CaseRef { category: string; region: string; vendor: string }

/** 공유 링크에는 기안 조건과 측정 주만 담는다. */
export function resultPath(c: CaseRef, extra: { week?: string; play?: boolean } = {}): string {
  const q = new URLSearchParams({ c: c.category, r: c.region, v: c.vendor });
  if (extra.week) q.set("w", extra.week);
  if (extra.play) q.set("play", "1");
  return `/result?${q}`;
}
