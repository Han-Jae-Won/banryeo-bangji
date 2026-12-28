import Link from "next/link";
import type { Board } from "@/lib/board";
import { catalog } from "@/lib/genrank/load";
import { shortRegion, SOURCE, surfaceLabel, weekLabel } from "@/lib/labels";
import { genrankAsked } from "@/lib/links";
import { itemOf } from "@/lib/quotes/items";
import { range } from "@/lib/quotes/quotes";
import { CopyAsk } from "./copy-ask";
import { GenrankLink } from "./genrank-link";

const cityOf = (slug: string) => shortRegion(catalog.regions[slug] ?? slug);

/** 첫 화면의 발견: AI에게 도시만 바꿔 물었는데 "그 지역 시세"가 똑같이 돌아온 값. 도시마다 답변 원문을 붙인다. */
export function SameFinding({ week, same, more = false }: Pick<Board, "week" | "same"> & { more?: boolean }) {
  const [first, ...rest] = same.groups;
  if (!first) return null;
  const cities = first.said.map((q) => cityOf(q.region!));
  return (
    <section aria-labelledby="same" className="scroll-mt-4 bg-paper px-4 pb-4 pt-4 sm:px-6">
      <h2 id="same" className="font-serif text-xl font-extrabold leading-7">AI가 말한 {cities.join(", ")} 시세, 도시만 다르고 값은 똑같았습니다</h2>
      <p className="mt-3 text-sm text-sub">{itemOf(first.item)?.label}, {surfaceLabel({ id: first.model, name: first.model })}의 답변</p>
      <ul>{first.said.map((q) => (
        <li key={q.region} className="border-b border-line py-2">
          <p className="flex items-baseline justify-between gap-3"><span className="font-bold">{cityOf(q.region!)}</span><strong className="text-lg tabular-nums text-seal">{range(q.low, q.high)}</strong></p>
          <p className="line-clamp-2 text-sm leading-6 text-sub">“{q.text}”</p>
          <GenrankLink href={genrankAsked(q.question)}>{cityOf(q.region!)} 질문의 GenRank 원문</GenrankLink>
        </li>
      ))}</ul>
      <p className="mt-3 leading-7">도시 이름을 넣어 물어도 같은 범위가 돌아왔으니, 그 지역만의 시세로 보기 어렵습니다. “AI가 우리 지역 시세라고 했다”만으로는 결재 근거가 약합니다.</p>
      {rest.length > 0 && <ul className="mt-1">{rest.slice(0, 3).map((g) => (
        <li key={`${g.item}${g.low}${g.model}`} className="border-t border-line py-2 leading-6">
          <span className="font-semibold">{itemOf(g.item)?.label}</span> {itemOf(g.item)?.per} {range(g.low, g.high)}
          <span className="flex flex-wrap gap-x-4">{g.said.map((q) => <GenrankLink key={q.region} href={genrankAsked(q.question)}>{cityOf(q.region!)} 원문</GenrankLink>)}</span>
        </li>
      ))}</ul>}
      <CopyAsk text={`${itemOf(first.item)?.label} 견적이 우리 지역 작업 기준인지, 지역 때문에 더해진 금액이 있는지 알려 주세요.`} />
      <p className="mt-3 text-sm leading-6 text-sub"><strong className="text-ink">{weekLabel(week)} · {SOURCE}</strong><br />지역 질문의 답변에 “얼마~얼마”로 적힌 값 {same.ranges}개를 견줬습니다. 같은 AI가 같은 견적에 같은 범위를 말한 경우만 셌습니다.</p>
      {more && <Link href="/facts" className="mt-3 flex min-h-12 items-center justify-center rounded-lg bg-wash font-bold hover:bg-desk">답변 원문에서 찾은 다른 사실 보기</Link>}
    </section>
  );
}
