"use client";

import { useState } from "react";
import { quotePath } from "@/lib/labels";
import type { Ask } from "@/lib/quotes/asks";
import type { QuoteItem } from "@/lib/quotes/items";
import { quoteMemo, vendorMessage, won, type Market, type PriceVerdict } from "@/lib/quotes/quotes";
import { send } from "./approval";
import { Remind } from "./quote-box";
import { useCopy } from "./use-copy";

/** 도장 다음에 할 일. 짚은 말마다 물어볼 문장을 골라 담으면 업체에 보낼 문자가 그 자리에서 완성된다. */
export function NextSteps({ item, market, verdict: v, total, qty, region, place, week, asks }: {
  item: QuoteItem; market: Market; verdict: PriceVerdict; total: number; qty: number; region: string; place: string; week: string; asks: Ask[];
}) {
  const [left, setLeft] = useState<string[]>([]);
  const { notice, setNotice, copy } = useCopy();
  const message = vendorMessage(item, market, v, total, qty, [], asks.filter((a) => !left.includes(a.words)).map((a) => a.ask));
  return (
    <section aria-labelledby="next" className="mt-4">
      <h2 id="next" className="font-serif text-xl font-extrabold">이제 할 일</h2>
      {asks.length > 0 && (
        <fieldset className="mt-1">
          <legend className="leading-6">짚은 말 {asks.length}개마다 물어볼 문장을 골랐습니다. 빼고 싶은 것은 체크를 푸세요.</legend>
          {asks.map((a) => (
            <label key={a.words} className="flex cursor-pointer items-start gap-3 border-b border-line py-2.5">
              <input type="checkbox" checked={!left.includes(a.words)} onChange={() => setLeft((l) => (l.includes(a.words) ? l.filter((w) => w !== a.words) : [...l, a.words]))} className="mt-0.5 size-6 shrink-0 accent-seal" />
              <span className="min-w-0 leading-6"><span className="pen-line text-sm text-sub">{a.words}</span><span className="mt-1.5 block">{a.ask}</span></span>
            </label>
          ))}
        </fieldset>
      )}
      <h3 className="mt-3 font-bold">업체에 보낼 문자</h3>
      <p className="mt-1 rounded-lg bg-wash px-3 py-2.5 leading-7">{message}</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => copy(message, "업체에 보낼 문자를 복사했습니다.")} className="col-span-2 min-h-13 rounded-lg bg-ink px-3 text-lg font-bold text-white hover:bg-[#333d4b]">
          {v.call === "pricey" ? `${won(v.target)}으로 조정 문자 복사` : "포함 항목 묻는 문자 복사"}
        </button>
        <a href={`sms:?&body=${encodeURIComponent(message)}`} className="col-span-2 flex min-h-12 items-center justify-center rounded-lg border-2 border-ink px-2 font-bold hover:bg-wash sm:hidden">문자 앱에서 열기</a>
        <button type="button" onClick={() => copy(quoteMemo(item, market, v, total, qty, week), "결재 문서에 붙일 글을 복사했습니다.")} className="min-h-12 rounded-lg bg-wash px-2 font-bold hover:bg-desk">결재 문서용 복사</button>
        <button type="button" onClick={async () => setNotice(await send(`${place && `${place} `}${item.label} 견적 ${won(total)} 올립니다. 근거 보시고 도장 부탁드립니다.`, location.origin + quotePath(item.slug, region, { total, qty, ask: true })))} className="min-h-12 rounded-lg bg-folder px-2 font-bold text-white hover:opacity-90">부장님께 보내기</button>
        <Remind quote={{ item: item.slug, region, total, qty, week }} button />
      </div>
      <p role="status" className={notice ? "mt-2 rounded-lg bg-wash px-3 py-2 text-center font-semibold" : "sr-only"}>{notice}</p>
    </section>
  );
}
