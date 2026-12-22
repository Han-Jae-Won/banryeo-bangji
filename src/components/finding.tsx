import Link from "next/link";
import { summarize, type Gap } from "@/lib/gaps";
import { catalog, type HomeData } from "@/lib/genrank/load";
import { categoryPath, resultPath, shortRegion, SOURCE, vendorKey, weekLabel } from "@/lib/labels";
import { genrankCategory } from "@/lib/links";
import { GenrankLink } from "./genrank-link";

const OPEN_ROWS = 4;
const absentIn = (g: Gap) => g.regions.filter((r) => r.asked > 0 && r.said === 0).length;

/** 첫 화면의 발견: AI가 전국 1위로 꼽는 업체가 지역을 넣어 물으면 나오는지 */
export function Finding({ week, gaps }: Pick<HomeData, "week" | "gaps">) {
  const { total, absent, unknown } = summarize(gaps);
  const rows = [...gaps].sort((a, b) => absentIn(b) - absentIn(a));
  const asked = gaps.flatMap((g) => g.regions).reduce((n, r) => n + r.asked, 0);
  return (
    <section aria-labelledby="finding" className="scroll-mt-4 bg-paper">
      <div className="border-b border-line px-4 pb-5 pt-4 sm:px-6">
        <h2 id="finding" className="font-serif text-xl font-extrabold leading-7">AI가 꼽은 전국 1위 업체, 우리 지역을 넣어 물으면?</h2>
        <p className="mt-3 flex items-end gap-3">
          <span className="text-[4.25rem] font-extrabold leading-[0.85] tracking-tighter text-seal tabular-nums sm:text-8xl">{absent}</span>
          <span className="pb-0.5 text-lg font-bold leading-6">곳에서 언급 0번<span className="block font-medium text-sub">지역 {total}곳 가운데</span></span>
        </p>
        <p className="mt-4 leading-7">
          {unknown}곳에서는 그 지역에서 AI가 가장 많이 말한 업체가 전국 상위 15위 안에 없습니다. 전국 순위만 보고 올린 기안이 지역에서 막히는 이유입니다.
        </p>
      </div>
      <ul>{rows.slice(0, OPEN_ROWS).map((g) => <Row key={g.category} gap={g} />)}</ul>
      <details className="group border-b border-line">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-center font-semibold hover:bg-wash [&::-webkit-details-marker]:hidden">
          <span className="group-open:hidden">나머지 {rows.length - OPEN_ROWS}개 업종 보기</span><span className="hidden group-open:inline">접기</span>
        </summary>
        <ul className="border-t border-line">{rows.slice(OPEN_ROWS).map((g) => <Row key={g.category} gap={g} />)}</ul>
      </details>
      <p className="px-4 py-4 text-sm leading-6 text-sub sm:px-6">
        <strong className="font-semibold text-ink">{weekLabel(week)} · {SOURCE}</strong><br />
        “부산 방역업체 추천해 줘” 같은 지역 질문에 AI 6곳이 최근 4주 동안 준 답변 {asked.toLocaleString("ko-KR")}번을 반려방지가 전국 순위와 견준 결과입니다.
      </p>
    </section>
  );
}

function Row({ gap: g }: { gap: Gap }) {
  const label = catalog.categories.find((c) => c.key === g.category)!.label;
  const absent = absentIn(g);
  // 누르면 1위가 나오지 않는 지역의 결과로, 모두 나오면 가장 적게 나온 지역의 결과로 간다.
  const worst = [...g.regions].sort((a, b) => a.said - b.said)[0];
  return (
    <li className="border-b border-line px-4 pt-3 last:border-b-0 sm:px-6">
      <Link href={resultPath({ category: g.category, region: worst.region, vendor: vendorKey(g.leader) }, { play: true })} className="block rounded-lg hover:bg-wash">
        <span className="flex items-baseline justify-between gap-3">
          <span className="min-w-0"><span className="text-sm text-sub">{label} 전국 1위</span><span className="block font-bold leading-6">{g.leader.name}</span></span>
          <span className={`shrink-0 text-sm font-bold tabular-nums ${absent ? "text-seal" : "text-sub"}`}>{absent ? `${absent}곳에서 0번` : "모든 지역에서 언급"}</span>
        </span>
        <span className="mt-2 grid grid-cols-7 gap-1">
          {g.regions.map((r) => (
            <span key={r.region} className={`flex flex-col items-center rounded py-1 text-xs leading-4 ${r.said === 0 ? "bg-seal text-white" : "bg-wash text-ink"}`}>
              <span aria-hidden>{shortRegion(catalog.regions[r.region])}</span>
              <span className="font-bold tabular-nums"><span className="sr-only">{catalog.regions[r.region]} {r.asked}번 중 </span>{r.said}<span className="sr-only">번 언급</span></span>
            </span>
          ))}
        </span>
      </Link>
      <span className="flex gap-x-5"><Link href={categoryPath(g.category)} className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">{label} 지역별로 보기</Link><GenrankLink href={genrankCategory(g.category)}>전국 순위</GenrankLink></span>
    </li>
  );
}
