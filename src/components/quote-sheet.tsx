import { weekLabel } from "@/lib/labels";
import type { QuoteItem } from "@/lib/quotes/items";
import { won, type Market, type PriceCall, type PriceVerdict } from "@/lib/quotes/quotes";
import { PriceRuler } from "./price-ruler";
import { Stamp } from "./seal";

export const CALL_STAMP: Record<PriceCall, "approve" | "reject" | "hold"> = { approve: "approve", pricey: "reject", cheap: "hold" };

/** 판정과 자. 근거가 된 답변은 SourceList가 이어서 보여 준다. */
export function QuoteSheet({ item, market: m, verdict: v, total, qty, week, stamp = true, animate = false }: {
  item: QuoteItem; market: Market; verdict: PriceVerdict; total: number; qty: number; week: string; stamp?: boolean; animate?: boolean;
}) {
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm leading-6 text-sub">{item.label}{item.qty && ` ${qty.toLocaleString("ko-KR")}${item.qty.unit}`}, {won(total)}</p>
          <p className="font-serif text-[1.625rem] font-extrabold leading-tight">“{v.line}”</p>
          <p className="mt-1.5 leading-6">{v.call === "pricey"
            ? <>보통 범위보다 <strong className="text-seal">{won(v.over)} 비쌉니다.</strong> AI가 말한 값 {m.quotes.length}개 중 {v.above}개보다 높습니다.</>
            : v.note}</p>
        </div>
        {stamp && <Stamp key={`${v.call}${animate}`} kind={CALL_STAMP[v.call]} animate={animate} className="mt-1 size-20! shrink-0 text-2xl!" />}
      </div>
      <PriceRuler market={m} unit={v.unit} per={item.per} />
      <p className="mt-3 text-sm leading-6 text-sub"><strong className="text-ink">{weekLabel(week)} · 출처: GenRank.com</strong><br />AI 답변에 적힌 값을 반려방지가 모아 계산했습니다. 검증된 시세가 아니며 GenRank의 발표도 아닙니다.</p>
    </>
  );
}
