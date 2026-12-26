import { OUTCOME_LABEL } from "@/lib/labels";
import type { Outcome } from "@/lib/verdict/types";

const LABEL = { approve: "승인", reject: "반려", hold: "보류" } as const;

export function Stamp({ kind, className = "", animate = false }: { kind: keyof typeof LABEL; className?: string; animate?: boolean }) {
  return (
    <span className={`inline-flex size-24 items-center justify-center rounded-full border-[5px] seal-ink font-serif text-3xl font-extrabold border-seal text-seal ${kind === "approve" ? "-rotate-6" : "-rotate-12"} ${animate ? "animate-stamp" : ""} ${className}`}>
      {LABEL[kind]}
    </span>
  );
}

/** 사전 점검 칸에 찍는 도장. 조건부 승인까지 세 가지다. */
export function OutcomeSeal({ outcome, animate }: { outcome: Outcome; animate: boolean }) {
  return (
    <span className={`flex size-20 -rotate-8 items-center justify-center rounded-full border-4 border-seal seal-ink text-center font-serif font-extrabold leading-tight text-seal sm:size-24 ${outcome === "conditional" ? "text-lg sm:text-xl" : "text-2xl sm:text-3xl"} ${animate ? "animate-stamp" : ""}`}>
      {outcome === "conditional" ? <>조건부<br />승인</> : OUTCOME_LABEL[outcome]}
    </span>
  );
}
