import Link from "next/link";
import type { Board } from "@/lib/board";
import { nextMeasure, quotePath, SOURCE, weekLabel, weekName } from "@/lib/labels";
import { genrankCategory } from "@/lib/links";
import { range, won } from "@/lib/quotes/quotes";
import { GenrankLink } from "./genrank-link";

/** 매주 다시 볼 이유: 견적 12종의 이번 주 값과 지난 값에서 달라진 폭 */
export function PriceBoard({ week, baseWeek, rows }: Board) {
  const moved = rows.filter((r) => r.moved);
  return (
    <section aria-labelledby="board" className="scroll-mt-4 bg-paper px-4 pb-4 pt-4 sm:px-6">
      <h2 id="board" className="font-serif text-xl font-extrabold">이번 주에는 이 값이면 통과</h2>
      <p className="mt-1 leading-6 text-sub">{moved.length > 0
        ? `${weekName(baseWeek)}보다 ${moved.length}가지 값이 달라졌습니다. 지난 견적은 다시 확인하세요.`
        : <><strong className="text-ink">{nextMeasure(week)}</strong>에 값이 새로 나옵니다. 그때부터 오르내린 폭도 함께 보여 드립니다.</>}</p>
      <ul className="mt-2">
        {rows.map((r) => (
          <li key={r.item.slug} className="flex items-center border-b border-line last:border-b-0">
            <Link href={quotePath(r.item.slug, "")} className="flex min-h-12 min-w-0 flex-1 items-center justify-between gap-3 py-1.5 hover:bg-wash">
              <span className="min-w-0 leading-6"><span className="block text-sm font-semibold text-sub">{r.item.label}</span><span className="text-sm text-sub">{r.item.per} </span><strong className="tabular-nums">{range(r.low, r.high)}</strong></span>
              <span className="shrink-0 text-right leading-5">{r.moved ? <><span className="block text-sm text-sub">가운데 값</span><span className={`block text-sm font-bold ${r.moved > 0 ? "text-seal" : "text-pass"}`}>{won(Math.abs(r.moved))} {r.moved > 0 ? "오름" : "내림"}</span></> : null}</span>
            </Link>
            <GenrankLink href={genrankCategory(r.item.category)} className="shrink-0 pl-2">GenRank 원문</GenrankLink>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm leading-6 text-sub"><strong className="text-ink">{weekLabel(week)} · {SOURCE}</strong><br />AI 답변에 나온 값의 가운데 절반입니다. 검증된 시세가 아닙니다.</p>
    </section>
  );
}

/** 답변 원문을 읽어야만 나오는 사실: AI가 알려 준 번호와 값은 서로 얼마나 맞는가 */
export function RawFinding({ week, rows, phones }: Board) {
  const spread = [...rows].filter((r) => r.count >= 10).sort((a, b) => b.max / b.min - a.max / a.min).filter((r) => r.item.slug !== "catering").slice(0, 3);
  return (
    <section aria-labelledby="raw" className="scroll-mt-4 bg-paper px-4 pb-4 pt-4 sm:px-6">
      <h2 id="raw" className="font-serif text-xl font-extrabold leading-7">AI가 알려 준 업체 전화번호, 다른 AI도 똑같이 말할까?</h2>
      <p className="mt-3 flex items-end gap-3">
        <span className="text-[4.25rem] font-extrabold leading-[0.85] tracking-tighter text-seal tabular-nums sm:text-8xl">{phones.agreed}</span>
        <span className="pb-0.5 text-lg font-bold leading-6">곳만 번호가 맞았습니다<span className="block font-medium text-sub">번호가 나온 업체 {phones.vendors}곳 가운데</span></span>
      </p>
      <p className="mt-4 leading-7">나머지 {phones.vendors - phones.agreed}곳은 AI 한 곳만 말했거나, AI마다 번호가 달랐습니다. 값도 마찬가지입니다. 같은 일인데 AI 답변 속 금액은 이만큼 벌어집니다.</p>
      <ul className="mt-2">{spread.map((r) => (
        <li key={r.item.slug} className="flex items-center border-t border-line">
          <Link href={quotePath(r.item.slug, "")} className="flex min-h-13 min-w-0 flex-1 items-center justify-between gap-3 py-2 hover:bg-wash">
            <span className="min-w-0"><span className="block font-semibold leading-5">{r.item.label}</span><span className="text-sm text-sub">{r.item.per} {won(r.min)}에서 {won(r.max)}까지</span></span>
            <strong className="shrink-0 text-lg text-seal tabular-nums">{(r.max / r.min).toFixed(1).replace(/\.0$/, "")}배</strong>
          </Link>
          <GenrankLink href={genrankCategory(r.item.category)} className="shrink-0 pl-2">GenRank 원문</GenrankLink>
        </li>
      ))}</ul>
      <p className="mt-2 text-sm leading-6 text-sub">그래서 답변 하나를 믿지 않고, 답변 전체의 가운데 절반과 견줍니다. 업체 번호는 <Link href="/c/pest-control/daegu#phones" className="font-semibold text-pass underline underline-offset-4">지역 페이지</Link>에서 확인할 수 있습니다.<br /><strong className="text-ink">{weekLabel(week)} · {SOURCE}</strong></p>
    </section>
  );
}
