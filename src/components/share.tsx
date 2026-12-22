"use client";

import { useState, useSyncExternalStore } from "react";
import { nextCheck, OUTCOME_LABEL, resultPath, type CaseRef } from "@/lib/labels";
import { findDraft, noDrafts, readDrafts, removeDraft, saveDraft, subscribeDrafts } from "@/lib/saved";
import { buildMemo } from "@/lib/verdict/memo";
import type { Verdict } from "@/lib/verdict/types";

export function Share({ caseRef, verdict: v, title }: { caseRef: CaseRef; verdict: Verdict; title: string }) {
  const [notice, setNotice] = useState("");
  const memo = buildMemo(v);
  const card = `/api/card?${new URLSearchParams({ c: caseRef.category, r: caseRef.region, v: v.vendor.id, w: v.week })}`;
  const path = resultPath(caseRef, { week: v.week });
  const text = `${v.vendor.name} 올렸더니 부장님 판정은 ${OUTCOME_LABEL[v.outcome]}. 너희 회사 업체도 올려 봐. (GenRank.com 데이터 기준)`;

  // 서버가 그린 화면과 어긋나지 않도록 저장 목록은 이 구독으로만 읽는다.
  const drafts = useSyncExternalStore(subscribeDrafts, readDrafts, noDrafts);
  const saved = !!findDraft(caseRef, drafts);

  async function copy(value: string, done: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(done);
    } catch {
      setNotice("복사가 막혀 있습니다. 글을 길게 눌러 직접 복사해 주세요.");
    }
  }
  async function share() {
    const url = location.origin + path;
    if (!navigator.share) return copy(`${text}\n${url}`, "공유 글과 링크를 복사했습니다.");
    try {
      await navigator.share({ title: "반려방지", text, url });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) await copy(`${text}\n${url}`, "공유 글과 링크를 복사했습니다.");
    }
  }

  return (
    <>
      <section className="mt-6 bg-paper">
        <h2 className="border-b border-line px-4 py-4 font-serif text-xl font-extrabold sm:px-6">결재에 붙일 선정 사유서</h2>
        <pre className="max-h-80 overflow-y-auto whitespace-pre-wrap px-4 py-4 font-sans leading-7 sm:px-6" tabIndex={0}>{memo}</pre>
        <div className="grid gap-2 border-t border-line p-4 sm:grid-cols-2 sm:px-6">
          <button type="button" onClick={() => copy(memo, "사유서를 복사했습니다. 결재 문서에 붙여 넣으세요.")} className="min-h-12 rounded-lg bg-ink font-bold text-white hover:bg-[#333d4b]">사유서 복사</button>
          <button type="button" aria-pressed={saved}
            onClick={() => {
              if (saved) { removeDraft(caseRef); setNotice("기안함에서 뺐습니다."); }
              else { saveDraft({ ...caseRef, title, week: v.week, outcome: v.outcome }); setNotice("저장했습니다. 다음 주에 첫 화면에서 다시 열면 판정이 바뀌었는지 알려 드립니다."); }
            }}
            className="min-h-12 rounded-lg bg-wash font-bold hover:bg-desk">{saved ? "저장됨, 빼기" : "다음 주에 다시 확인"}</button>
          <a href={`/api/calendar?${new URLSearchParams({ c: caseRef.category, r: caseRef.region, v: caseRef.vendor })}`} className="flex min-h-12 items-center justify-center rounded-lg bg-wash px-3 text-center font-bold hover:bg-desk sm:col-span-2">달력에 넣기, {nextCheck(v.week).label} 다시 확인</a>
        </div>
      </section>

      <section className="mt-6">
        <h2 className="font-serif text-xl font-extrabold">동료에게 결재 결과 보내기</h2>
        {/* 카드는 서버가 그린 이미지라 화면과 공유물이 같은 숫자를 쓴다. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={card} width={1080} height={1080} loading="lazy" alt={`${title} 결재 결과 카드: ${OUTCOME_LABEL[v.outcome]}`} className="mt-3 h-auto w-full bg-paper" />
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={share} className="col-span-2 min-h-14 rounded-lg bg-ink text-lg font-bold text-white hover:bg-[#333d4b]">결과 공유하기</button>
          <button type="button" onClick={() => copy(location.origin + path, "링크를 복사했습니다.")} className="min-h-12 rounded-lg bg-paper font-bold hover:bg-wash">링크 복사</button>
          <a href={card} download="banryeo-bangji.png" className="flex min-h-12 items-center justify-center rounded-lg bg-paper font-bold hover:bg-wash">카드 저장</a>
        </div>
      </section>
      <p role="status" className={notice ? "sticky bottom-4 z-20 mt-4 rounded-lg bg-ink px-4 py-3 text-center font-semibold text-white" : "sr-only"}>{notice}</p>
    </>
  );
}
