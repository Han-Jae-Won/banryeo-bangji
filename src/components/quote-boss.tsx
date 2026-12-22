"use client";

import Link from "next/link";
import { useState } from "react";
import { QUOTE_REASONS, quotePath, type QuoteSign } from "@/lib/labels";
import { send } from "./approval";
import { Stamp } from "./seal";

interface Props { item: string; region: string; total: number; qty: number; title: string }

/** 부장님: 견적 금액을 보고 승인하거나 이유를 골라 반려한다. */
export function QuoteBoss({ item, region, total, qty, title }: Props) {
  const [sign, setSign] = useState<QuoteSign | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [notice, setNotice] = useState("");
  if (sign) {
    const reason = sign === "approve" ? null : QUOTE_REASONS[sign];
    return (
      <section className="mt-5 bg-paper px-4 py-6 text-center" aria-live="polite">
        <Stamp kind={reason ? "reject" : "approve"} animate className="size-32 text-4xl" />
        <p className="mt-4 text-lg font-bold">{reason ? `“${reason}”로 반려했습니다.` : "승인 도장을 찍었습니다."}</p>
        <button type="button" className="mt-4 min-h-14 w-full rounded-lg bg-ink text-lg font-bold text-white hover:bg-[#333d4b]"
          onClick={async () => setNotice(await send(reason ? `${title} 반려합니다. ${reason}` : `${title} 승인합니다.`, location.origin + quotePath(item, region, { total, qty, sign })))}>담당자에게 돌려보내기</button>
        <button type="button" onClick={() => { setSign(null); setRejecting(false); }} className="mt-2 min-h-12 w-full rounded-lg bg-wash font-bold hover:bg-desk">다시 찍기</button>
        <p role="status" className="mt-3 text-sm leading-6 text-sub">{notice || "아직 전달되지 않았습니다. 링크를 보내야 담당자가 결과를 봅니다."}</p>
      </section>
    );
  }
  return (
    <section className="sticky bottom-0 z-20 -mx-4 mt-5 border-t-2 border-ink bg-paper px-4 pb-4 pt-3 sm:mx-0" aria-label="부장님 결재">
      <p className="text-center font-bold">{rejecting ? "어떤 이유로 반려할까요?" : "근거를 보고 도장을 찍어 주세요"}</p>
      {rejecting ? (
        <div className="mt-2 grid gap-2">
          {Object.entries(QUOTE_REASONS).map(([id, text]) => <button key={id} type="button" onClick={() => setSign(id as QuoteSign)} className="min-h-12 rounded-lg bg-wash px-3 text-left font-semibold hover:bg-desk">“{text}”</button>)}
          <button type="button" onClick={() => setRejecting(false)} className="min-h-11 text-sm font-semibold text-sub underline underline-offset-4">돌아가기</button>
        </div>
      ) : (
        <div className="mt-2 grid grid-cols-2 gap-3">
          <button type="button" onClick={() => setRejecting(true)} className="min-h-14 rounded-lg bg-seal text-xl font-extrabold text-white">반려</button>
          <button type="button" onClick={() => setSign("approve")} className="min-h-14 rounded-lg bg-pass text-xl font-extrabold text-white">승인</button>
        </div>
      )}
    </section>
  );
}

/** 담당자가 돌려받은 결과 */
export function QuoteSigned({ sign }: { sign: QuoteSign }) {
  const reason = sign === "approve" ? null : QUOTE_REASONS[sign];
  return (
    <div className="mb-4 flex items-center gap-4 bg-paper px-4 py-4">
      <Stamp kind={reason ? "reject" : "approve"} className="shrink-0" />
      <div>
        <p className="font-serif text-xl font-extrabold leading-7">“{reason ?? "이대로 진행해."}”</p>
        <p className="mt-1 leading-6 text-sub">{reason ? "부장님이 반려했습니다. 아래에서 업체에 보낼 문자를 복사하세요." : "부장님이 승인했습니다. 계약했다면 아래에 끝나는 날을 적어 두세요."}</p>
        {sign === "reject-compare" && <Link href="/check" className="inline-flex min-h-11 items-center font-semibold text-pass underline underline-offset-4">견적 받을 다른 업체 찾기</Link>}
      </div>
    </div>
  );
}
