"use client";

import { useSyncExternalStore } from "react";
import { changeOf, type Change } from "@/lib/changes";
import { contracts, daysLeft, todayKst } from "@/lib/contracts";
import { nextMeasure } from "@/lib/labels";
import { CALL_LABEL, quoteBox } from "@/lib/quote-box";
import { itemOf } from "@/lib/quotes/items";
import { useWeekQuotes } from "./use-week-quotes";

/** 달라진 결재 건의 목록. 비교견적함의 미리 보기에서도 같은 모양을 쓴다. */
export function ChangeList({ changes }: { changes: readonly Change[] }) {
  return (
    <ul>{changes.map((c) => (
      <li key={c.id} className="border-t border-line py-2 leading-6">
        <span className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 font-bold">{c.name}<span className="font-medium text-sub">, {c.label}</span></span>
          <strong className={`shrink-0 font-serif text-lg font-extrabold ${c.from === c.to ? "" : "text-seal"}`}>{c.from === c.to ? `그대로 ${CALL_LABEL[c.to]}` : `${CALL_LABEL[c.from]} → ${CALL_LABEL[c.to]}`}</strong>
        </span>
        {c.before && c.before !== c.after && <span className="block text-sm text-sub">보통 범위 {c.before}에서 {c.after}로</span>}
      </li>
    ))}</ul>
  );
}

/** 다시 온 사람이 첫 화면 맨 위에서 보는 것: 저장한 결재 건 가운데 새 주에 달라진 것 */
export function Since() {
  const quotes = useSyncExternalStore(quoteBox.subscribe, quoteBox.read, quoteBox.none);
  const deals = useSyncExternalStore(contracts.subscribe, contracts.read, contracts.none);
  const { now, failed, retry } = useWeekQuotes(quotes.map((q) => q.item));
  if (quotes.length + deals.length === 0) return null;
  const today = todayKst();
  const soon = deals.filter((d) => daysLeft(d.end, today) <= 30);
  const changes = quotes.flatMap((q) => changeOf(q, now[q.item]) ?? []);
  const week = Object.values(now)[0]?.week ?? quotes[0]?.week;
  const news = changes.length + soon.length > 0;
  return (
    <section aria-labelledby="since" className="mb-4 bg-paper px-4 pb-2 pt-3">
      <h2 id="since" className="font-serif text-xl font-extrabold">{news ? "지난번과 달라진 것" : `내 결재 건 ${quotes.length + deals.length}개`}</h2>
      {failed && <p role="alert" className="mt-1 leading-6">새 값을 받지 못해 달라진 것을 아직 모릅니다. <button type="button" onClick={retry} className="min-h-11 font-semibold text-pass underline underline-offset-4">다시 불러오기</button></p>}
      {!news && !failed && week && <p className="mt-1 leading-6">아직 달라진 것이 없습니다. {nextMeasure(week)}에 새 값이 나오면 달라진 것만 여기에 보여 드립니다.</p>}
      {changes.length > 0 && <div className="mt-2"><ChangeList changes={changes} /></div>}
      {soon.length > 0 && <ul className={changes.length ? "" : "mt-2"}>{soon.map((d) => (
        <li key={d.id} className="flex items-baseline justify-between gap-3 border-t border-line py-2 leading-6"><span className="min-w-0 font-bold">{d.name}<span className="font-medium text-sub">, {itemOf(d.item)?.label}</span></span><strong className="shrink-0 text-seal">견적 다시 받을 때</strong></li>
      ))}</ul>}
      <p className="flex gap-x-4 text-sm font-semibold">
        {quotes.length > 0 && <a href="#box" className="inline-flex min-h-11 items-center text-pass underline underline-offset-4">비교견적함 {quotes.length}건 보기</a>}
        {deals.length > 0 && <a href="#contracts" className="inline-flex min-h-11 items-center text-pass underline underline-offset-4">계약 달력 {deals.length}건 보기</a>}
      </p>
    </section>
  );
}
