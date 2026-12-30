import Link from "next/link";
import type { Board } from "@/lib/board";
import type { Kept, Turned } from "@/lib/kept";
import { nextCheck, nextMeasure, quotePath, SOURCE, surfaceLabel, weekName } from "@/lib/labels";
import { genrankAsked } from "@/lib/links";
import { itemOf } from "@/lib/quotes/items";
import { range, won, type PriceCall } from "@/lib/quotes/quotes";
import { GenrankLink } from "./genrank-link";
import { CALL_STAMP } from "./quote-sheet";
import { Stamp } from "./seal";

const SHOWN = 3;
const weeksApart = ({ from, to }: Kept) => Math.round((Date.parse(to) - Date.parse(from)) / 604_800_000);

/** 첫 화면의 발견이자 다시 올 이유: AI가 근거로 말한 값이 다음 측정 때도 남아 있는지, 그래서 도장이 바뀌는지 */
export function KeptFinding({ kept: k }: Pick<Board, "kept">) {
  const gone = k.total - k.kept;
  const turned = k.turned.reduce<Turned[]>((some, t) => (some.length < SHOWN && !some.some((s) => s.item === t.item) ? [...some, t] : some), []);
  const gap = weeksApart(k) === 1 ? "일주일" : `${weeksApart(k)}주`;
  return (
    <section aria-labelledby="kept" className="mt-7 scroll-mt-4 bg-paper px-4 pb-4 pt-4 sm:px-6">
      <h2 id="kept" className="scroll-mt-4 font-serif text-xl font-extrabold leading-7">AI가 말한 값, {gap} 뒤에 다시 물어도 같을까?</h2>
      <p className="mt-2 text-sm font-bold leading-5"><span className="inline-block border border-ink bg-white px-1.5 py-0.5">측정 주: {k.from}과 {k.to}</span> <span className="ml-0.5 inline-block">{SOURCE}</span></p>
      <p className="mt-3 flex items-end gap-3">
        <span className="shrink-0 whitespace-nowrap text-[4.25rem] font-extrabold leading-[0.85] tracking-tighter text-seal tabular-nums sm:text-8xl">{gone}</span>
        <span className="pb-0.5 text-lg font-bold leading-6">개는 {gap} 뒤 답변에 없었습니다<span className="block font-medium text-sub">{weekName(k.from)}에 AI가 말한 값 {k.total}개 중</span></span>
      </p>
      <p className="mt-4 leading-7">같은 AI에게 같은 질문을 다시 했는데 똑같은 값이 나온 것은 {k.kept}개뿐입니다. 두 주 모두 값을 말한 답변 {k.both}건만 봐도, 값이 모두 같은 답변은 {k.same}건입니다. 지난번에 찾아 둔 AI 답변을 그대로 결재 근거로 쓰면 안 되는 이유입니다.</p>
      {turned.length > 0 && <ul className="mt-3">{turned.map((t) => (
        <li key={t.item} className="border-t border-line pt-2 leading-6">
          <p className="text-sm text-sub">{itemOf(t.item)!.label}, {surfaceLabel({ id: t.model, name: t.model })}</p>
          <p className="tabular-nums"><span className="text-sub">{itemOf(t.item)!.per} {range(...t.before)}</span> <span aria-hidden>→</span><span className="sr-only">에서</span> <strong>{range(...t.after)}</strong></p>
          <GenrankLink href={genrankAsked(t.question)}>같은 질문의 GenRank 원문</GenrankLink>
        </li>
      ))}</ul>}
      <div className="mt-2 border-t-2 border-ink pt-3">
        <h3 className="font-serif text-lg font-extrabold leading-6">{k.flips.length > 0 ? "그래서 같은 금액인데 도장이 바뀝니다" : "그래서 저장한 견적은 도장을 다시 찍습니다"}</h3>
        {k.flips.length > 0 && <ul className="mt-1">{k.flips.map((f) => (
          <li key={f.item}>
            <Link href={quotePath(f.item, "")} className="flex min-h-16 items-center justify-between gap-3 border-b border-line py-2 hover:bg-wash">
              <span className="min-w-0 leading-6"><span className="block text-sm text-sub">{itemOf(f.item)!.label}</span><strong>{itemOf(f.item)!.per} {won(f.unit)}</strong></span>
              <span className="flex shrink-0 items-center gap-2"><Mark week={k.from} call={f.from} /><span aria-hidden className="text-sub">→</span><Mark week={k.to} call={f.to} /></span>
            </Link>
          </li>
        ))}</ul>}
        <p className="mt-3 leading-7"><strong>견적을 저장해 두고 {nextCheck(k.to).label}에 다시 여세요.</strong> {nextMeasure(k.to)}에 시작하는 새 측정값으로 도장을 다시 찍고, 바뀐 견적만 이 화면 맨 위에 보여 드립니다.</p>
        <a href="#box-name" className="mt-2 flex min-h-12 items-center justify-center rounded-lg bg-ink px-3 font-bold text-white hover:bg-[#333d4b]">이 견적 저장하고 다시 확인하기</a>
      </div>
      <p className="mt-3 text-sm leading-6 text-sub">같은 AI, 같은 질문, 같은 견적 종류에서 금액까지 똑같을 때만 그대로라고 셌습니다. AI가 다른 업체나 조건을 들어 달라진 값도 달라진 것으로 셌습니다.</p>
    </section>
  );
}

function Mark({ week, call }: { week: string; call: PriceCall }) {
  const [, m, d] = week.split("-").map(Number);
  return <span className="flex flex-col items-center"><Stamp kind={CALL_STAMP[call]} className="size-11! border-[3px]! text-sm!" /><span className="text-xs leading-4 text-sub">{m}월 {d}일</span></span>;
}
