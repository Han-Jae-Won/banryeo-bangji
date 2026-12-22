"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { questionPath, quotePath, shortRegion } from "@/lib/labels";
import type { Catalog } from "@/lib/genrank/types";
import { ITEMS, itemOf } from "@/lib/quotes/items";
import type { ItemQuotes } from "@/lib/quotes/load";
import { judgePrice, marketOf, parseMoney, quoteMemo, vendorMessage, won } from "@/lib/quotes/quotes";
import { send } from "./approval";
import { ContractForm } from "./contracts";
import { Folder } from "./paper";
import { QuoteSheet } from "./quote-sheet";

export interface QuoteStart { item: string; region: string; total: number; qty: number }

const FIELD = "min-h-12 w-full rounded-lg border-2 border-ink bg-paper px-3 text-lg font-bold";
const SELECT = `${FIELD.replace("text-lg", "text-base sm:text-lg")} appearance-none pr-8 bg-[right_0.75rem_center] bg-no-repeat bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2212%22%20height=%228%22%3E%3Cpath%20d=%22M1%201l5%205%205-5%22%20fill=%22none%22%20stroke=%22%23191f28%22%20stroke-width=%222%22/%3E%3C/svg%3E')]`;
/** 견적 종류를 바꿨을 때 채워 둘 금액. 보통 범위보다 조금 높게 잡아 판정이 어떻게 나오는지 보여 준다. */
const EXAMPLE: Record<string, number> = {
  "move-in-cleaning": 480_000, "moving-5t": 1_700_000, "moving-1t": 600_000, "pest-once": 150_000, "pest-monthly": 50_000, "aircon-wall": 250_000,
  "aircon-stand": 350_000, remodeling: 80_000_000, catering: 2_500_000, "bookkeeping-company": 200_000, bookkeeping: 130_000, "labor-visit": 150_000,
};

/** 받은 견적을 적으면 AI 답변에 나온 값과 견줘 그 자리에서 도장을 찍는다. */
export function QuoteDesk({ catalog, initial, start, example = false }: { catalog: Catalog; initial: ItemQuotes; start: QuoteStart; example?: boolean }) {
  const [slug, setSlug] = useState(start.item);
  const [region, setRegion] = useState(start.region);
  const [money, setMoney] = useState(String(start.total / 10_000));
  const [count, setCount] = useState(String(start.qty));
  const [touched, setTouched] = useState(!example);
  const [data, setData] = useState<ItemQuotes | null>(initial);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState("");

  const item = itemOf(slug)!;
  const ready = data?.item === slug ? data : null;
  useEffect(() => {
    if (ready) return;
    const stop = new AbortController();
    fetch(`/api/quotes?item=${slug}`, { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(15_000)]) })
      .then((r) => (r.ok ? (r.json() as Promise<ItemQuotes>) : Promise.reject(new Error(String(r.status)))))
      .then((d) => { setData(d); setFailed(false); })
      .catch(() => { if (!stop.signal.aborted) setFailed(true); });
    return () => stop.abort();
  }, [slug, ready, attempt]);

  const regions = catalog.categories.find((c) => c.key === item.category)!.regions;
  const here = regions.includes(region) ? region : "";
  const place = here ? shortRegion(catalog.regions[here]) : "";
  const total = parseMoney(String(Number(money.replaceAll(",", "")) * 10_000));
  const qty = item.qty ? Number(count) : 1;
  const market = ready && marketOf(ready.quotes, slug, here || null);
  const verdict = market && total && qty >= 1 ? judgePrice(item, market, total, qty) : null;

  function pickItem(next: string) {
    const to = itemOf(next)!;
    setSlug(next); setCount(String(to.qty?.initial ?? 1)); setMoney(String(EXAMPLE[next] / 10_000)); setTouched(false); setFailed(false); setNotice("");
  }
  async function copy(text: string, done: string) {
    try { await navigator.clipboard.writeText(text); setNotice(done); } catch { setNotice("복사가 막혀 있습니다. 글을 길게 눌러 직접 복사해 주세요."); }
  }

  return (
    <Folder>
      <div className="px-4 pb-5 pt-4 sm:px-5">
        <div className="grid grid-cols-[1fr_1.7fr] gap-2">
          <select aria-label="지역" value={here} onChange={(e) => setRegion(e.target.value)} className={SELECT}>
            {regions.map((r) => <option key={r} value={r}>{shortRegion(catalog.regions[r])}</option>)}
            <option value="">그 밖</option>
          </select>
          <select aria-label="견적 종류" value={slug} onChange={(e) => pickItem(e.target.value)} className={SELECT}>
            {ITEMS.map((i) => <option key={i.slug} value={i.slug}>{i.label}</option>)}
          </select>
        </div>
        <div className={`mt-2 grid gap-2 ${item.qty ? "grid-cols-[1fr_1.7fr]" : ""}`}>
          {item.qty && (
            <label className="relative block"><span className="sr-only">{item.qty.label}</span>
              <input inputMode="numeric" value={count} onChange={(e) => { setCount(e.target.value.replace(/[^\d.]/g, "")); setTouched(true); }} className={`${FIELD} pr-9 text-right`} />
              <span aria-hidden className="absolute right-3 top-1/2 -translate-y-1/2 font-bold">{item.qty.unit}</span>
            </label>
          )}
          <label className="relative block"><span className="sr-only">받은 견적 금액, 만 원 단위</span>
            <span aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-sub">{item.per === "월" ? "월 금액" : "받은 금액"}</span>
            <input inputMode="decimal" value={money} onFocus={(e) => e.target.select()} onChange={(e) => { setMoney(e.target.value.replace(/[^\d.,]/g, "")); setTouched(true); }} className={`${FIELD} pl-20 pr-14 text-right`} />
            <span aria-hidden className="absolute right-3 top-1/2 -translate-y-1/2 font-bold">만 원</span>
          </label>
        </div>
        {!touched && <p className="mt-2 text-sm text-sub">예시로 넣은 금액입니다. 받은 견적으로 바꿔 보세요.</p>}

        <div className="mt-4 border-t-2 border-ink pt-4" aria-live="polite">
          {!ready && !failed && <div role="status"><p className="font-bold">AI 답변에서 값을 찾는 중입니다</p><div className="mt-4 h-24 animate-pulse bg-wash" /></div>}
          {failed && !ready && <div><p className="leading-7">값을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.</p><button type="button" onClick={() => { setFailed(false); setAttempt((n) => n + 1); }} className="mt-3 min-h-11 rounded-lg bg-ink px-4 font-semibold text-white">다시 불러오기</button></div>}
          {ready && !market && <p className="leading-7">이번 주 AI 답변에는 {item.label} 값이 너무 적어 판정하지 않습니다. 업체 두 곳 이상에서 견적을 받아 비교하세요.</p>}
          {market && !verdict && <p className="leading-7">{item.qty ? `${item.qty.label}와 받은 금액을` : "받은 금액을"} 적으면 바로 도장을 찍어 드립니다.</p>}
          {market && verdict && total && (
            <>
              <QuoteSheet item={item} market={market} verdict={verdict} total={total} qty={qty} region={here} regionLabel={place} week={ready.week} animate={touched} />
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => copy(vendorMessage(item, market, verdict, total, qty), "업체에 보낼 문자를 복사했습니다.")} className="col-span-2 min-h-13 rounded-lg bg-ink px-3 text-lg font-bold text-white hover:bg-[#333d4b]">
                  {verdict.call === "pricey" ? `${won(verdict.target)}으로 조정 문자 복사` : "포함 항목 묻는 문자 복사"}
                </button>
                <button type="button" onClick={() => copy(quoteMemo(item, market, verdict, total, qty, ready.week), "결재 문서에 붙일 글을 복사했습니다.")} className="min-h-12 rounded-lg bg-wash px-2 font-bold hover:bg-desk">결재 문서용 복사</button>
                <button type="button" onClick={async () => setNotice(await send(`${place && `${place} `}${item.label} 견적 ${won(total)} 올립니다. 근거 보시고 도장 부탁드립니다.`, location.origin + quotePath(slug, here, { total, qty, ask: true })))} className="min-h-12 rounded-lg bg-folder px-2 font-bold text-white hover:opacity-90">부장님께 보내기</button>
              </div>
              <p role="status" className={notice ? "mt-2 rounded-lg bg-wash px-3 py-2 text-center font-semibold" : "sr-only"}>{notice}</p>
              <p className="mt-3 text-sm leading-6">금액이 괜찮다면 업체도 확인하세요. <Link href={here ? questionPath(item.category, here) : "/check"} className="inline-flex min-h-11 items-center font-semibold text-pass underline underline-offset-4">{place && `${place} `}업체 근거와 전화번호 보기</Link></p>
              <ContractForm key={slug} item={item} region={here} total={total} qty={qty} />
            </>
          )}
        </div>
      </div>
    </Folder>
  );
}
