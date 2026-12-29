"use client";

import type { Bin } from "@/lib/insights/types";
import { surfaceLabel, weekName } from "@/lib/labels";
import type { QuoteItem } from "@/lib/quotes/items";
import { mid, pickEvidence, range, type Quote } from "@/lib/quotes/quotes";
import { measuredDay, sourcesOf, type QuoteSource } from "@/lib/quotes/sources";
import { GenrankLink } from "./genrank-link";

const FIRST = 3;

/** 판정에 쓴 값이 나온 AI 답변 목록. 답변마다 질문, 문장, 측정 시점, GenRank 원문을 함께 적는다. */
export function SourceList({ item, quotes, region, place, week, scope, bin, clear, title = "4. 출처와 근거" }: {
  item: QuoteItem; quotes: Quote[]; region: string; place: string; week: string; scope: "region" | "all"; bin?: Bin | null; clear?: () => void; title?: string;
}) {
  const shown = bin ? quotes.filter((q) => mid(q) >= bin.low && mid(q) < bin.high) : quotes;
  const sources = sourcesOf(pickEvidence(shown, region || null), week);
  const froms = shown.filter((q) => q.from).length;
  const asOne = (s: QuoteSource) => <Source key={s.id} source={s} item={item} week={week} />;
  return (
    <section aria-labelledby="sources" className="mt-6 scroll-mt-4 border-t-2 border-ink pt-3">
      <h3 id="sources" className="font-serif text-xl font-extrabold">{title}</h3>
      <p className="mt-1 leading-6">{bin ? <>고른 칸의 값 {shown.length}개가 나온 답변 {sources.length}건입니다. <button type="button" onClick={clear} className="min-h-11 font-semibold text-pass underline underline-offset-4">모두 보기</button></>
        : <>값 {shown.length}개는 AI 답변 {sources.length}건에서 나왔습니다. {scope === "region" ? `${place} 이름을 넣어 물은 답변만 썼습니다.` : place ? `${place} 답변에는 값이 적어, 전국과 다른 지역의 답변도 함께 썼습니다.` : "전국과 지역 답변을 함께 썼습니다."}</>}
        {froms > 0 && ` ${froms}개는 “얼마부터”로 적힌 시작 가격입니다.`}</p>
      <ul className="mt-1">{sources.slice(0, FIRST).map(asOne)}</ul>
      {sources.length > FIRST && (
        <details className="group border-t border-line">
          <summary className="flex min-h-12 cursor-pointer items-center justify-between font-bold">나머지 답변 {sources.length - FIRST}건 보기<span aria-hidden className="text-sub group-open:rotate-180">▾</span></summary>
          <ul>{sources.slice(FIRST).map(asOne)}</ul>
        </details>
      )}
      <p className="border-t border-line pt-2 text-sm leading-6 text-sub">GenRank에는 답변마다의 주소가 없어 그 답변이 실린 질문 페이지로 잇습니다. 거기서 AI 이름을 찾아 “답변 전문 보기”를 누르면 원문이 나옵니다. GenRank 페이지는 매주 새 답변으로 바뀝니다.</p>
    </section>
  );
}

function Source({ source: s, item, week }: { source: QuoteSource; item: QuoteItem; week: string }) {
  const texts = [...new Set(s.quotes.map((q) => q.text))];
  return (
    <li className="border-t border-line py-2.5">
      <p className="flex flex-wrap items-baseline justify-between gap-x-3"><strong>{surfaceLabel({ id: s.model, name: s.model })}</strong><strong className="tabular-nums">{item.per} {[...new Set(s.quotes.map((q) => range(q.low, q.high)))].join(", ")}</strong></p>
      {s.asked && <p className="text-sm leading-6 text-sub">AI에게 물은 말: {s.asked}</p>}
      {texts.map((t) => <p key={t} className="mt-0.5 line-clamp-4 leading-6">“{t}”</p>)}
      <p className="mt-0.5 text-sm leading-6 text-sub">{s.measuredAt ? `${measuredDay(s.measuredAt)} 측정` : `${weekName(week)} 측정`}{s.cites.length > 0 && <>, AI가 인용한 곳: {s.cites.map((c, i) => <span key={c.url}>{i > 0 && ", "}<a href={c.url} target="_blank" rel="noopener nofollow" className="underline underline-offset-4">{c.domain}</a></span>)}</>}</p>
      {s.url ? <GenrankLink href={s.url}>이 답변이 실린 GenRank 원문</GenrankLink> : <p className="text-sm font-semibold text-fix">출처 미확인: 원문 주소를 찾을 수 없습니다.</p>}
    </li>
  );
}
