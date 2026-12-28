import Link from "next/link";
import { categoryLabel, type HomeData } from "@/lib/genrank/load";
import { brandPath, nextMeasure, SOURCE, weekLabel, weekName } from "@/lib/labels";
import { genrankBrand, genrankCategory } from "@/lib/links";
import { GenrankLink } from "./genrank-link";

/** 매주 다시 올 이유: 지난주와 달라진 순위와 다음 측정일 */
export function Weekly({ week, moves }: Pick<HomeData, "week" | "moves">) {
  return (
    <section aria-labelledby="weekly" className="scroll-mt-4 bg-paper px-4 pb-4 pt-4 sm:px-6">
      <h2 id="weekly" className="font-serif text-xl font-extrabold">지난주 근거로 올리면 틀립니다</h2>
      <p className="mt-1 leading-6 text-sub">{weekName(week)}에 전국 순위가 크게 바뀐 업체입니다.</p>
      <ul className="mt-2">
        {moves.slice(0, 4).map((m) => (
          <li key={m.category} className="flex items-center border-b border-line last:border-b-0">
            <Link href={brandPath(m.vendor)} className="flex min-h-13 min-w-0 flex-1 items-center justify-between gap-3 py-2 hover:bg-wash">
              <span className="min-w-0"><span className="block font-semibold leading-6">{m.vendor.name}</span><span className="block text-sm text-sub">{categoryLabel(m.category)}</span></span>
              <span className="shrink-0 tabular-nums"><span className="text-sub">{m.from}위에서 </span><strong className={`text-lg ${m.to > m.from ? "text-seal" : "text-pass"}`}>{m.to}위</strong></span>
            </Link>
            <GenrankLink href={genrankBrand(m.vendor.slug, genrankCategory(m.category))} className="shrink-0 pl-2">GenRank 원문</GenrankLink>
          </li>
        ))}
      </ul>
      <p className="mt-2 rounded-lg bg-wash px-3 py-2.5 leading-6"><strong>{nextMeasure(week)}</strong>에 새로 측정합니다. 순위도, 저장한 기안의 판정도, 부장 체험 5건도 바뀝니다.</p>
      <p className="mt-3 text-sm leading-6 text-sub"><strong className="text-ink">{weekLabel(week)} · {SOURCE}</strong></p>
    </section>
  );
}
