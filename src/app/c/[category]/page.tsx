import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DataNotice } from "@/components/data-notice";
import { GenrankLink } from "@/components/genrank-link";
import { BrandChips } from "@/components/local-list";
import { Paper } from "@/components/paper";
import { QuoteLinks } from "@/components/quote-links";
import { findGap } from "@/lib/gaps";
import { catalog, categoryFromLeaf, loadEdition } from "@/lib/genrank/load";
import { categoryPath, leafOf, questionPath, SOURCE, weekLabel } from "@/lib/labels";
import { genrankCategory, genrankQuestion } from "@/lib/links";

type Props = PageProps<"/c/[category]">;

/** 완성된 HTML만 보낸다. 미리 만들지 않은 주소도 첫 방문에서 다 그린 뒤에 보낸다. */
export const ensureStatic = "navigation";
export const generateStaticParams = () => catalog.categories.map((c) => ({ category: leafOf(c.key) }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = categoryFromLeaf((await params).category);
  if (!c) return { title: "없는 업종입니다" };
  const title = `${c.label} 업체 선정, 지역마다 누구로 올려야 할까`;
  const description = `${c.regions.map((r) => catalog.regions[r]).join(", ")}에서 AI가 실제로 말하는 ${c.label} 업체와 결재 때 막힐 업체를 확인하세요. ${SOURCE}`;
  const path = categoryPath(c.key);
  const image = `/api/og?c=${c.key}`;
  const images = [{ url: image, width: 1200, height: 630, alt: title }];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, images, siteName: "반려방지", locale: "ko_KR", type: "website" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function CategoryPage({ params }: Props) {
  const c = categoryFromLeaf((await params).category);
  if (!c) notFound();
  const { week, category, regions, status } = await loadEdition(c.key);
  const gap = findGap(c.key, category.vendors, regions);
  const absent = gap.regions.filter((r) => r.said === 0).length;
  return (
    <div className="mx-auto max-w-2xl">
      <DataNotice status={status} />
      <h1 className="mt-3 font-serif text-[1.875rem] font-extrabold leading-tight sm:text-4xl">{c.label} 업체 선정, 지역마다 누구로 올려야 할까</h1>
      <p className="mt-3 leading-7">
        AI 전국 1위는 <strong>{gap.leader.name}</strong>입니다. {absent > 0
          ? <>그런데 지역 이름을 넣어 물으면 {gap.regions.length}곳 중 <strong className="text-seal">{absent}곳에서 한 번도 안 나옵니다.</strong></>
          : <>지역 이름을 넣어 물어도 {gap.regions.length}곳 모두에서 나옵니다.</>}
      </p>
      <Paper className="mt-5">
        <ul>
          {gap.regions.map((r) => (
            <li key={r.region} className="flex items-center pr-4 sm:pr-6 border-b border-line last:border-b-0">
              <Link href={questionPath(c.key, r.region)} className="flex min-h-16 min-w-0 flex-1 items-center justify-between gap-3 py-3 pl-4 pr-2 hover:bg-wash sm:pl-6">
                <span className="min-w-0"><span className="block text-sm text-sub">{catalog.regions[r.region]}에서 가장 많이 나온 곳</span><span className="block font-bold leading-6">{r.local?.name ?? "자료 없음"}</span></span>
                <span className="shrink-0 text-right text-sm leading-5"><span className="block text-sub">전국 1위는</span><strong className={r.said ? "" : "text-seal"}>{r.asked}번 중 {r.said}번</strong></span>
              </Link>
              <GenrankLink href={genrankQuestion(c.key, r.region)} className="shrink-0 pl-2">GenRank 원문</GenrankLink>
            </li>
          ))}
        </ul>
      </Paper>
      <p className="mt-3 text-sm leading-6 text-sub"><strong className="text-ink">{weekLabel(week)} · {SOURCE}</strong></p>
      <GenrankLink href={genrankCategory(c.key)}>{c.label} 전국 순위 원문</GenrankLink>
      <QuoteLinks category={c.key} region="" place="" />
      <h2 className="mb-3 mt-6 font-serif text-xl font-extrabold">전국 상위 업체별로 보기</h2>
      <BrandChips items={category.vendors.slice(0, 10)} />
      <h2 className="mb-3 mt-8 font-serif text-xl font-extrabold">다른 업종</h2>
      <ul className="flex flex-wrap gap-2">
        {catalog.categories.filter((x) => x.key !== c.key).map((x) => <li key={x.key}><Link href={categoryPath(x.key)} className="inline-flex min-h-11 items-center rounded-lg bg-paper px-3 font-semibold hover:bg-wash">{x.label}</Link></li>)}
      </ul>
    </div>
  );
}
