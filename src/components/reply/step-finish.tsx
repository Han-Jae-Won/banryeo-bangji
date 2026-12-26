import Link from "next/link";
import { RulingPage } from "@/experiments/ruling/ruling-page";
import { resultPath } from "@/lib/labels";
import { DECISION_STEP, sheetText, type ReplySheet } from "@/lib/reply/sheet";
import { findVague } from "@/lib/reply/vague";
import { QUESTIONS } from "@/lib/verdict/questions";
import { StepTitle } from "./fields";
import { ReadAloud } from "./read-aloud";
import { ResultRecord } from "./result-record";

/** 마무리: 빠진 답을 짚고, 한 번에 복사할 글과 소리 내어 읽기, 결과 기록을 둔다. */
export function StepFinish({ sheet, week, onChange, onGo }: { sheet: ReplySheet; week: string; onChange: (s: ReplySheet) => void; onGo: (step: number) => void }) {
  const parts = [
    ...QUESTIONS.map((q, i) => ({ step: i + 1, title: `“${q.question}”`, text: sheet.replies[q.id].answer, all: `${sheet.replies[q.id].answer}\n${sheet.replies[q.id].followUp}` })),
    { step: DECISION_STEP, title: "원하는 결정과 기한", text: sheet.decision, all: sheet.decision },
  ];
  const todo = parts.flatMap((p) => {
    const vague = findVague(p.all).length;
    return !p.text.trim() ? [{ ...p, why: "비어 있습니다" }] : vague ? [{ ...p, why: `분명하지 않은 말 ${vague}곳` }] : [];
  });
  return (
    <>
      <StepTitle note={sheet.title}>{todo.length ? `올리기 전에 ${todo.length}곳만 더 보세요` : "이대로 올리셔도 됩니다"}</StepTitle>
      {todo.length > 0 && (
        <ul className="mt-3 grid gap-2">
          {todo.map((p) => (
            <li key={p.step}><button type="button" onClick={() => onGo(p.step)} className="flex min-h-12 w-full items-center justify-between gap-3 rounded-lg bg-wash px-3 py-2 text-left hover:bg-desk">
              <span className="font-semibold">{p.title}</span><span className="shrink-0 text-sm font-bold text-seal">{p.why}</span>
            </button></li>
          ))}
        </ul>
      )}
      <h2 className="mt-6 font-serif text-xl font-extrabold">붙여 넣을 글</h2>
      <pre tabIndex={0} aria-label="붙여 넣을 글" className="mt-2 whitespace-pre-wrap rounded-lg border border-line px-4 py-4 font-sans leading-7">{sheetText(sheet, week)}</pre>
      <ReadAloud sheet={sheet} />
      <RulingPage sheet={sheet} />
      <ResultRecord result={sheet.result} onChange={(result) => onChange({ ...sheet, result })} />
      <Link href={resultPath(sheet)} className="mt-4 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">사전 점검 결과로 돌아가기</Link>
    </>
  );
}
