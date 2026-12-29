"use client";

import { useState, useSyncExternalStore } from "react";
import { nextCheck, nextMeasure, shortRegion } from "@/lib/labels";
import { bundle, CALL_LABEL, compareMemo, FULL, pickOf, quoteBox, type BoxQuote, type Bundle } from "@/lib/quote-box";
import type { Change } from "@/lib/changes";
import { genrankAsked } from "@/lib/links";
import { itemOf } from "@/lib/quotes/items";
import type { ItemQuotes } from "@/lib/quotes/load";
import { judgePrice, marketOf, range, won, type PriceCall } from "@/lib/quotes/quotes";
import { GenrankLink } from "./genrank-link";
import { ChangeList } from "./since";
import { StateNotice } from "./state-notice";
import { useWeekQuotes } from "./use-week-quotes";

const useBox = () => useSyncExternalStore(quoteBox.subscribe, quoteBox.read, quoteBox.none);

/** 판정한 견적에 업체 이름을 적어 비교견적함에 넣는다. */
export function BoxForm({ quote }: { quote: Omit<BoxQuote, "id" | "name"> }) {
  const same = useBox().filter((q) => q.item === quote.item && q.region === quote.region).length;
  const [saved, setSaved] = useState<"" | "yes" | "no">("");
  if (saved === "yes") {
    return <p role="status" className="mt-4 rounded-lg bg-wash px-3 py-2 leading-7"><strong>비교견적 {same}장째 넣었습니다.</strong> {same < FULL ? "다른 업체 견적도 넣으면 비교표가 됩니다. " : ""}{nextMeasure(quote.week)} 뒤에 다시 열면 달라진 것만 첫 화면 맨 위에 보여 드립니다. <a href="#box" className="font-semibold text-pass underline underline-offset-4">비교견적함 보기</a><Remind quote={quote} /></p>;
  }
  return (
    <form className="mt-4 border-t border-line pt-3" onSubmit={(e) => {
      e.preventDefault();
      const name = String(new FormData(e.currentTarget).get("name")).trim().slice(0, 30) || `${same + 1}번째 업체`;
      setSaved(quoteBox.add({ ...quote, id: crypto.randomUUID(), name }) ? "yes" : "no");
    }}>
      <label htmlFor="box-name" className="font-bold">저장하고 다음 주에 다시 견주기</label>
      <p className="text-sm leading-6 text-sub">비교견적함에 넣어 두면, 새 값이 나온 뒤 달라진 것만 알려 드립니다.</p>
      <div className="mt-1.5 flex gap-2">
        <input id="box-name" name="name" maxLength={30} placeholder="업체 이름 (없어도 됩니다)" className="min-h-12 min-w-0 flex-1 rounded-lg border border-[#8b95a1] px-3 placeholder:text-sub" />
        <button className="min-h-12 shrink-0 rounded-lg bg-wash px-5 font-bold hover:bg-desk">넣기</button>
      </div>
      {saved === "no" && <p role="alert" className="mt-2 leading-6 text-seal">이 브라우저에는 저장할 수 없습니다. 시크릿 창이 아닌 곳에서 다시 넣어 주세요.</p>}
    </form>
  );
}

/** 새 값이 나온 뒤 월요일 오전 9시 알림. 업체 이름은 서버로 보내지 않는다. */
export function Remind({ quote: q, button = false }: { quote: Pick<BoxQuote, "item" | "region" | "total" | "qty" | "week">; button?: boolean }) {
  return <a href={`/api/calendar?${new URLSearchParams({ q: q.item, r: q.region, p: String(q.total), n: String(q.qty) })}`} className={button ? "col-span-2 flex min-h-12 items-center justify-center rounded-lg border-2 border-ink px-2 text-center font-bold hover:bg-wash" : "flex min-h-11 items-center text-sm font-semibold text-pass underline underline-offset-4"}>{button ? `${nextCheck(q.week).label.replace(" 월요일", "")} 재확인, 달력에 넣기` : `${nextCheck(q.week).label} 알림을 휴대폰 달력에 넣기`}</a>;
}

/** 견적이 아직 없는 사람에게 보여 줄 예시. 평수가 서로 달라 단가로 견주는 것이 보인다. 도장은 이번 주 값으로 찍는다. */
const DEMO: BoxQuote[] = ([["예시 가 업체", 480_000, 30], ["예시 나 업체", 390_000, 30], ["예시 다 업체", 200_000, 24]] as const)
  .map(([name, total, qty]) => ({ id: name, item: "move-in-cleaning", region: "busan", name, total, qty, week: "", call: "approve" }));

/** 다음 주의 모습을 보여 주는 지어낸 변화. 화면에도 예시라고 적는다. */
const DEMO_CHANGE = [{ id: "demo", name: "예시 가 업체", label: "입주·이사 청소", from: "pricey", to: "approve", before: "평당 1만 2,500원~1만 3,900원", after: "평당 1만 4,000원~1만 6,000원" }] as const satisfies readonly Change[];

/** 비교견적함. 같은 일의 견적을 나란히 놓고, 열 때마다 이번 주 값으로 도장을 다시 찍는다. */
export function QuoteBox({ regions }: { regions: Record<string, string> }) {
  const mine = useBox();
  const [demo, setDemo] = useState(false);
  const showing = demo && mine.length === 0;
  const list = showing ? DEMO : mine;
  const { now, failed, waiting, retry } = useWeekQuotes(list.map((q) => q.item));
  return (
    <section id="box" aria-labelledby="box-title" className="scroll-mt-4">
      <h2 id="box-title" className="font-serif text-xl font-extrabold">비교견적함</h2>
      <p className="mt-1 leading-6 text-sub">{list.length === 0 ? "업체 세 곳의 견적을 모으면 결재에 붙일 비교표가 됩니다." : showing ? "예시입니다. 저장하지 않으며, 내 견적을 넣으면 사라집니다." : waiting ? "이번 주 값으로 도장을 다시 찍는 중입니다." : "열 때마다 그 주의 값으로 도장을 다시 찍습니다. 이 브라우저에만 저장합니다."}</p>
      {failed && <div className="mt-3 bg-paper p-4"><StateNotice state={failed} onRetry={retry} /></div>}
      {list.length === 0
        ? <div className="mt-3 bg-paper px-4"><Blanks from={0} /><button type="button" onClick={() => setDemo(true)} className="min-h-12 w-full border-t border-line font-bold text-pass">예시 세 장으로 미리 보기</button></div>
        : bundle(list).map((b) => <Compare key={`${b.item}/${b.region}`} bundle={b} place={b.region ? shortRegion(regions[b.region] ?? "") : ""} data={now[b.item]} demo={showing} />)}
      {showing && <div className="mt-3 bg-paper px-4 pb-1 pt-3"><p className="pb-2 leading-6"><strong>다음 주에 값이 바뀌면</strong> 첫 화면 맨 위에 이렇게 뜹니다. 아래 변화는 지어낸 예시입니다.</p><ChangeList changes={DEMO_CHANGE} /></div>}
      {showing && <button type="button" onClick={() => setDemo(false)} className="mt-1 min-h-11 text-sm font-semibold text-sub underline underline-offset-4">예시 닫기</button>}
    </section>
  );
}

function Blanks({ from }: { from: number }) {
  return (
    <ol>{Array.from({ length: Math.max(0, FULL - from) }, (_, i) => (
      <li key={i} className="flex min-h-11 items-center gap-3 border-t border-dashed py-1.5 leading-6 border-line text-sub first:border-t-0">
        <span className="font-serif text-lg font-extrabold">{from + i + 1}</span>{i === 0 ? (from ? "다음 업체 견적을 기다리는 칸" : "위에서 견적을 판정하고 업체 이름을 적으면 여기에 꽂힙니다") : ""}
      </li>
    ))}</ol>
  );
}

const TONE: Record<PriceCall, string> = { approve: "text-pass", pricey: "text-seal", cheap: "text-fix" };

function Compare({ bundle: b, place, data, demo }: { bundle: Bundle; place: string; data?: ItemQuotes; demo: boolean }) {
  const [notice, setNotice] = useState("");
  const item = itemOf(b.item);
  if (!item) return null;
  const market = data && marketOf(data.quotes, b.item, b.region || null);
  const rows = b.quotes.map((quote) => {
    const v = market ? judgePrice(item, market, quote.total, quote.qty) : null;
    return { quote, call: v?.call ?? null, over: v?.over ?? 0 };
  });
  const pick = pickOf(rows);
  async function copy() {
    try { await navigator.clipboard.writeText(compareMemo(item!, place, rows, `${item!.per} ${range(market!.low, market!.high)}`, data!.week)); setNotice("비교표를 복사했습니다. 결재 문서에 붙이세요."); }
    catch { setNotice("복사가 막혀 있습니다. 화면을 갈무리해 붙여 주세요."); }
  }
  return (
    <div className="mt-3 bg-paper px-4 pb-4 pt-3">
      <h3 className="font-bold">{place && `${place} `}{item.label}</h3>
      {data && !market && <StateNotice state="few" />}
      {market && <p className="text-sm leading-6 text-sub">AI 답변의 보통 범위 {item.per} {range(market.low, market.high)}</p>}
      <ol className="mt-1">{rows.map(({ quote: q, call, over }, i) => {
        const changed = !demo && call && data && data.week !== q.week && call !== q.call;
        return (
          <li key={q.id} className="flex items-center gap-3 border-t border-line py-2">
            <span className="font-serif text-lg font-extrabold">{i + 1}</span>
            <span className="min-w-0 flex-1 leading-6"><span className="block font-bold">{q.name}</span>
              <span className="block text-sm text-sub">{won(q.total)}{item.qty && `, ${item.per} ${won(q.total / q.qty)}`}{call === "pricey" && `, ${won(over)} 비쌈`}</span>
              {q.checks && q.checks.length > 0 && <span className="block text-sm">확인할 것 {q.checks.length}개: {q.checks.slice(0, 3).join(", ")}{q.checks.length > 3 && " 등"}</span>}
              {q.sources?.[0] && <GenrankLink href={genrankAsked(q.sources[0])}>값이 나온 GenRank 원문</GenrankLink>}
              {changed && <span className="block text-sm font-bold text-seal">새 값이 나와 {CALL_LABEL[q.call]}에서 {CALL_LABEL[call]}로 바뀌었습니다</span>}
            </span>
            <strong className={`font-serif text-lg font-extrabold ${TONE[call ?? q.call]}`}>{demo && !call ? "" : CALL_LABEL[call ?? q.call]}</strong>
            {!demo && <button type="button" onClick={() => quoteBox.remove(q.id)} aria-label={`${q.name} 견적 빼기`} className="-mr-2 min-h-11 min-w-11 text-sm text-sub">빼기</button>}
          </li>
        );
      })}</ol>
      {rows.length < FULL && <div className="border-t border-dashed border-line"><Blanks from={rows.length} /></div>}
      {market && rows.length > 1 && (
        <>
          <p className="border-t-2 border-ink pt-3 leading-7">{pick ? <>보통 범위 안에서 가장 낮은 견적은 <strong>{pick.quote.name}</strong>입니다.</> : "보통 범위 안의 견적이 없습니다. 조정을 부탁하거나 한 곳 더 받아 보세요."}</p>
          <button type="button" onClick={copy} className="mt-2 min-h-13 w-full rounded-lg bg-ink px-3 text-lg font-bold text-white hover:bg-[#333d4b]">비교견적표 복사</button>
          <p role="status" className={notice ? "mt-2 text-center font-semibold" : "sr-only"}>{notice}</p>
        </>
      )}
      {data && <p className="mt-2 text-sm leading-6 text-sub">{nextMeasure(data.week)}에 새 값이 나옵니다. 그 뒤에 열면 도장이 바뀐 견적을 알려 드립니다. 출처: GenRank.com</p>}
    </div>
  );
}
