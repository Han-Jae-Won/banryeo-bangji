import type { Catalog } from "@/lib/genrank/types";
import { analyze } from "@/lib/forensics/analyze";
import { shortRegion } from "@/lib/labels";
import { itemOf } from "@/lib/quotes/items";
import { markLetter, type Letter } from "@/lib/quotes/letter";
import type { ItemQuotes } from "@/lib/quotes/load";
import { judgePrice, marketOf, won } from "@/lib/quotes/quotes";
import { rulesFor } from "@/lib/quotes/rules";
import { RedPen } from "./red-pen";
import { ReviewReport } from "./review-report";

/** 첫 화면 입력창 아래: 예시 문자를 실제로 검토한 보고서. 누르지 않아도 무엇이 나오는지 보인다. 이번 주 값으로 판정한다. */
export function ExampleVerdict({ catalog, data, text, letter }: { catalog: Catalog; data: ItemQuotes; text: string; letter: Letter }) {
  const item = itemOf(data.item)!;
  const { total, region } = letter;
  const qty = letter.qty ?? item.qty?.initial ?? 1;
  const market = marketOf(data.quotes, item.slug, region);
  if (!market || !total) return null;
  const v = judgePrice(item, market, total, qty);
  const marks = markLetter(text, letter, item, market, v, data.extras);
  const names = Object.fromEntries(Object.entries(catalog.regions).map(([slug, name]) => [slug, shortRegion(name)]));
  return (
    <section aria-labelledby="example" className="mt-7 bg-paper px-4 pb-5 pt-4 sm:px-5">
      <h2 id="example" className="font-serif text-xl font-extrabold leading-7">예시: {won(total)} 견적에 찍힌 도장</h2>
      <p className="mb-2 leading-6 text-sub">{region ? names[region] : ""} {item.label} {qty}{item.qty?.unit} 문자를 이번 주 값으로 검토했습니다.</p>
      <RedPen text={text} marks={marks} call={v.call} animate={false} />
      <div className="mt-5">
        <ReviewReport item={item} market={market} verdict={v} total={total} qty={qty} region={region ?? ""} place={region ? names[region] : ""} week={data.week} quotes={data.quotes}
          findings={analyze({ text, item: item.slug, marks, rules: rulesFor(text, item.slug, total), quotes: data.quotes })} read names={names} stamp={false} />
      </div>
    </section>
  );
}
