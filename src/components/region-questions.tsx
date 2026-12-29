import Link from "next/link";
import type { Catalog } from "@/lib/genrank/types";
import { categoryPath, questionPath, shortRegion } from "@/lib/labels";

/** 지역 질문마다 따로 있는 페이지의 목록. 질문 하나가 주소 하나다. */
export function RegionQuestions({ catalog }: { catalog: Catalog }) {
  return (
    <section id="regions" aria-labelledby="regions-title" className="scroll-mt-4 bg-paper p-4 sm:p-6">
      <h2 id="regions-title" className="font-serif text-xl font-extrabold leading-tight">우리 지역 질문으로 바로 가기</h2>
      <p className="mt-2 leading-7">“대구 방역업체 추천해 줘” 같은 지역 질문마다 페이지가 따로 있습니다. AI가 그 질문에 말한 업체와 전화번호를 봅니다.</p>
      <ul className="mt-2">
        {catalog.categories.map((c) => (
          <li key={c.key} className="border-t border-line py-2">
            <Link href={categoryPath(c.key)} className="inline-flex min-h-11 items-center font-bold underline decoration-line underline-offset-4">{c.label}</Link>
            <span className="-ml-1 flex flex-wrap">
              {c.regions.map((r) => <Link key={r} href={questionPath(c.key, r)} className="flex min-h-11 min-w-11 items-center justify-center px-1 font-semibold text-pass underline underline-offset-4"><span className="sr-only">{c.label} </span>{shortRegion(catalog.regions[r])}</Link>)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
