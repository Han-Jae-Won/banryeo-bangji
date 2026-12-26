"use client";

import { useSyncExternalStore } from "react";
import { pastReasons, replySheets, type ReplySheet } from "@/lib/reply/sheet";
import { QUESTIONS } from "@/lib/verdict/questions";
import { AnswerField, KeyHint, StepTitle } from "./fields";

/** 마무리 전 점검: 가장 자신 없는 답을 고르고 보완할 근거를 적는다. */
export function StepDoubt({ sheet, onChange }: { sheet: ReplySheet; onChange: (s: ReplySheet) => void }) {
  const all = useSyncExternalStore(replySheets.subscribe, replySheets.read, replySheets.none);
  const past = pastReasons(all, sheet.id);
  return (
    <>
      <StepTitle note="마무리 전 점검">가장 자신 없는 답은 무엇인가요?</StepTitle>
      <p className="mt-2 leading-7 text-sub">반려된다면 여기서 막힐 답입니다. 혼자 보는 메모라 복사하는 글에는 들어가지 않습니다.</p>
      <fieldset className="mt-4 grid gap-2">
        <legend className="sr-only">가장 자신 없는 답</legend>
        {QUESTIONS.map((q) => (
          <label key={q.id} className="relative flex min-h-14 cursor-pointer flex-col justify-center rounded-lg bg-wash px-4 py-2 hover:bg-desk has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-pass">
            <input type="radio" name="doubt" checked={sheet.doubt.id === q.id} onChange={() => onChange({ ...sheet, doubt: { ...sheet.doubt, id: q.id } })} className="absolute inset-0 cursor-pointer opacity-0" />
            <span className="font-semibold">“{q.question}”</span>
            <span className="line-clamp-1 text-sm opacity-80">{sheet.replies[q.id].answer.trim() || "아직 답을 쓰지 않았습니다"}</span>
          </label>
        ))}
      </fieldset>
      <AnswerField label="보완할 근거 한 줄" hint="예: 12월 28일에 거래처 한 곳에 더 전화해 묻기" value={sheet.doubt.proof} onChange={(proof) => onChange({ ...sheet, doubt: { ...sheet.doubt, proof } })} />
      {past.length > 0 && (
        <div className="mt-5 border-l-4 border-seal pl-3">
          <p className="font-bold">지난번에는 이래서 반려됐습니다</p>
          <ul className="mt-1 grid gap-1 leading-7">{past.map((p) => <li key={p.id}>“{p.reason}” <span className="text-sm text-sub">{p.title}</span></li>)}</ul>
        </div>
      )}
      <KeyHint />
    </>
  );
}
