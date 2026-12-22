"use client";

import Link from "next/link";
import { useState } from "react";
import { resultPath, type CaseRef, type Sign } from "@/lib/labels";
import type { Verdict } from "@/lib/verdict/types";
import { Stamp } from "./seal";

export async function send(text: string, url: string): Promise<string> {
  if (navigator.share) {
    try { await navigator.share({ title: "반려방지", text, url }); return ""; }
    catch (e) { if (e instanceof DOMException && e.name === "AbortError") return ""; }
  }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); return "보낼 글과 링크를 복사했습니다. 메신저에 붙여 넣으세요."; }
  catch { return "복사가 막혀 있습니다. 주소창의 링크를 직접 보내 주세요."; }
}

/** 담당자: 진짜 부장님께 결재 링크를 보낸다. 서버에 저장하는 것은 없고 모두 주소에 담긴다. */
export function AskBoss({ caseRef, verdict: v }: { caseRef: CaseRef; verdict: Verdict }) {
  const [notice, setNotice] = useState("");
  return (
    <section className="mt-6 rounded-xl bg-folder px-4 py-5 text-white sm:px-6">
      <h2 className="font-serif text-2xl font-extrabold leading-tight">진짜 부장님께 올려 볼까요?</h2>
      <p className="mt-2 leading-7">링크를 받은 부장님이 근거를 보고 휴대폰에서 도장을 찍습니다. 반려하면 어떤 질문에서 막혔는지 함께 돌아옵니다.</p>
      <button type="button" className="mt-4 min-h-14 w-full rounded-lg bg-white text-lg font-bold text-ink hover:bg-wash"
        onClick={async () => setNotice(await send(`${v.region.label} ${v.category.label} 업체로 ${v.vendor.name} 올립니다. 근거 보시고 도장 부탁드립니다.`, location.origin + resultPath(caseRef, { week: v.week, ask: true })))}>
        부장님께 결재 링크 보내기
      </button>
      <p role="status" className="mt-3 text-sm leading-6">{notice || "가입 없이 열립니다. 의견을 주고받는 용도이며 전자서명 효력은 없습니다."}</p>
    </section>
  );
}

/** 부장님: 승인하거나, 막힌 질문을 골라 반려한다. */
export function BossDesk({ caseRef, verdict: v }: { caseRef: CaseRef; verdict: Verdict }) {
  const [sign, setSign] = useState<Sign | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [notice, setNotice] = useState("");
  const reason = v.checks.find((c) => sign === `reject-${c.id}`);

  if (sign) {
    return (
      <section className="mt-6 bg-paper px-4 py-6 text-center sm:px-6" aria-live="polite">
        <Stamp kind={sign === "approve" ? "approve" : "reject"} animate className="size-32 text-4xl" />
        <p className="mt-4 text-lg font-bold">{sign === "approve" ? "승인 도장을 찍었습니다." : `“${reason!.question}” 때문에 반려했습니다.`}</p>
        <button type="button" className="mt-4 min-h-14 w-full rounded-lg bg-ink text-lg font-bold text-white hover:bg-[#333d4b]"
          onClick={async () => setNotice(await send(
            sign === "approve" ? `${v.vendor.name} 승인합니다.` : `${v.vendor.name} 반려합니다. ${reason!.question}`,
            location.origin + resultPath(caseRef, { week: v.week, sign })))}>
          담당자에게 돌려보내기
        </button>
        <button type="button" onClick={() => { setSign(null); setRejecting(false); }} className="mt-2 min-h-12 w-full rounded-lg bg-wash font-bold hover:bg-desk">다시 찍기</button>
        <p role="status" className="mt-3 text-sm leading-6 text-sub">{notice || "아직 전달되지 않았습니다. 링크를 보내야 담당자가 결과를 봅니다."}</p>
      </section>
    );
  }
  return (
    <section className="sticky bottom-0 z-20 -mx-4 mt-6 border-t-2 border-ink bg-paper px-4 pb-4 pt-3 sm:mx-0" aria-label="부장님 결재">
      {rejecting ? (
        <>
          <p className="font-bold">어떤 질문에서 막혔나요?</p>
          <div className="mt-2 grid gap-2">
            {v.checks.map((c) => <button key={c.id} type="button" onClick={() => setSign(`reject-${c.id}`)} className="min-h-12 rounded-lg bg-wash px-3 text-left font-semibold hover:bg-desk">“{c.question}”</button>)}
            <button type="button" onClick={() => setRejecting(false)} className="min-h-11 text-sm font-semibold text-sub underline underline-offset-4">돌아가기</button>
          </div>
        </>
      ) : (
        <>
          <p className="text-center font-bold">근거를 보고 도장을 찍어 주세요</p>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setRejecting(true)} className="min-h-14 rounded-lg bg-seal text-xl font-extrabold text-white">반려</button>
            <button type="button" onClick={() => setSign("approve")} className="min-h-14 rounded-lg bg-pass text-xl font-extrabold text-white">승인</button>
          </div>
        </>
      )}
    </section>
  );
}

/** 담당자가 돌려받은 결과 */
export function SignedNote({ sign, verdict: v }: { sign: Sign; verdict: Verdict }) {
  const reason = v.checks.find((c) => sign === `reject-${c.id}`);
  return (
    <div className="mb-4 flex items-center gap-4 bg-paper px-4 py-4">
      <Stamp kind={reason ? "reject" : "approve"} className="shrink-0" />
      <div>
        <p className="font-serif text-xl font-extrabold leading-7">{reason ? `“${reason.question}”` : "“이대로 진행해.”"}</p>
        <p className="mt-1 leading-6 text-sub">{reason ? "부장님이 이 질문에서 반려했습니다." : "부장님이 승인했습니다. 아래 사유서를 결재 문서에 붙이세요."}</p>
        {reason && v.alternatives.length > 0 && <Link href="#alternatives" className="inline-flex min-h-11 items-center font-semibold text-pass underline underline-offset-4">다시 올릴 업체 보기</Link>}
      </div>
    </div>
  );
}
