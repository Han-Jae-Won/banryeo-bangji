"use client";

import { sentencesOf, THIN } from "@/lib/forensics/analyze";
import type { Bin, MarketInsight } from "@/lib/insights/types";
import { SOURCE, surfaceLabel, weekLabel } from "@/lib/labels";
import { genrankAsked, genrankCategory, genrankQuestion } from "@/lib/links";
import type { QuoteItem } from "@/lib/quotes/items";
import { range, won, type Quote } from "@/lib/quotes/quotes";
import { GenrankLink } from "./genrank-link";

const pct = (n: number) => `${Math.abs(Math.round(n))}%`;

/** 견준 값이 어떤 자료인지 보여 준다: 얼마나 흩어졌는지, 지역마다 다른지, AI끼리 맞는지, 조건을 적었는지. */
export function InsightsPanel({ insight: d, item, quotes, unit, region, place, week, names, bin, pick }: {
  insight: MarketInsight; item: QuoteItem; quotes: Quote[]; unit: number; region: string; place: string; week: string;
  /** 지역 slug에서 짧은 이름으로 */
  names: Record<string, string>;
  bin: Bin | null; pick: (b: Bin | null) => void;
}) {
  const here = d.regions.find((r) => r.region === region);
  const others = d.regions.filter((r) => r.region !== region).slice(0, 3);
  const localCount = quotes.filter((q) => q.region === region).length;
  const total = sentencesOf(quotes).length;
  const never = d.conditions.filter((c) => c.said.length === 0);
  const said = d.conditions.filter((c) => c.said.length > 0);
  return (
    <section aria-labelledby="insights" className="mt-6 border-t-2 border-ink pt-3">
      <h3 id="insights" className="font-serif text-xl font-extrabold">3. 데이터 인사이트</h3>
      <p className="mt-1 leading-6">이 가격 기준을 얼마나 믿어도 될지 봅니다. 실제 거래 가격이 아니라 AI 답변에서 뽑은 값이고, 전국과 모든 지역에서 나온 {item.label} 값 {d.sampleCount}개를 다 씁니다.</p>
      {d.sampleCount < THIN && <p className="mt-2 border-l-4 border-fix bg-wash px-3 py-2 leading-6"><strong>값이 {d.sampleCount}개뿐입니다.</strong> 아래 숫자는 참고만 하세요.</p>}

      <h4 className="mt-4 font-bold">AI가 말한 값은 {d.spread === "높음" ? "많이 흩어져 있습니다" : d.spread === "보통" ? "어느 정도 흩어져 있습니다" : "서로 가깝습니다"}</h4>
      <p className="leading-6">가운데 절반이 {item.per} {range(d.q25, d.q75)}이고, 그 폭은 가운데 값 {won(d.median)}의 {pct(d.spreadRate)}입니다.</p>
      <Histogram bins={d.bins} unit={unit} per={item.per} bin={bin} pick={pick} />

      <h4 className="mt-4 font-bold">지역에 따른 차이</h4>
      {region && (here
        ? <p className="leading-6">{place} 답변의 가운데 값은 {won(here.median)}으로, 전체보다 <strong>{here.rate === 0 ? "높지도 낮지도 않습니다" : `${pct(here.rate)} ${here.rate > 0 ? "높습니다" : "낮습니다"}`}</strong> (값 {here.count}개).<br /><GenrankLink href={genrankQuestion(item.category, region)}>{place} 질문의 GenRank 원문</GenrankLink></p>
        : <p className="leading-6">{place} 답변에 나온 값은 {localCount}개라 전체와 견주지 않았습니다. 3개부터 계산합니다.</p>)}
      {others.length > 0
        ? <ul className="mt-1">{others.map((r) => (
            <li key={r.region} className="flex flex-wrap items-center justify-between gap-x-3 border-t border-line"><span className="leading-6"><strong>{names[r.region]}</strong> {won(r.median)}, 전체보다 {pct(r.rate)} {r.rate >= 0 ? "높음" : "낮음"} <span className="text-sm text-sub">(값 {r.count}개)</span></span><GenrankLink href={genrankQuestion(item.category, r.region)}>{names[r.region]} 원문</GenrankLink></li>
          ))}</ul>
        : !here && <p className="leading-6 text-sub">값이 3개 이상 나온 지역이 없어 지역 차이는 계산하지 않았습니다.</p>}

      <h4 className="mt-4 font-bold">AI끼리 말이 맞는지</h4>
      <p className="leading-6">{d.agreement.compared === 0
        ? "같은 질문에 AI 두 곳 이상이 값을 말한 적이 없어 견줄 수 없습니다."
        : <>AI 두 곳 이상이 값을 말한 질문 {d.agreement.compared}개 중 <strong>{d.agreement.agreed}개</strong>에서{d.agreement.agreed < d.agreement.compared && "만"} 값이 20% 안으로 맞았습니다.{d.agreement.agreed < d.agreement.compared && " 작업 조건이 서로 달라서일 수도 있습니다."}</>}</p>

      <h4 className="mt-4 font-bold">값과 함께 조건을 적은 문장</h4>
      <p className="leading-6">값을 적은 문장 {total}개에서 세었습니다.{never.length > 0 && <> 한 번도 나오지 않은 조건은 <strong>{never.map((c) => c.label).join(", ")}</strong>입니다. AI에게 시세를 물어서는 알 수 없으니 업체에 직접 물어야 합니다.</>}</p>
      {said.length > 0 && <ul className="mt-1">{said.map((c) => (
        <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-3 border-t border-line"><span className="leading-6">{c.label} <strong>{c.said.length}개</strong></span><GenrankLink href={genrankAsked(c.said[0].question)}>{surfaceLabel({ id: c.said[0].model, name: c.said[0].model })} 원문</GenrankLink></li>
      ))}</ul>}
      <p className="mt-2 text-sm leading-6 text-sub"><strong className="text-ink">{weekLabel(week)} · {SOURCE}</strong><br />폭이 20%보다 좁으면 낮음, 50%부터 높음으로 봅니다. 계산은 반려방지가 했으며 GenRank의 발표가 아닙니다.</p>
      <GenrankLink href={genrankCategory(item.category)}>이 업종의 GenRank 페이지</GenrankLink>
    </section>
  );
}

/** 값의 분포. 막대를 누르면 아래 출처 목록에 그 칸의 답변만 남는다. */
function Histogram({ bins, unit, per, bin, pick }: { bins: Bin[]; unit: number; per: string; bin: Bin | null; pick: (b: Bin | null) => void }) {
  const top = Math.max(...bins.map((b) => b.count));
  const mine = bins.findIndex((b) => unit >= b.low && unit < b.high);
  const open = bin && bins.find((b) => b.low === bin.low);
  return (
    <figure className="mt-2">
      <div className="flex gap-0.5 border-b-2 border-ink">{bins.map((b, i) => (
        <button key={b.low} type="button" disabled={b.count === 0} aria-pressed={open === b} title={`${per} ${won(b.low)}부터 ${won(b.high)} 전까지, ${b.count}개`}
          aria-label={`${per} ${won(b.low)}부터 ${won(b.high)} 전까지 값 ${b.count}개${i === mine ? ", 받은 견적이 여기 있습니다" : ""}. 누르면 이 값의 출처만 봅니다`}
          onClick={() => pick(open === b ? null : b)} className="group flex h-32 min-w-0 flex-1 flex-col justify-end text-center">
          <span className="text-sm font-bold tabular-nums">{b.count}</span>
          <span className={`block w-full rounded-t ${open === b ? "bg-pass" : "bg-[#7fa3e0] group-enabled:group-hover:bg-pass"}`} style={{ height: `${(b.count / top) * 76}%`, minHeight: b.count ? 4 : 0 }} />
        </button>
      ))}</div>
      <div aria-hidden className="flex gap-0.5 text-center text-sm font-bold leading-5 text-seal">{bins.map((b, i) => <span key={b.low} className="min-w-0 flex-1 whitespace-nowrap">{i === mine ? "▲" : ""}</span>)}</div>
      <div aria-hidden className="flex justify-between text-sm text-sub"><span>{won(bins[0].low)}</span><span>{won(bins.at(-1)!.high)}</span></div>
      <figcaption className="text-sm leading-6 text-sub">{mine >= 0 ? <><span className="font-bold text-seal">▲ 받은 견적</span> {per} {won(unit)}. </> : `받은 견적 ${per} ${won(unit)}은 이 그림 밖에 있습니다. `}{open ? `${won(open.low)}부터 ${won(open.high)} 전까지의 출처만 아래에 남겼습니다.` : "막대를 누르면 그 값의 출처만 봅니다."}</figcaption>
    </figure>
  );
}
