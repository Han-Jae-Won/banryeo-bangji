import { STAMP_LABEL } from "@/lib/labels";
import { frameFor, type Reply } from "@/lib/reply/sheet";
import type { Question } from "@/lib/verdict/questions";
import type { Check } from "@/lib/verdict/types";
import { AnswerField, KeyHint, StepTitle } from "./fields";

/** 질문 하나에 답하기. 네 질문이 이 틀 하나를 함께 쓴다. */
export function StepQuestion({ question: q, no, check, reply, onChange }: {
  question: Question; no: number; check: Check; reply: Reply; onChange: (r: Reply) => void;
}) {
  return (
    <>
      <StepTitle note={`부장님 질문 ${no}`}>“{q.question}”</StepTitle>
      <details className="mt-2">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-pass underline underline-offset-4">부장님이 왜 물어볼까요?</summary>
        <p className="pb-2 leading-7">{q.why}</p>
      </details>
      <p className="border-l-4 border-ink pl-3 leading-7"><span className="text-sm text-sub">사전 점검: {STAMP_LABEL[check.stamp]}</span><br />{check.answer}</p>
      <AnswerField label="내 답" lines={4} value={reply.answer} frame={frameFor(check)} onChange={(answer) => onChange({ ...reply, answer })} />
      <AnswerField label={`이어서 이렇게 물으면? “${q.followUp}”`} hint={q.followUpHint} value={reply.followUp} onChange={(followUp) => onChange({ ...reply, followUp })} />
      <KeyHint />
    </>
  );
}
