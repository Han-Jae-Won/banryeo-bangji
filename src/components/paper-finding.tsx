import type { Board } from "@/lib/board";
import { catalog } from "@/lib/genrank/load";
import { SOURCE, shortRegion, surfaceLabel, weekLabel } from "@/lib/labels";
import { genrankAsked } from "@/lib/links";
import { countPapers } from "@/lib/papers";
import { GenrankLink } from "./genrank-link";

const labelOf = (question: string) => catalog.categories.find((c) => question.startsWith(`${c.key}--`))!.label;
const COUNT = ["", "한", "두", "세", "네", "다섯", "여섯"];

/** 첫 화면의 발견: 업체를 추천한 AI 답변이 결재 서류에 적을 번호와 금액까지 주는지 */
export function PaperFinding({ week, papers }: Pick<Board, "week" | "papers">) {
  const rows = countPapers(papers);
  const both = rows.reduce((n, r) => n + r.both.length, 0);
  const neither = rows.reduce((n, r) => n + r.neither, 0);
  const silent = rows.filter((r) => r.phone === 0);
  const asked = new Set(papers.map((p) => p.question)).size;
  return (
    <section aria-labelledby="papers" className="mt-7 scroll-mt-4 bg-paper px-4 pb-3 pt-4 sm:px-6">
      <h2 id="papers" className="font-serif text-xl font-extrabold leading-7">AI에게 우리 동네 업체를 물으면, 결재 서류를 채울 수 있을까?</h2>
      <p className="mt-3 flex items-end gap-3">
        <span className="shrink-0 whitespace-nowrap text-[4.25rem] font-extrabold leading-[0.85] tracking-tighter text-seal tabular-nums sm:text-8xl">{both}</span>
        <span className="pb-0.5 text-lg font-bold leading-6">건만 둘 다 적었습니다<span className="block font-medium text-sub">번호와 금액, 답변 {papers.length}건 중</span></span>
      </p>
      <p className="mt-4 leading-7">
        {silent.length > 0 && <><strong>AI {rows.length}곳 중 {COUNT[silent.length] ?? silent.length} 곳은 업체 전화번호를 한 번도 적지 않았습니다.</strong>{" "}</>}
        {neither}건에는 번호도 금액도 없었습니다. 추천만 믿고 올리면 서류의 두 칸이 비는 셈입니다.
      </p>
      <table className="mt-3 w-full text-left tabular-nums">
        <caption className="sr-only">AI마다 지역 답변에 업체 전화번호와 금액을 적은 횟수</caption>
        <thead><tr className="border-b-2 border-ink text-sm"><th scope="col" className="py-1.5">답변한 AI</th><th scope="col" className="px-1 text-right">전화번호</th><th scope="col" className="px-1 text-right">금액</th><th scope="col" className="pl-1 text-right">둘 다</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.model} className="border-b border-line">
            <th scope="row" className="py-2.5 font-semibold leading-5">{surfaceLabel({ id: r.model, name: r.model })}</th>
            {[r.phone, r.price, r.both.length].map((n, i) => <td key={i} className={`px-1 text-right last:pr-0 ${n === 0 ? "font-bold text-seal" : i === 2 ? "font-bold" : ""}`}>{n}건</td>)}
          </tr>
        ))}</tbody>
      </table>
      <details className="group border-b border-line">
        <summary className="flex min-h-12 cursor-pointer items-center justify-between font-bold">둘 다 적은 답변 {both}건 직접 확인하기<span aria-hidden className="text-sub group-open:rotate-180">▾</span></summary>
        <ul className="pb-2">{rows.filter((r) => r.both.length > 0).map((r) => (
          <li key={r.model} className="border-t border-line py-2">
            <p className="text-sm font-bold">{surfaceLabel({ id: r.model, name: r.model })}</p>
            <p className="flex flex-wrap gap-x-4">{r.both.map((p) => <GenrankLink key={p.question} href={genrankAsked(p.question)}>{shortRegion(catalog.regions[p.region])} {labelOf(p.question)}</GenrankLink>)}</p>
          </li>
        ))}</ul>
      </details>
      <p className="py-3 text-sm leading-6 text-sub">
        <strong className="text-ink">{weekLabel(week)} · {SOURCE}</strong><br />
        “부산 방역업체 추천해 줘” 같은 지역 질문 {asked}개의 답변 글을 반려방지가 하나씩 읽고 셌습니다. AI마다 {rows[0]?.total ?? 0}건입니다. 업체 이름과 이어진 전화번호가 있는지, 금액이 하나라도 있는지 봤으며, 글 밖의 지도나 업체 카드는 세지 않았습니다.
      </p>
    </section>
  );
}
