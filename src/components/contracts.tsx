"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { addContract, addDays, daysLeft, dayName, noContracts, readContracts, removeContract, renewDay, subscribeContracts, todayKst, type Contract } from "@/lib/contracts";
import { quotePath } from "@/lib/labels";
import { itemOf, type QuoteItem } from "@/lib/quotes/items";
import type { ItemQuotes } from "@/lib/quotes/load";
import { judgePrice, marketOf, won } from "@/lib/quotes/quotes";

/** 견적이 통과된 뒤: 끝나는 날을 적어 두면 견적을 다시 받을 때를 알려 준다. */
export function ContractForm({ item, region, total, qty }: { item: QuoteItem; region: string; total: number; qty: number }) {
  const [saved, setSaved] = useState<"" | "yes" | "no">("");
  const [today, setToday] = useState("");
  if (saved) return <p role="status" className="border-t border-line pt-3 leading-7">{saved === "yes" ? <>계약 달력에 적었습니다. <Link href="/#contracts" className="font-semibold text-pass underline underline-offset-4">첫 화면에서 보기</Link></> : "이 브라우저에는 저장할 수 없습니다. 시크릿 창이 아닌 곳에서 다시 적어 주세요."}</p>;
  return (
    <details className="group border-t border-line" onToggle={() => setToday(todayKst())}>
      <summary className="flex min-h-12 cursor-pointer items-center justify-between font-bold">계약했다면 {item.yearly ? "끝나는 날" : "다음에 맡길 날"} 적어 두기<span aria-hidden className="text-sub group-open:rotate-180">▾</span></summary>
      {today && <form className="grid grid-cols-2 gap-2 pb-1" onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const c: Contract = { id: crypto.randomUUID(), item: item.slug, region, name: String(f.get("name")).trim().slice(0, 40), total, qty, end: String(f.get("end")) };
        setSaved(addContract(c) ? "yes" : "no");
      }}>
        <label className="text-sm font-semibold">업체 이름<input name="name" required maxLength={40} className="mt-1 min-h-12 w-full rounded-lg border border-[#8b95a1] px-3 text-base font-normal" /></label>
        <label className="text-sm font-semibold">{item.yearly ? "계약 끝나는 날" : "다음에 맡길 날"}<input name="end" type="date" required min={addDays(today, 1)} defaultValue={addDays(today, 365)} className="mt-1 min-h-12 w-full rounded-lg border border-[#8b95a1] bg-paper px-2 text-base font-normal" /></label>
        <button className="col-span-2 min-h-12 rounded-lg bg-wash font-bold hover:bg-desk">계약 달력에 적기</button>
        <p className="col-span-2 text-sm leading-6 text-sub">30일 전부터 견적을 다시 받으라고 알려 드립니다. 이 브라우저에만 저장합니다.</p>
      </form>}
    </details>
  );
}

type Now = Record<string, ItemQuotes>;

/** 우리 회사 계약 달력. 끝나는 날이 가까운 순서로, 이번 주 AI 답변의 값과 다시 견준다. */
export function Contracts() {
  const list = useSyncExternalStore(subscribeContracts, readContracts, noContracts);
  const [now, setNow] = useState<Now>({});
  const items = [...new Set(list.map((c) => c.item))].join();
  useEffect(() => {
    let live = true;
    for (const slug of items.split(",").filter(Boolean)) {
      fetch(`/api/quotes?item=${slug}`).then((r) => (r.ok ? (r.json() as Promise<ItemQuotes>) : null))
        .then((d) => { if (live && d) setNow((all) => ({ ...all, [slug]: d })); })
        .catch(() => { /* 새 값을 못 받아도 날짜는 보여 준다 */ });
    }
    return () => { live = false; };
  }, [items]);
  if (list.length === 0) return null;
  const today = todayKst();
  return (
    <section id="contracts" className="mt-6 scroll-mt-4">
      <h2 className="font-serif text-xl font-extrabold">우리 회사 계약 달력</h2>
      <ul className="mt-3 grid gap-2">{list.map((c) => <Row key={c.id} contract={c} data={now[c.item]} today={today} />)}</ul>
    </section>
  );
}

function Row({ contract: c, data, today }: { contract: Contract; data?: ItemQuotes; today: string }) {
  const item = itemOf(c.item);
  if (!item) return null;
  const left = daysLeft(c.end, today);
  const soon = left <= 30;
  const market = data && marketOf(data.quotes, c.item, c.region || null);
  const v = market && judgePrice(item, market, c.total, c.qty);
  return (
    <li className="bg-paper px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold leading-6">{c.name}</p>
          <p className="text-sm leading-6 text-sub">{item.label}, {won(c.total)}</p>
        </div>
        <p className={`shrink-0 text-right font-serif text-xl font-extrabold ${soon ? "text-seal" : ""}`}>{left < 0 ? "지남" : left === 0 ? "오늘" : `${left}일 남음`}</p>
      </div>
      <p className="mt-1 leading-6">
        {soon ? <strong className="text-seal">지금 견적을 다시 받을 때입니다. </strong> : `${dayName(renewDay(c.end, today))}부터 견적을 다시 받으세요. `}
        {v && (v.call === "pricey" ? `이번 주 AI 답변 기준으로는 ${won(v.over)} 비싸게 쓰고 있습니다.` : v.call === "cheap" ? "이번 주 AI 답변의 보통 범위보다 쌉니다." : "이번 주에도 보통 범위 안입니다.")}
      </p>
      <p className="flex flex-wrap items-center gap-x-4 text-sm font-semibold">
        <Link href={quotePath(c.item, c.region, { total: c.total, qty: c.qty })} className="inline-flex min-h-11 items-center text-pass underline underline-offset-4">새 견적과 비교</Link>
        {left > 0 && <a href={`/api/calendar?${new URLSearchParams({ q: c.item, r: c.region, d: c.end, p: String(c.total), n: String(c.qty) })}`} className="inline-flex min-h-11 items-center text-pass underline underline-offset-4">휴대폰 달력에 넣기</a>}
        <button type="button" onClick={() => removeContract(c.id)} aria-label={`${c.name} 계약 지우기`} className="ml-auto min-h-11 px-1 text-sub">지우기</button>
      </p>
    </li>
  );
}
