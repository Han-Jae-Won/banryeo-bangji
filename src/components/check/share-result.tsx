"use client";

import { OUTCOME_LABEL, resultPath, type CaseRef } from "@/lib/labels";
import type { Verdict } from "@/lib/verdict/types";
import { Notice, useCopy } from "../use-copy";

/** 동료에게 결재 결과를 카드나 링크로 보낸다. */
export function ShareResult({ caseRef, verdict: v, title }: { caseRef: CaseRef; verdict: Verdict; title: string }) {
  const { notice, copy } = useCopy();
  const card = `/api/card?${new URLSearchParams({ c: caseRef.category, r: caseRef.region, v: v.vendor.id, w: v.week })}`;
  const path = resultPath(caseRef, { week: v.week });
  const text = `${v.vendor.name} 올렸더니 부장님 판정은 ${OUTCOME_LABEL[v.outcome]}. 너희 회사 업체도 올려 봐. (GenRank.com 데이터 기준)`;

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
      <Notice text={notice} />
    </>
  );
}
