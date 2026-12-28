import Link from "next/link";
import type { Board } from "@/lib/board";
import { categoryLabel } from "@/lib/genrank/load";
import { brandPath, nextMeasure, quotePath, SOURCE, weekLabel, weekName } from "@/lib/labels";
import { genrankBrand, genrankCategory } from "@/lib/links";
import type { Move } from "@/lib/moves";
import { range, won } from "@/lib/quotes/quotes";
import { GenrankLink } from "./genrank-link";
import { Stamp } from "./seal";

/** 지난주와 달라진 값 가운데 변동 폭이 큰 순서. 같은 주에는 모두 null이라 빈 배열이다. */
export function biggestChanges(rows: Board["rows"]) {
  return rows.filter((r) => r.moved).sort((a, b) => Math.abs(b.moved!) - Math.abs(a.moved!));
}

/**
 * 첫 화면 견적 입력창 바로 아래: 새 측정 주마다 달라지는 값과 순위를 먼저 보여 준다.
 * 전체 목록은 /week의 이번 주 시세판(#board)과 순위가 바뀐 업체(#weekly)에 있다.
 */
export function WeekChange({ week, baseWeek, rows, moves }: Pick<Board, "week" | "baseWeek" | "rows"> & { moves: Move[] }) {
  const moved = biggestChanges(rows);
  const flipped = rows.filter((r) => r.flipped);
  return (
    <section aria-labelledby="week-change" className="bg-paper px-4 pb-2 pt-4 sm:px-6">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="week-change" className="font-serif text-xl font-extrabold leading-tight">이번 주 시세 변동</h2>
        <span className="shrink-0 text-sm text-sub">{weekName(week)}</span>
      </div>
      <p className="mt-1 leading-6">
        {moved.length > 0
          ? <>{weekName(baseWeek)}보다 값 <strong className="text-seal">{moved.length}가지</strong>가 달라졌습니다.</>
          : baseWeek === week
            ? <>지난주와 견줄 값은 아직 없습니다.</>
            : <>지난주와 달라진 값은 없습니다.</>}{" "}
        {moves.length > 0 && <>순위는 <strong>{moves.length}곳</strong>이 바뀌었습니다.</>}{" "}
        <strong>{nextMeasure(week)}</strong>에 새로 측정합니다.
      </p>
      {flipped.length > 0 && (
        <div className="mt-3 border-t-2 border-ink pt-3">
          <h3 className="font-serif text-lg font-extrabold leading-6">{weekName(baseWeek)}에는 승인, 이번 주에는 반려</h3>
          <p className="mt-0.5 leading-6">같은 금액인데 도장이 바뀐 견적 {flipped.length}가지입니다. 받아 둔 견적은 올리기 전에 다시 찍어 보세요.</p>
          <ul>{flipped.map((r) => (
            <li key={r.item.slug} className="border-b border-line py-2">
              <p className="flex items-center justify-between gap-3">
                <span className="min-w-0 leading-6"><span className="block text-sm font-semibold text-sub">{r.item.label}</span><strong>{r.item.per} {won(r.flipped!)}</strong></span>
                <span className="flex shrink-0 items-center gap-2"><Stamp kind="approve" className="size-12! border-[3px]! text-sm! opacity-50" /><span aria-hidden className="text-sub">→</span><span className="sr-only">에서</span><Stamp kind="reject" className="size-12! border-[3px]! text-sm!" /></span>
              </p>
              <p className="text-sm leading-6 text-sub">이번 주 보통 범위 {range(r.low, r.high)} (AI가 말한 값 {r.count}개)</p>
              <p className="flex flex-wrap gap-x-4 text-sm font-semibold"><Link href={quotePath(r.item.slug, "")} className="inline-flex min-h-11 items-center text-pass underline underline-offset-4">내 견적 다시 찍기</Link><GenrankLink href={genrankCategory(r.item.category)}>GenRank 원문</GenrankLink></p>
            </li>
          ))}</ul>
        </div>
      )}
      <ul className="mt-2">
        {moved.length > 0 ? moved.slice(0, 2).map((r) => (
          <li key={r.item.slug} className="flex items-center border-t border-line first:border-t-0">
            <Link href={quotePath(r.item.slug, "")} className="flex min-h-12 min-w-0 flex-1 items-center justify-between gap-3 py-1.5 hover:bg-wash">
              <span className="min-w-0 leading-6"><span className="block text-sm font-semibold text-sub">{r.item.label}</span><span className="text-sm text-sub">{r.item.per} </span><strong className="tabular-nums">{range(r.low, r.high)}</strong></span>
              <span className="shrink-0 text-right leading-5">
                <span className="block text-sm text-sub">가운데 값</span>
                <span className={`block text-sm font-bold ${r.moved! > 0 ? "text-seal" : "text-pass"}`}>{won(Math.abs(r.moved!))} {r.moved! > 0 ? "오름" : "내림"}</span>
              </span>
            </Link>
            <GenrankLink href={genrankCategory(r.item.category)} className="shrink-0 pl-2">GenRank 원문</GenrankLink>
          </li>
        )) : moves.slice(0, 2).map((m) => (
          <li key={m.category} className="flex items-center border-t border-line first:border-t-0">
            <Link href={brandPath(m.vendor)} className="flex min-h-12 min-w-0 flex-1 items-center justify-between gap-3 py-1.5 hover:bg-wash">
              <span className="min-w-0"><span className="block font-semibold leading-5">{m.vendor.name}</span><span className="block text-sm text-sub">{categoryLabel(m.category)}</span></span>
              <span className="shrink-0 tabular-nums text-sm text-sub">{m.from}위에서 <strong className={`text-base ${m.to > m.from ? "text-seal" : "text-pass"}`}>{m.to}위</strong></span>
            </Link>
            <GenrankLink href={genrankBrand(m.vendor.slug, genrankCategory(m.category))} className="shrink-0 pl-2">GenRank 원문</GenrankLink>
          </li>
        ))}
      </ul>
      <div className="mt-1 flex flex-wrap gap-x-4 border-t border-line text-sm font-semibold">
        <Link href="/week#board" className="inline-flex min-h-11 items-center text-pass underline underline-offset-4">이번 주 시세판 {rows.length}종 보기</Link>
        {moves.length > 0 && <Link href="/week#weekly" className="inline-flex min-h-11 items-center text-pass underline underline-offset-4">순위가 바뀐 업체 {moves.length}곳 보기</Link>}
      </div>
      <p className="pb-1 text-sm leading-6 text-sub"><strong className="text-ink">{weekLabel(week)} · {SOURCE}</strong></p>
    </section>
  );
}
