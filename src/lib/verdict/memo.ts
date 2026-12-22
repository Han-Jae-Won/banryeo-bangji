import { DISCLAIMER, OUTCOME_LABEL, SOURCE, STAMP_LABEL, weekLabel } from "../labels.ts";
import type { Verdict } from "./types.ts";

/** 결재 문서에 붙여 넣는 글. 불리한 항목도 빼지 않는다. */
export function buildMemo(v: Verdict): string {
  const lines = [
    "[업체 선정 사유]",
    `- 대상: ${v.region.label} ${v.category.label} / ${v.vendor.name}`,
    `- 사전 점검 결과: ${OUTCOME_LABEL[v.outcome]}`,
    "",
    ...v.checks.map((c, i) => `${i + 1}. ${c.question} [${STAMP_LABEL[c.stamp]}]\n   ${c.answer}`),
  ];
  const weak = v.checks.filter((c) => c.stamp !== "pass");
  if (weak.length > 0) {
    lines.push("", "[보완 필요]", ...weak.map((c) => `- ${TODO[c.id]}`));
  }
  if (v.alternatives.length > 0) {
    lines.push("", "[함께 비교할 업체]", ...v.alternatives.map((a) => `- ${a.name}: 지역 질문에서 AI ${v.surfaces.length}곳 중 ${a.aiCount}곳이 언급`));
  }
  lines.push("", `※ ${DISCLAIMER}`, `※ ${weekLabel(v.week)} / ${SOURCE} / 판정은 반려방지 자체 계산`);
  return lines.join("\n");
}

export const TODO = {
  trend: "최근 평판이 바뀐 이유를 확인하고, 계약 기간을 짧게 잡는 방안을 함께 적습니다.",
  agreement: "다른 AI가 자주 언급한 업체의 견적을 하나 더 받아 비교합니다.",
  region: "우리 지역에서 실제로 일한 사례와 담당 지점을 업체에 요청합니다.",
  sources: "업체 홈페이지나 블로그 말고 거래처 확인처럼 직접 확인한 근거를 덧붙입니다.",
} as const;
