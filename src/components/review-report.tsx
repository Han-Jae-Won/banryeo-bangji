"use client";

import { useState } from "react";
import { opinionOf, requestsOf } from "@/lib/forensics/analyze";
import type { Finding } from "@/lib/forensics/types";
import { insightOf } from "@/lib/insights/calculate";
import type { Bin } from "@/lib/insights/types";
import { quotePath } from "@/lib/labels";
import { CALL_LABEL } from "@/lib/quote-box";
import type { QuoteItem } from "@/lib/quotes/items";
import { pickEvidence, quoteMemo, vendorMessage, won, type Market, type PriceVerdict, type Quote } from "@/lib/quotes/quotes";
import { sourcesOf } from "@/lib/quotes/sources";
import { send } from "./approval";
import { ForensicsPanel } from "./forensics-panel";
import { InsightsPanel } from "./insights-panel";
import { Remind } from "./quote-box";
import { QuoteSheet } from "./quote-sheet";
import { SourceList } from "./source-list";
import { useCopy } from "./use-copy";

const STATE = { go: "text-pass", ask: "text-fix", stop: "text-seal" } as const;

/** 견적 검토 보고서: 가격, 포렌식, 데이터, 출처, 마지막 의견을 한 흐름으로 읽는다. */
export function ReviewReport({ item, market, verdict: v, total, qty, region, place, week, quotes, findings, read, names, stamp, animate = false }: {
  item: QuoteItem; market: Market; verdict: PriceVerdict; total: number; qty: number; region: string; place: string; week: string;
  /** 이 견적 종류의 값 전부 */
  quotes: Quote[];
  findings: Finding[]; read: boolean; names: Record<string, string>; stamp: boolean; animate?: boolean;
}) {
  const [left, setLeft] = useState<string[]>([]);
  const [bin, setBin] = useState<Bin | null>(null);
  const { notice, setNotice, copy } = useCopy();
  const insight = insightOf(quotes, item.slug);
  const opinion = opinionOf(v, findings, market.quotes.length);
  const message = vendorMessage(item, market, v, total, qty, [], requestsOf(findings.filter((f) => !left.includes(f.id)), read));
  const links = sourcesOf(pickEvidence(market.quotes, region || null), week).flatMap((s) => s.url ?? []);
  const memo = quoteMemo(item, market, v, total, qty, week, { checks: [...new Set(findings.map((f) => f.label))], links: [...new Set(links)].slice(0, 3) });
  return (
    <div>
      <h2 className="font-serif text-2xl font-extrabold">견적 검토 보고서</h2>
      <p className={`mt-1 text-lg font-bold leading-7 ${STATE[opinion.state]}`}>{opinion.title}</p>
      <dl className="mt-2 grid grid-cols-3 divide-x divide-line border-y border-line text-center">
        {[["가격 판정", CALL_LABEL[v.call]], ["확인할 것", `${findings.length}개`], ["견준 값", `${market.quotes.length}개`]].map(([k, n]) => (
          <div key={k} className="flex flex-col-reverse py-2"><dt className="text-sm text-sub">{k}</dt><dd className="font-serif text-xl font-extrabold tabular-nums">{n}</dd></div>
        ))}
      </dl>
      <section aria-labelledby="price" className="mt-5">
        <h3 id="price" className="mb-2 font-serif text-xl font-extrabold">1. 가격 적정성</h3>
        <QuoteSheet item={item} market={market} verdict={v} total={total} qty={qty} week={week} stamp={stamp} animate={animate} />
      </section>
      <ForensicsPanel findings={findings} read={read} left={left} toggle={(id) => setLeft((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]))}
        message={message} copyLabel={v.call === "pricey" ? `${won(v.target)}으로 조정 문자 복사` : "조건 묻는 문자 복사"} />
      {insight && <InsightsPanel insight={insight} item={item} quotes={quotes} unit={v.unit} region={region} place={place} week={week} names={names} bin={bin} pick={setBin} />}
      <SourceList item={item} quotes={bin ? quotes : market.quotes} region={region} place={place} week={week} scope={market.scope} bin={bin} clear={() => setBin(null)} />
      <section aria-labelledby="opinion" className="mt-6 border-t-2 border-ink pt-3">
        <h3 id="opinion" className="font-serif text-xl font-extrabold">5. 최종 검토 의견</h3>
        <p className={`mt-1 font-bold leading-7 ${STATE[opinion.state]}`}>{opinion.title}</p>
        <p className="leading-7">{opinion.text}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => copy(memo, "결재 문서에 붙일 글을 복사했습니다.")} className="min-h-12 rounded-lg bg-wash px-2 font-bold hover:bg-desk">결재 문서용 복사</button>
          <button type="button" onClick={async () => setNotice(await send(`${place && `${place} `}${item.label} 견적 ${won(total)} 올립니다. 근거 보시고 도장 부탁드립니다.`, location.origin + quotePath(item.slug, region, { total, qty, ask: true })))} className="min-h-12 rounded-lg bg-folder px-2 font-bold text-white hover:opacity-90">부장님께 보내기</button>
          <Remind quote={{ item: item.slug, region, total, qty, week }} button />
        </div>
        <p role="status" className={notice ? "mt-2 rounded-lg bg-wash px-3 py-2 text-center font-semibold" : "sr-only"}>{notice}</p>
      </section>
    </div>
  );
}
