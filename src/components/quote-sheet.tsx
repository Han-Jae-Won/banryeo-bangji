import { surfaceLabel, weekLabel } from "@/lib/labels";
import { genrankAsked, genrankCategory, genrankQuestion } from "@/lib/links";
import type { QuoteItem } from "@/lib/quotes/items";
import { pickEvidence, range, won, type Market, type PriceCall, type PriceVerdict, type Quote } from "@/lib/quotes/quotes";
import { GenrankLink } from "./genrank-link";
import { PriceRuler } from "./price-ruler";
import { Stamp } from "./seal";

export const CALL_STAMP: Record<PriceCall, "approve" | "reject" | "hold"> = { approve: "approve", pricey: "reject", cheap: "hold" };

/** 판정, 자, 근거 문장. 담당자 화면과 부장님 화면이 같은 것을 본다. */
export function QuoteSheet({ item, market: m, verdict: v, total, qty, region, regionLabel, week, stamp = true, animate = false }: {
  item: QuoteItem; market: Market; verdict: PriceVerdict; total: number; qty: number; region: string; regionLabel: string; week: string; stamp?: boolean; animate?: boolean;
}) {
  const evidence = pickEvidence(m.quotes, region || null);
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
      <details className="group mt-3 border-t border-line">
        <summary className="flex min-h-12 cursor-pointer items-center justify-between font-bold">AI가 실제로 쓴 문장 {evidence.length}개<span aria-hidden className="text-sub group-open:rotate-180">▾</span></summary>
        <p className="pb-2 text-sm leading-6 text-sub">
          {m.scope === "region" ? `${regionLabel} 이름을 넣어 물은 답변만 썼습니다.` : regionLabel ? `${regionLabel} 답변에는 값이 적어, 전국과 다른 지역의 답변까지 함께 썼습니다.` : "전국과 지역 답변을 함께 썼습니다."}
          {" "}{m.froms > 0 && `${m.froms}개는 “얼마부터”로 적힌 시작 가격입니다. `}부가세 포함 여부는 문장마다 다릅니다.
        </p>
        <ul>{evidence.map((q, i) => <Said key={i} quote={q} item={item} />)}</ul>
      </details>
      <p className="border-t border-line pt-3 text-sm leading-6 text-sub"><strong className="text-ink">{weekLabel(week)} · 출처: GenRank.com</strong><br />AI 답변에 적힌 값을 반려방지가 모아 계산했습니다. 검증된 시세가 아니며 GenRank의 발표도 아닙니다.</p>
      <p className="flex flex-wrap gap-x-4">
        {region && <GenrankLink href={genrankQuestion(item.category, region)}>{regionLabel} 질문의 답변 원문</GenrankLink>}
        <GenrankLink href={genrankCategory(item.category)}>이 업종의 GenRank 페이지</GenrankLink>
      </p>
    </>
  );
}

function Said({ quote: q, item }: { quote: Quote; item: QuoteItem }) {
  return (
    <li className="border-t border-line py-2.5">
      <p className="flex flex-wrap justify-between gap-x-3 text-sm"><strong>{surfaceLabel({ id: q.model, name: q.model })}{q.region ? "" : ", 전국 질문"}</strong><span className="font-bold">{item.per} {range(q.low, q.high)}</span></p>
      <p className="mt-0.5 line-clamp-4 leading-6">{q.text}</p>
      <GenrankLink href={genrankAsked(q.question)}>답변 원문</GenrankLink>
    </li>
  );
}
