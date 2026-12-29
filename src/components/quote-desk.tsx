"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { questionPath, shortRegion } from "@/lib/labels";
import type { Catalog } from "@/lib/genrank/types";
import { failureOf, fetchJson, type LoadFailure } from "@/lib/fetch-json";
import { keepLastQuote, noLastQuote, readLastQuote, saveLastQuote, type LastQuote } from "@/lib/last-quote";
import { analyze } from "@/lib/forensics/analyze";
import { ITEMS, itemOf } from "@/lib/quotes/items";
import type { ItemQuotes } from "@/lib/quotes/load";
import { markLetter, readLetter, type Letter } from "@/lib/quotes/letter";
import { judgePrice, marketOf, parseMoney, pickEvidence, won } from "@/lib/quotes/quotes";
import { LETTERS } from "@/lib/quotes/samples";
import { clearShared, sharedLetter } from "@/lib/shared-letter";
import { rulesFor } from "@/lib/quotes/rules";
import { BoxForm } from "./quote-box";
import { ExampleVerdict } from "./example-verdict";
import { InstallShare } from "./install-share";
import { ContractForm } from "./contracts";
import { Folder } from "./paper";
import { ReviewReport } from "./review-report";
import { StateNotice } from "./state-notice";
import { RedPen } from "./red-pen";

export interface QuoteStart { item: string; region: string; total: number; qty: number }

const FIELD = "min-h-12 w-full rounded-lg border-2 border-ink bg-paper px-3 text-lg font-bold";
const SELECT = `${FIELD.replace("text-lg", "text-base sm:text-lg")} appearance-none pr-8 bg-[right_0.75rem_center] bg-no-repeat bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2212%22%20height=%228%22%3E%3Cpath%20d=%22M1%201l5%205%205-5%22%20fill=%22none%22%20stroke=%22%23191f28%22%20stroke-width=%222%22/%3E%3C/svg%3E')]`;
/** 견적 종류를 바꿨을 때 채워 둘 금액. 보통 범위보다 조금 높게 잡아 판정이 어떻게 나오는지 보여 준다. */
const EXAMPLE: Record<string, number> = {
  "move-in-cleaning": 480_000, "moving-5t": 1_700_000, "moving-1t": 600_000, "pest-once": 150_000, "pest-monthly": 50_000, "aircon-wall": 250_000,
  "aircon-stand": 350_000, remodeling: 80_000_000, catering: 2_500_000, "bookkeeping-company": 200_000, bookkeeping: 130_000, "labor-visit": 150_000,
};

/** "부산", "수원"처럼 문자에 적힐 만한 이름에서 지역 slug로 */
const shortNames = (catalog: Catalog) => Object.fromEntries(Object.entries(catalog.regions).map(([slug, name]) => [slug, shortRegion(name)]));
const regionNames = (catalog: Catalog) => Object.fromEntries(Object.entries(catalog.regions).map(([slug, name]) => [shortRegion(name), slug]));

/**
 * 받은 견적 문자를 붙여 넣거나 금액을 적으면, AI 답변에 나온 값과 견줘 그 자리에서 도장을 찍는다.
 * inputFirst는 첫 화면용: 예시 견적보다 견적 문자 입력창을 먼저 열고, 예시는 입력창 아래에서 연다.
 */
export function QuoteDesk({ catalog, initial, start, example = false, inputFirst = false }: { catalog: Catalog; initial: ItemQuotes; start: QuoteStart; example?: boolean; inputFirst?: boolean }) {
  const [mode, setMode] = useState<"letter" | "amount">(inputFirst ? "letter" : "amount");
  const [text, setText] = useState("");
  const [letter, setLetter] = useState<Letter | null>(null);
  const [sample, setSample] = useState(0);
  const [writing, setWriting] = useState(inputFirst);
  const [focusBox, setFocusBox] = useState(false);
  const [fixing, setFixing] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const last = useSyncExternalStore(keepLastQuote, readLastQuote, noLastQuote);
  const [slug, setSlug] = useState(start.item);
  const [region, setRegion] = useState(start.region);
  const [money, setMoney] = useState(String(start.total / 10_000));
  const [count, setCount] = useState(String(start.qty));
  const [touched, setTouched] = useState(inputFirst ? false : !example);
  const [data, setData] = useState<ItemQuotes | null>(initial);
  const [failed, setFailed] = useState<LoadFailure | null>(null);
  const [attempt, setAttempt] = useState(0);

  const item = itemOf(slug)!;
  const ready = data?.item === slug ? data : null;
  useEffect(() => {
    if (ready) return;
    const stop = new AbortController();
    fetchJson<ItemQuotes>(`/api/quotes?item=${slug}`, stop.signal)
      .then((d) => { setData(d); setFailed(null); })
      .catch((e) => { if (!stop.signal.aborted) setFailed(failureOf(e)); });
    return () => stop.abort();
  }, [slug, ready, attempt]);

  const regions = catalog.categories.find((c) => c.key === item.category)!.regions;
  const here = regions.includes(region) ? region : "";
  const place = here ? shortRegion(catalog.regions[here]) : "";
  const total = parseMoney(String(Number(money.replaceAll(",", "")) * 10_000));
  const qty = item.qty ? Number(count) : 1;
  const market = ready && marketOf(ready.quotes, slug, here || null);
  const verdict = market && total && qty >= 1 ? judgePrice(item, market, total, qty) : null;

  const marks = mode === "letter" && letter ? markLetter(text, letter, item, market || null, verdict, ready?.extras ?? []) : [];
  const rules = mode === "letter" && letter && total ? rulesFor(text, slug, total) : [];
  const read = mode === "letter" && !!letter;
  const findings = ready ? analyze({ text: read ? text : "", item: slug, marks, rules, quotes: ready.quotes }) : [];
  const unread = mode === "letter" && letter && (!letter.item ? "noItem" : !letter.at && !money ? "noMoney" : null);
  const call = verdict?.call;
  const week = ready?.week;
  useEffect(() => {
    if (touched && total && call && week && !unread) saveLastQuote({ item: slug, region: here, total, qty, week, call });
  }, [touched, slug, here, total, qty, call, week, unread]);

  function pickItem(next: string) {
    const to = itemOf(next)!;
    setSlug(next); setCount(String(to.qty?.initial ?? 1)); setFailed(null);
    if (mode === "letter") { setLetter((l) => l && { ...l, item: next }); return; }
    setMoney(String(EXAMPLE[next] / 10_000)); setTouched(false);
  }
  function mark(raw: string, mine = true) {
    const found = readLetter(raw, regionNames(catalog));
    clearShared();
    setText(raw); setLetter(found); setWriting(false); setTouched(mine); setFailed(null);
    setFixing(!found.item || !found.total);
    if (found.item) { setSlug(found.item); setCount(String(found.qty ?? itemOf(found.item)!.qty?.initial ?? 1)); }
    setRegion(found.region ?? "");
    setMoney(found.total ? String(found.total / 10_000) : "");
  }
  // 문자 앱에서 공유한 글이 있으면 붙여 넣은 것처럼 바로 읽는다.
  const receive = useEffectEvent(() => {
    const shared = inputFirst ? sharedLetter() : null;
    if (shared === null) return;
    setMode("letter");
    if (shared) mark(shared); else startWriting();
  });
  useEffect(() => {
    const frame = requestAnimationFrame(() => receive());
    return () => cancelAnimationFrame(frame);
  }, []);
  /** 직접 여는 입력창은 바로 쳐 넣을 수 있게 커서를 둔다. 첫 화면에 처음부터 열린 입력창은 건드리지 않는다. */
  function startWriting() { setWriting(true); setFocusBox(true); }
  /** 예시 견적 문자를 읽혀 빨간펜과 도장을 보여 준다. */
  function showExample(n = 0) { setSample(n); mark(LETTERS[n], false); }
  function nextSample() { showExample((sample + 1) % LETTERS.length); }
  function reopen(q: LastQuote) {
    setMode("amount"); setWriting(false); setFixing(false); setSlug(q.item); setRegion(q.region); setMoney(String(q.total / 10_000)); setCount(String(q.qty)); setTouched(true);
  }

  return (
    <>
    <Folder>
      <div className="px-4 pb-5 pt-4 sm:px-5">
        <div role="group" aria-label="견적 넣는 방법" className="mb-3 grid grid-cols-2 gap-1 rounded-lg bg-wash p-1">
          {([["letter", "견적 문자 붙여 넣기"], ["amount", "금액만 적기"]] as const).map(([id, name]) => (
            <button key={id} type="button" aria-pressed={mode === id} onClick={() => { setMode(id); if (id === "amount") setWriting(false); else if (!letter) startWriting(); }}
              className={`min-h-11 rounded-md px-1 text-[0.9375rem] font-bold ${mode === id ? "bg-ink text-white" : "text-sub hover:bg-desk"}`}>{name}</button>
          ))}
        </div>
        {mode === "letter" && (writing ? (
          <>
            <form onSubmit={(e) => { e.preventDefault(); const v = box.current!.value.trim(); if (v) mark(v); else box.current!.focus(); }}>
              <textarea ref={box} autoFocus={focusBox} rows={5} maxLength={2000} aria-label="업체가 보낸 견적 문자" placeholder="업체가 보낸 문자나 견적서 글을 그대로 붙여 넣으세요"
                onPaste={(e) => { if (!e.currentTarget.value) { const v = e.clipboardData.getData("text").trim().slice(0, 2000); if (v) { e.preventDefault(); mark(v); } } }}
                className="letter block w-full rounded-none border-2 border-ink px-3 py-1 text-base leading-9 placeholder:text-sub" />
              <button className="mt-2 min-h-13 w-full rounded-lg bg-seal text-lg font-bold text-white hover:opacity-90">빨간펜 받기</button>
              <p className="mt-2 text-sm leading-6 text-sub">붙여 넣은 글은 이 기기 안에서만 읽습니다. 서버로 보내지도, 저장하지도 않습니다.</p>
            </form>
            <button type="button" onClick={() => showExample(0)} aria-label="예시 견적으로 먼저 보기" className="mt-3 flex min-h-12 w-full items-center justify-between gap-2 rounded-lg bg-wash px-3 py-2 text-left text-sm leading-5 hover:bg-desk">
              <span>견적 문자를 아직 안 받았나요?<span className="block text-sub">부산 30평 입주청소 48만원 예시 견적</span></span>
              <span className="shrink-0 font-bold text-pass">예시 보기</span>
            </button>
          </>
        ) : (
          <>
            {!touched && <p className="mb-1 flex items-center justify-between text-sm font-bold text-sub">예시 견적 문자<button type="button" onClick={nextSample} className="-my-2 min-h-11 text-pass underline underline-offset-4">다른 예시 보기</button></p>}
            <RedPen text={text} marks={marks} call={unread ? null : verdict?.call ?? null} animate={touched} />
            <button type="button" onClick={() => startWriting()} className="mt-2 min-h-13 w-full rounded-lg bg-seal px-2 text-lg font-bold text-white hover:opacity-90">{touched ? "다른 견적 문자 넣기" : "내가 받은 견적 문자 넣기"}</button>
            <InstallShare />
            {touched && <button type="button" onClick={() => showExample(0)} className="mt-1 flex min-h-11 w-full items-center justify-center text-sm font-semibold text-pass underline underline-offset-4">예시 견적으로 먼저 보기</button>}
            {!unread && !fixing && total && <p className="mt-1 flex items-center justify-between gap-2 text-sm leading-6 text-sub"><span>{[place, item.label, item.qty && `${qty}${item.qty.unit}`, won(total)].filter(Boolean).join(", ")}{total ? "으로 읽었습니다." : ""}</span><button type="button" onClick={() => setFixing(true)} className="min-h-11 shrink-0 font-semibold text-pass underline underline-offset-4">고치기</button></p>}
          </>
        ))}
        {(mode === "amount" || (fixing && !writing)) && <div className={mode === "letter" ? "mt-3" : ""}>
        <div className="grid grid-cols-[1fr_1.7fr] gap-2">
          <select aria-label="지역" value={here} onChange={(e) => setRegion(e.target.value)} className={SELECT}>
            {regions.map((r) => <option key={r} value={r}>{shortRegion(catalog.regions[r])}</option>)}
            <option value="">그 밖</option>
          </select>
          <select aria-label="견적 종류" value={unread === "noItem" ? "" : slug} onChange={(e) => pickItem(e.target.value)} className={SELECT}>
            {unread === "noItem" && <option value="" disabled>종류 고르기</option>}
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
            <span aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-sub">{item.per === "월" ? "월" : "총액"}</span>
            <input inputMode="decimal" value={money} onFocus={(e) => e.target.select()} onChange={(e) => { setMoney(e.target.value.replace(/[^\d.,]/g, "")); setTouched(true); }} className={`${FIELD} pl-12 pr-15 text-right`} />
            <span aria-hidden className="absolute right-3 top-1/2 -translate-y-1/2 font-bold">만 원</span>
          </label>
        </div>
        </div>}
        {!touched && last && <button type="button" onClick={() => reopen(last)} className="mt-2 flex min-h-12 w-full items-center justify-between gap-2 rounded-lg bg-wash px-3 text-left text-sm leading-5 hover:bg-desk"><span>지난번 견적 <strong>{itemOf(last.item)?.label} {won(last.total)}</strong><span className="block text-sub">{week && last.week !== week ? "그 사이 값이 새로 나왔습니다. 도장이 바뀌었는지 보세요" : "값은 매주 새로 나옵니다. 다음 주에 다시 판정하세요"}</span></span><span className="shrink-0 font-bold text-pass">다시 판정</span></button>}

        {!writing && <div className="mt-4 border-t-2 border-ink pt-4" aria-live="polite">
          {unread && <StateNotice state={unread} />}
          {!unread && !ready && <StateNotice state={failed ?? "loading"} onRetry={failed ? () => { setFailed(null); setAttempt((n) => n + 1); } : undefined} />}
          {!unread && ready && !market && <StateNotice state="few" />}
          {!unread && market && !verdict && <p className="leading-7">{item.qty ? `${item.qty.label}와 받은 금액을` : "받은 금액을"} 적으면 바로 도장을 찍어 드립니다.</p>}
          {!unread && market && verdict && total && (
            <>
              <ReviewReport key={`${text}${slug}${here}`} item={item} market={market} verdict={verdict} total={total} qty={qty} region={here} place={place} week={ready.week} quotes={ready.quotes} findings={findings} read={read} names={shortNames(catalog)} stamp={mode === "amount"} animate={touched} />
              <BoxForm key={`${slug}${here}${total}`} quote={{ item: slug, region: here, total, qty, week: ready.week, call: verdict.call, low: market.low, high: market.high, checks: [...new Set(findings.map((f) => f.label))], sources: [...new Set(pickEvidence(market.quotes, here || null).filter((q) => q.source && !q.source.gone).map((q) => q.question))].slice(0, 3) }} />
              <p className="mt-3 text-sm leading-6">금액이 괜찮다면 업체도 확인하세요. <Link href={here ? questionPath(item.category, here) : "/check"} className="inline-flex min-h-11 items-center font-semibold text-pass underline underline-offset-4">{place && `${place} `}업체 근거와 전화번호 보기</Link></p>
              <ContractForm key={slug} item={item} region={here} total={total} qty={qty} />
            </>
          )}
        </div>}
      </div>
    </Folder>
    {/* 받은 견적을 넣거나 예시를 열면, 결재판 안의 결과가 이 자리를 대신한다. */}
    {inputFirst && !letter && mode === "letter" && <ExampleVerdict catalog={catalog} data={initial} text={LETTERS[0]} letter={readLetter(LETTERS[0], regionNames(catalog))} />}
    </>
  );
}
