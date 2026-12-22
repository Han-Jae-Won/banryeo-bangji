import Link from "next/link";
import { quotePath } from "@/lib/labels";
import { ITEMS } from "@/lib/quotes/items";

/** 업체를 고른 다음 할 일: 받은 견적이 비싼지 확인하기 */
export function QuoteLinks({ category, region, place }: { category: string; region: string; place: string }) {
  return (
    <section className="mb-4 mt-8">
      <h2 className="mb-3 font-serif text-xl font-extrabold">견적을 받았다면 금액부터 확인하세요</h2>
      <ul className="grid gap-2">{ITEMS.filter((i) => i.category === category).map((i) => (
        <li key={i.slug}><Link href={quotePath(i.slug, region)} className="flex min-h-13 items-center rounded-lg bg-folder px-4 font-bold text-white hover:opacity-90">{place && `${place} `}{i.label} 견적 확인하기</Link></li>
      ))}</ul>
    </section>
  );
}
