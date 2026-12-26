import type { QuestionId } from "./types.ts";

/** 부장님 질문 하나에 딸린 말. 화면, 사유서, 답변서, 부장 체험이 모두 여기서 가져다 쓴다. */
export interface Question {
  id: QuestionId;
  /** 부장님 질문 */
  question: string;
  /** 통과하지 못했을 때 보완할 일. 사유서에도 들어간다. */
  todo: string;
  /** 부장님이 왜 물어볼까요? */
  why: string;
  /** 답의 문장 틀. 기록 뒤에 이어지고 ○를 채워 쓴다. */
  frame: string;
  /** 이어서 나올 만한 꼬리 질문과 한 줄 답의 보기 */
  followUp: string;
  followUpHint: string;
}

export const QUESTIONS: readonly Question[] = [
  {
    id: "trend", question: "지난주에도 그랬어?",
    todo: "최근 평판이 바뀐 이유를 확인하고, 계약 기간을 짧게 잡는 방안을 함께 적습니다.",
    why: "이번 주에만 반짝 나온 이름이면 계약한 뒤에 말이 달라질 수 있어서 묻습니다. 최근 4주 기록이 어땠는지와, 흔들렸다면 어떻게 대비할지를 답하면 됩니다.",
    frame: "계약 전 ○월 ○일에 한 번 더 확인하고, 계약 기간은 ○개월로 하겠습니다.",
    followUp: "다음 달에 평판이 떨어지면 어떻게 할 거야?",
    followUpHint: "예: 3개월만 계약하고 2월 28일에 다시 정합니다.",
  },
  {
    id: "agreement", question: "다른 AI도 그래?",
    todo: "다른 AI가 자주 언급한 업체의 견적을 하나 더 받아 비교합니다.",
    why: "AI 한 곳의 말만 듣고 고른 것은 아닌지 묻는 질문입니다. 몇 곳이 같은 업체를 말했는지와, 다른 후보와 견줘 본 내용을 답하면 됩니다.",
    frame: "○○ 업체 견적을 ○월 ○일까지 하나 더 받아 비교하겠습니다.",
    followUp: "다른 AI가 말한 업체는 왜 안 골랐어?",
    followUpHint: "예: 견적이 12만 원 더 비싸고 주말 작업이 안 됩니다.",
  },
  {
    id: "region", question: "우리 지역에서도 알아줘?",
    todo: "우리 지역에서 실제로 일한 사례와 담당 지점을 업체에 요청합니다.",
    why: "전국에서 유명해도 우리 지역에는 지점이나 인력이 없을 수 있어서 묻습니다. 이 근처에서 일한 사례와 누가 오는지를 답하면 됩니다.",
    frame: "우리 지역 담당은 ○○ 지점이고, 최근 ○○에서 일한 사례를 붙입니다.",
    followUp: "문제가 생기면 누가 와?",
    followUpHint: "예: 담당 지점 직원이 다음 날 오전까지 방문합니다.",
  },
  {
    id: "sources", question: "한쪽 글만 보고 하는 말 아냐?",
    todo: "업체 홈페이지나 블로그 말고 거래처 확인처럼 직접 확인한 근거를 덧붙입니다.",
    why: "업체가 직접 쓴 홍보 글만 보고 고른 것은 아닌지 묻는 질문입니다. 서로 다른 곳에서 확인한 내용과 직접 물어본 내용을 답하면 됩니다.",
    frame: "거래처 ○○에 ○월 ○일 전화해 ○○을 확인했습니다.",
    followUp: "직접 통화해 본 사람은 누구야?",
    followUpHint: "예: 제가 12월 26일에 업체와 거래처에 전화했습니다.",
  },
];

export const questionOf = (id: QuestionId): Question => QUESTIONS.find((q) => q.id === id)!;

/** 지역 질문에서 AI 절반 이상이 언급하면 통과. 지역 목록과 부장 체험의 정답도 같은 기준을 쓴다. */
export const REGION_PASS = 3;
