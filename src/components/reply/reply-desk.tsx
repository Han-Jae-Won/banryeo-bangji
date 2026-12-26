"use client";

import { useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { vendorKey, type CaseRef } from "@/lib/labels";
import { DECISION_STEP, DOUBT_STEP, emptySheet, FINISH_STEP, isBlank, replySheets, sheetId, sheetText, type ReplySheet } from "@/lib/reply/sheet";
import { QUESTIONS } from "@/lib/verdict/questions";
import type { Verdict } from "@/lib/verdict/types";
import { Notice, useCopy } from "../use-copy";
import { ReplyCards } from "./reply-cards";
import { StepDecision } from "./step-decision";
import { StepDoubt } from "./step-doubt";
import { StepExample } from "./step-example";
import { StepFinish } from "./step-finish";
import { StepQuestion } from "./step-question";

const noop = () => () => {};

/** 부장님께 드릴 답 쓰기. 저장된 글은 브라우저에만 있어, 화면이 붙은 뒤에 읽는다. */
export function ReplyDesk({ verdict }: { verdict: Verdict }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  return mounted ? <Desk verdict={verdict} /> : <p role="status" className="mx-auto max-w-xl bg-paper p-5">쓰던 답이 있는지 찾는 중입니다.</p>;
}

function Desk({ verdict: v }: { verdict: Verdict }) {
  const ref: CaseRef = { category: v.category.key, region: v.region.slug, vendor: vendorKey(v.vendor) };
  const [sheet, setSheet] = useState<ReplySheet>(() =>
    replySheets.read().find((s) => s.id === sheetId(ref)) ?? emptySheet(ref, `${v.region.label} ${v.category.label}, ${v.vendor.name}`));
  const [saveFailed, setSaveFailed] = useState(false);
  const { notice, setNotice, copy } = useCopy();
  const top = useRef<HTMLDivElement>(null);
  /** 한글을 조합하던 중에 누르면 같은 키가 두 번 오는 브라우저가 있다. */
  const lastKey = useRef(0);
  const { step } = sheet;

  function change(next: ReplySheet) {
    setSheet(next);
    // 저장소가 막혀 있어도 쓰기는 이어지고, 저장되지 않는다는 것만 알린다.
    if (!isBlank(next) || replySheets.read().some((s) => s.id === next.id)) setSaveFailed(!replySheets.add(next));
  }
  function go(to: number, byKey = false) {
    change({ ...sheet, step: Math.min(FINISH_STEP, Math.max(0, to)) });
    setNotice("");
    requestAnimationFrame(() => {
      top.current?.scrollIntoView({ block: "start" });
      // 자판으로 넘어왔으면 바로 쓰고, 눌러서 넘어왔으면 휴대폰 자판이 튀어나오지 않게 제목에 둔다.
      const field = byKey ? top.current?.querySelector<HTMLElement>("textarea, input:not([type=radio])") : null;
      (field ?? top.current?.querySelector<HTMLElement>("h1"))?.focus({ preventScroll: true });
    });
  }
  function onKeyDown(e: KeyboardEvent) {
    if (e.key !== "Enter" || !(e.ctrlKey || e.metaKey) || step >= FINISH_STEP) return;
    e.preventDefault();
    if (e.repeat || e.timeStamp - lastKey.current < 250) return;
    lastKey.current = e.timeStamp;
    go(step + 1, true);
  }

  const q = QUESTIONS[step - 1];
  return (
    <div onKeyDown={onKeyDown} className={`mx-auto max-w-xl ${step > 0 ? "lg:grid lg:max-w-4xl lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-6" : ""}`}>
      {step > 0 && <ReplyCards sheet={sheet} onGo={go} />}
      <div ref={top} className="min-w-0 scroll-mt-3">
        <div className="bg-paper px-4 py-5 sm:px-6">
          {step === 0 && <StepExample title={sheet.title} />}
          {q && (
            <StepQuestion key={q.id} question={q} no={step} check={v.checks.find((c) => c.id === q.id)!} reply={sheet.replies[q.id]}
              onChange={(r) => change({ ...sheet, replies: { ...sheet.replies, [q.id]: r } })} />
          )}
          {step === DOUBT_STEP && <StepDoubt sheet={sheet} onChange={change} />}
          {step === DECISION_STEP && <StepDecision value={sheet.decision} onChange={(decision) => change({ ...sheet, decision })} />}
          {step === FINISH_STEP && <StepFinish sheet={sheet} week={v.week} onChange={change} onGo={go} />}
        </div>
        <Notice text={notice} />
        <div className="sticky bottom-0 z-20 border-t-2 border-ink bg-paper px-4 pb-3 pt-3 sm:px-6">
          <div className="flex gap-2">
            {step > 0 && <button type="button" onClick={() => go(step - 1)} className="min-h-14 shrink-0 rounded-lg bg-wash px-5 font-bold hover:bg-desk">이전</button>}
            <button type="button" onClick={() => (step === FINISH_STEP ? copy(sheetText(sheet, v.week), "질문과 답을 모두 복사했습니다. 메일이나 문서에 붙여 넣으세요.") : go(step + 1))}
              className="min-h-14 flex-1 rounded-lg bg-ink text-lg font-bold text-white hover:bg-[#333d4b]">
              {step === 0 ? "내 답 쓰기" : step === FINISH_STEP ? "질문과 답 모두 복사" : step === DECISION_STEP ? "마무리" : "다음"}
            </button>
          </div>
          {step > 0 && (
            <p role="status" className={`mt-2 text-center text-sm ${saveFailed ? "font-bold text-seal" : "text-sub"}`}>
              {saveFailed ? "이 브라우저에는 저장할 수 없습니다. 닫기 전에 복사해 두세요." : "쓰는 대로 이 브라우저에만 저장됩니다."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
