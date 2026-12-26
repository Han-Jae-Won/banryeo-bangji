import { STAMP_LABEL } from "@/lib/labels";
import { questionOf } from "@/lib/verdict/questions";
import type { Check, Stamp } from "@/lib/verdict/types";
import { GenrankLink } from "../genrank-link";
import { EvidenceView } from "./evidence-view";

const INK: Record<Stamp, string> = {
  pass: "border-pass text-pass", fix: "border-fix text-fix", reject: "border-seal text-seal", none: "border-sub text-sub",
};

/** 부장님 질문 하나와 근거, 도장 */
export function QuestionRow({ check: c, source, answered, animate }: { check: Check; source: { href: string; label: string }; answered: boolean; animate: boolean }) {
  return (
    <li className={`border-b border-line px-4 py-5 sm:px-6 ${animate ? "animate-rise" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-serif text-xl font-extrabold leading-7">“{c.question}”</h2>
        {answered && (
          <span className={`shrink-0 rounded border-2 px-2 py-0.5 text-sm font-bold ${INK[c.stamp]} ${animate ? "animate-stamp" : ""}`}>{STAMP_LABEL[c.stamp]}</span>
        )}
      </div>
      {answered ? (
        <>
          <p className="mt-1 text-2xl font-extrabold leading-9 tracking-tight tabular-nums">{c.value}</p>
          <EvidenceView evidence={c.evidence} />
          <p className="mt-3 leading-7 text-sub">{c.answer}</p>
          {(c.stamp === "fix" || c.stamp === "reject") && <p className="mt-2 leading-7"><strong>보완하려면</strong> {questionOf(c.id).todo}</p>}
          <GenrankLink href={source.href} className="mt-1">{source.label}</GenrankLink>
        </>
      ) : (
        <p className="mt-2 text-sub">근거를 찾는 중입니다.</p>
      )}
    </li>
  );
}
