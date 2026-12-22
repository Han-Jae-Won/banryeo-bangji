import type { Mark } from "@/lib/quotes/letter";
import type { PriceCall } from "@/lib/quotes/quotes";
import { CALL_STAMP } from "./quote-sheet";
import { Stamp } from "./seal";

/** 적은 말이 쉼표나 마침표 앞에 끼지 않게, 뒤따르는 문장부호까지 넘긴 자리 */
const tailOf = (text: string, m: Mark) => m.end + text.slice(m.end).match(/^[.,)!?]*/)![0].length;

/** 업체가 보낸 문자 위에 부장님이 빨간펜으로 동그라미와 말을 적는다. */
export function RedPen({ text, marks, call, animate }: { text: string; marks: Mark[]; call: PriceCall | null; animate: boolean }) {
  const parts = marks.map((m, i) => {
    const before = text.slice(i > 0 ? tailOf(text, marks[i - 1]) : 0, m.start);
    return (
      <span key={i}>
        {before}
        <mark className={`bg-transparent text-ink ${m.kind === "ask" ? "pen-line" : "pen-ring"}`}>{text.slice(m.start, m.end)}</mark>{text.slice(m.end, tailOf(text, m))}
        <span className={`mx-1.5 inline-block max-w-full origin-left font-pen text-[1.625rem] leading-7 text-seal ${animate ? "animate-pen" : ""}`} style={{ animationDelay: `${i * 140}ms` }}>{m.note}</span>
      </span>
    );
  });
  return (
    <div className="letter relative px-3 pb-3 pt-1">
      <p className="whitespace-pre-wrap leading-9">{parts}{text.slice(marks.length ? tailOf(text, marks.at(-1)!) : 0)}</p>
      {call && <div className="-mt-3 flex justify-end"><Stamp key={call} kind={CALL_STAMP[call]} animate={animate} className="size-22! text-[1.75rem]!" /></div>}
    </div>
  );
}
