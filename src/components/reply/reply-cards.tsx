"use client";

import { useEffect, useRef } from "react";
import { answered, DECISION_STEP, DOUBT_STEP, type ReplySheet } from "@/lib/reply/sheet";
import { QUESTIONS } from "@/lib/verdict/questions";

/** 질문과 답의 첫 줄이 보이는 카드. 휴대폰에서는 위에 한 줄로, 넓은 화면에서는 옆에 놓인다. */
export function ReplyCards({ sheet, onGo }: { sheet: ReplySheet; onGo: (step: number) => void }) {
  const list = useRef<HTMLOListElement>(null);
  const cards = [
    ...QUESTIONS.map((q, i) => ({ step: i + 1, title: q.question, text: sheet.replies[q.id].answer })),
    { step: DOUBT_STEP, title: "가장 자신 없는 답", text: sheet.doubt.id ? sheet.doubt.proof || "근거를 아직 쓰지 않음" : "" },
    { step: DECISION_STEP, title: "원하는 결정과 기한", text: sheet.decision },
  ];

  // 지금 카드가 옆으로 밀려나 있으면 보이는 자리로 옮긴다. 화면 전체는 움직이지 않는다.
  useEffect(() => {
    const now = list.current?.querySelector<HTMLElement>("[aria-current=step]");
    if (now && list.current) list.current.scrollTo({ left: now.offsetLeft - 16 });
  }, [sheet.step]);

  return (
    <nav aria-label="쓴 답 목록" className="mb-3 min-w-0 lg:sticky lg:top-4 lg:mb-0">
      <p className="mb-2 font-bold">질문 {QUESTIONS.length}개 중 {answered(sheet)}개에 답했습니다</p>
      <ol ref={list} className="relative -mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 lg:grid lg:overflow-visible lg:pb-0">
        {cards.map((c) => {
          const done = c.text.trim() !== "";
          const now = sheet.step === c.step;
          return (
            <li key={c.step} className="w-40 shrink-0 lg:w-auto">
              <button type="button" onClick={() => onGo(c.step)} aria-current={now ? "step" : undefined}
                className={`flex h-full min-h-20 w-full flex-col rounded-lg border-2 bg-paper px-3 py-2 text-left ${now ? "border-ink" : "border-transparent hover:bg-wash"}`}>
                <span className={`text-sm font-bold ${done ? "text-pass" : "text-seal"}`}>{done ? "✓ 씀" : "○ 비어 있음"}</span>
                <span className="line-clamp-1 font-semibold leading-6">{c.title}</span>
                <span className="line-clamp-1 text-sm leading-5 text-sub">{done ? c.text.trim().split("\n")[0] : "눌러서 쓰기"}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
