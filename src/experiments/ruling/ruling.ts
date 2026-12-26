import type { ReplySheet } from "@/lib/reply/sheet";
import { QUESTIONS } from "@/lib/verdict/questions";

/** 판결문 한 장. 결정은 아직 부장님 몫이라 주문은 "청하는 주문"으로 적는다. */
export interface Ruling { name: string; order: string; reasons: { title: string; text: string; reply: { ask: string; text: string } | null }[] }

const EMPTY = "아직 답을 쓰지 않았습니다.";

export function buildRuling(s: ReplySheet): Ruling {
  return {
    name: `${s.title} 선정의 건`,
    order: s.decision.trim() || "아직 원하는 결정을 쓰지 않았습니다.",
    reasons: QUESTIONS.map((q) => {
      const r = s.replies[q.id];
      return { title: `“${q.question}”에 대하여`, text: r.answer.trim() || EMPTY, reply: r.followUp.trim() ? { ask: q.followUp, text: r.followUp.trim() } : null };
    }),
  };
}

export const RULING_NOTE = "담당자가 쓴 답을 판결문 형식으로 정리한 글이며, 실제 판결이나 결재가 아닙니다.";

export function rulingText(r: Ruling): string {
  return [
    "판 결 문", "", `사건: ${r.name}`, "", "청하는 주문", r.order, "", "이유",
    ...r.reasons.flatMap((x, i) => [`${i + 1}. ${x.title}`, `   ${x.text.replaceAll("\n", "\n   ")}`, ...(x.reply ? [`   이어 “${x.reply.ask}”라고 묻는다면, ${x.reply.text}`] : [])]),
    "", `※ ${RULING_NOTE}`,
  ].join("\n");
}
