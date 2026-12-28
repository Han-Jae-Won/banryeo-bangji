import Link from "next/link";
import type { Catalog } from "@/lib/genrank/types";
import { quotePath, shortRegion, SOURCE, weekLabel } from "@/lib/labels";
import { genrankAsked } from "@/lib/links";
import { asksFor } from "@/lib/quotes/asks";
import { itemOf } from "@/lib/quotes/items";
import { markLetter, type Letter } from "@/lib/quotes/letter";
import type { ItemQuotes } from "@/lib/quotes/load";
import { judgePrice, marketOf, pickEvidence, range, won } from "@/lib/quotes/quotes";
import { rulesFor } from "@/lib/quotes/rules";
import { GenrankLink } from "./genrank-link";
import { NextSteps } from "./next-steps";
import { PriceRuler } from "./price-ruler";
import { RedPen } from "./red-pen";

/** 첫 화면 입력창 아래: 예시 문자를 실제로 판정한 결과. 누르지 않아도 무엇이 나오는지 보인다. 도장은 이번 주 값으로 찍는다. */
export function ExampleVerdict({ catalog, data, text, letter }: { catalog: Catalog; data: ItemQuotes; text: string; letter: Letter }) {
  const item = itemOf(data.item)!;
  const { total, region } = letter;
  const qty = letter.qty ?? item.qty?.initial ?? 1;
  const market = marketOf(data.quotes, item.slug, region);
  if (!market || !total) return null;
  const v = judgePrice(item, market, total, qty);
  const marks = markLetter(text, letter, item, market, v, data.extras);
  const place = region ? shortRegion(catalog.regions[region]) : "";
  const first = pickEvidence(market.quotes, region)[0];
  return (
    <section aria-labelledby="example" className="mt-7 bg-paper px-4 pb-5 pt-4 sm:px-5">
      <h2 id="example" className="font-serif text-xl font-extrabold leading-7">예시: {won(total)} 견적에 찍힌 도장</h2>
      <p className="mb-2 leading-6 text-sub">{place} {item.label} {qty}{item.qty?.unit} 문자를 이번 주 값으로 판정했습니다.</p>
      <RedPen text={text} marks={marks} call={v.call} animate={false} />
      <p className="mt-3 font-serif text-[1.625rem] font-extrabold leading-tight">“{v.line}”</p>
      <p className="mt-1.5 leading-7">
        받은 값은 {item.per} {won(v.unit)}, AI {market.ais}곳이 말한 보통 범위는 {item.per} {range(market.low, market.high)}입니다.{" "}
        {v.call === "pricey" ? <><strong className="text-seal">{won(v.over)} 비쌉니다.</strong> AI가 말한 값 {market.quotes.length}개 중 {v.above}개보다 높습니다.</> : v.note}
      </p>
      <PriceRuler market={market} unit={v.unit} per={item.per} />
      <p className="mt-2 text-sm leading-6 text-sub"><strong className="text-ink">{weekLabel(data.week)} · {SOURCE}</strong><br />AI 답변에 적힌 값이며 검증된 시세가 아닙니다.</p>
      <p className="flex flex-wrap gap-x-4">
        <GenrankLink href={genrankAsked(first.question)}>{place} {item.label} 답변의 GenRank 원문</GenrankLink>
        <Link href={quotePath(item.slug, region ?? "")} className="inline-flex min-h-11 items-center text-sm font-semibold text-pass underline underline-offset-4">근거 문장 {market.quotes.length}개 읽기</Link>
      </p>
      <NextSteps item={item} market={market} verdict={v} total={total} qty={qty} region={region ?? ""} place={place} week={data.week} asks={asksFor(text, marks, rulesFor(text, item.slug, total))} />
    </section>
  );
}
