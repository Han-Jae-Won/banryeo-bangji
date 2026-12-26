import { localList } from "../local-list.ts";
import type { CaseRef } from "../labels.ts";
import { QUESTIONS } from "../verdict/questions.ts";
import type { Check, QuestionId } from "../verdict/types.ts";

/** 질문 하나에 쓴 답과, 꼬리 질문에 쓴 한 줄 답 */
export interface Reply { answer: string; followUp: string }

/** 답변서: 부장님의 네 가지 질문에 담당자가 직접 쓴 답 한 벌 */
export interface ReplySheet extends CaseRef {
  id: string;
  title: string;
  /** 마지막으로 보던 단계. 다시 열면 여기서 이어 쓴다. */
  step: number;
  replies: Record<QuestionId, Reply>;
  /** 가장 자신 없는 답과 보완할 근거 */
  doubt: { id: QuestionId | null; proof: string };
  /** 부장님께 원하는 결정과 기한 */
  decision: string;
  /** 써 본 뒤의 결과 */
  result: { outcome: "approved" | "rejected" | null; reason: string };
}

/** 0은 예시, 1~4는 질문, 5는 점검, 6은 결정과 기한, 7은 마무리 */
export const DOUBT_STEP = QUESTIONS.length + 1;
export const DECISION_STEP = DOUBT_STEP + 1;
export const FINISH_STEP = DECISION_STEP + 1;

export const sheetId = (c: CaseRef) => `${c.category}/${c.region}/${c.vendor}`;

export function emptySheet(ref: CaseRef, title: string): ReplySheet {
  const blank = (): Reply => ({ answer: "", followUp: "" });
  return {
    category: ref.category, region: ref.region, vendor: ref.vendor, id: sheetId(ref), title, step: 0,
    replies: { trend: blank(), agreement: blank(), region: blank(), sources: blank() },
    doubt: { id: null, proof: "" }, decision: "", result: { outcome: null, reason: "" },
  };
}

/** 이 브라우저에만 남긴다. 고칠 때마다 저장하고, 최근에 고친 답변서가 맨 뒤에 온다. */
export const replySheets = localList<ReplySheet>(
  "banryeo:replies",
  (s) => typeof s.title === "string" && typeof s.step === "number" && typeof s.decision === "string" && !!s.doubt && !!s.result
    && QUESTIONS.every((q) => typeof s.replies?.[q.id]?.answer === "string" && typeof s.replies[q.id].followUp === "string"),
  () => 0,
);

const filled = (text: string) => text.trim() !== "";
export const answered = (s: ReplySheet) => QUESTIONS.filter((q) => filled(s.replies[q.id].answer)).length;
/** 한 글자도 쓰지 않은 답변서는 저장하지 않는다. */
export const isBlank = (s: ReplySheet) =>
  !filled(s.decision) && !filled(s.doubt.proof) && !s.doubt.id && !s.result.outcome && !filled(s.result.reason)
  && QUESTIONS.every((q) => !filled(s.replies[q.id].answer) && !filled(s.replies[q.id].followUp));

const RECORD = "AI 답변 기록은";
/** 입력칸에 바로 넣는 문장 틀. 앞은 점검에서 나온 실제 기록, 뒤는 ○를 채워 고쳐 쓰는 문장이다. */
export const frameFor = (check: Check) => `${RECORD} ‘${check.value}’입니다. ${QUESTIONS.find((q) => q.id === check.id)!.frame}`;
export const DECISION_FRAME = "○월 ○일까지 이 업체와 계약하도록 승인 부탁드립니다.";

/** 쓴 답이 있으면 지우지 않고 다음 줄에 붙인다. */
export const insertFrame = (text: string, frame: string) => (filled(text) ? `${text.trimEnd()}\n${frame}` : frame);

/** 메일이나 문서에 붙이는 글. 자신 없는 답 점검은 혼자 보는 메모라 넣지 않는다. */
export function sheetText(s: ReplySheet, week: string): string {
  const lines = [`[결재 답변] ${s.title}`];
  QUESTIONS.forEach((q, i) => {
    const r = s.replies[q.id];
    lines.push("", `${i + 1}. ${q.question}`, r.answer.trim() || "(아직 답을 쓰지 않음)");
    if (filled(r.followUp)) lines.push(`- ${q.followUp}`, `  ${r.followUp.trim()}`);
  });
  lines.push("", "부탁드리는 결정과 기한", s.decision.trim() || "(아직 쓰지 않음)");
  if (QUESTIONS.some((q) => s.replies[q.id].answer.includes(RECORD))) lines.push("", `※ AI 답변 기록: 측정 주 ${week}, 출처: GenRank.com`);
  return lines.join("\n");
}

/** 다른 답변서에 적어 둔 반려 이유. 최근 것부터 */
export const pastReasons = (all: ReplySheet[], id: string) =>
  all.filter((s) => s.id !== id && s.result.outcome === "rejected" && filled(s.result.reason)).reverse().slice(0, 3)
    .map((s) => ({ id: s.id, title: s.title, reason: s.result.reason.trim() }));
