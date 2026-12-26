import type { QuestionId } from "../verdict/types.ts";

/** 처음에 보여 주는 가상의 업무. 네 가지 질문을 거치며 답이 어떻게 달라지는지 보여 준다. */
export const EXAMPLE = {
  task: "사무실 정수기 렌탈 업체 바꾸기",
  rows: [
    { id: "trend", before: "요즘 평이 좋다고 합니다.", after: "최근 4주 동안 순위가 3위에서 4위 사이였습니다. 그래도 계약은 6개월로 짧게 잡겠습니다." },
    { id: "agreement", before: "다른 데도 몇 군데 알아보겠습니다.", after: "AI 6곳 중 4곳이 이 업체를 말했고, 2위 업체보다 한 달에 8,000원 쌉니다." },
    { id: "region", before: "우리 지역도 잘 해 줄 것 같습니다.", after: "걸어서 10분 거리에 지점이 있고, 같은 건물 5층 사무실이 2년째 쓰고 있습니다." },
    { id: "sources", before: "후기를 많이 봤습니다.", after: "5층 사무실에 12월 22일 전화해, 고장 신고 다음 날 고쳐 준 것을 확인했습니다." },
  ] satisfies { id: QuestionId; before: string; after: string }[],
  decisionBefore: "빠른 시일 내에 결정 부탁드립니다.",
  decisionAfter: "12월 30일까지 6개월 계약을 승인해 주시면 1월 4일에 설치하겠습니다.",
};
