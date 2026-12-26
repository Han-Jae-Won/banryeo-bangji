"use client";

import { useSyncExternalStore } from "react";
import { nextCheck, type CaseRef } from "@/lib/labels";
import { findDraft, noDrafts, readDrafts, removeDraft, saveDraft, subscribeDrafts } from "@/lib/saved";
import { buildMemo } from "@/lib/verdict/memo";
import type { Verdict } from "@/lib/verdict/types";
import { Notice, useCopy } from "../use-copy";

/** 결재에 붙일 선정 사유서. 복사하거나 다음 주에 다시 보도록 저장한다. */
export function ReasonMemo({ caseRef, verdict: v, title }: { caseRef: CaseRef; verdict: Verdict; title: string }) {
  const { notice, setNotice, copy } = useCopy();
  const memo = buildMemo(v);
  // 서버가 그린 화면과 어긋나지 않도록 저장 목록은 이 구독으로만 읽는다.
  const drafts = useSyncExternalStore(subscribeDrafts, readDrafts, noDrafts);
  const saved = !!findDraft(caseRef, drafts);

  return (
    <>
      <section className="mt-6 bg-paper">
        <h2 className="border-b border-line px-4 py-4 font-serif text-xl font-extrabold sm:px-6">결재에 붙일 선정 사유서</h2>
        <pre className="max-h-80 overflow-y-auto whitespace-pre-wrap px-4 py-4 font-sans leading-7 sm:px-6" tabIndex={0}>{memo}</pre>
        <div className="grid gap-2 border-t border-line p-4 sm:grid-cols-2 sm:px-6">
          <button type="button" onClick={() => copy(memo, "사유서를 복사했습니다. 결재 문서에 붙여 넣으세요.")} className="min-h-12 rounded-lg bg-ink font-bold text-white hover:bg-[#333d4b]">사유서 복사</button>
          <button type="button" aria-pressed={saved}
            onClick={() => {
              if (saved) { removeDraft(caseRef); setNotice("‘결재 기다리는 기안’에서 뺐습니다."); }
              else { saveDraft({ ...caseRef, title, week: v.week, outcome: v.outcome }); setNotice("저장했습니다. 다음 주에 첫 화면의 ‘결재 기다리는 기안’을 열면 판정이 바뀌었는지 알려 드립니다."); }
            }}
            className="min-h-12 rounded-lg bg-wash font-bold hover:bg-desk">{saved ? "저장됨, 빼기" : "다음 주에 다시 확인"}</button>
          <a href={`/api/calendar?${new URLSearchParams({ c: caseRef.category, r: caseRef.region, v: caseRef.vendor })}`} className="flex min-h-12 items-center justify-center rounded-lg bg-wash px-3 text-center font-bold hover:bg-desk sm:col-span-2">달력에 넣기, {nextCheck(v.week).label} 다시 확인</a>
        </div>
      </section>
      <Notice text={notice} />
    </>
  );
}
