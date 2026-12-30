import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DataNotice } from "@/components/data-notice";
import { GenrankLink } from "@/components/genrank-link";
import { LocalList } from "@/components/local-list";
import { Paper } from "@/components/paper";
import { RegionPhones } from "@/components/phones";
import { StateNotice } from "@/components/state-notice";
import { QuoteLinks } from "@/components/quote-links";
import { WeekTag } from "@/components/week-tag";
import { catalog, categoryFromLeaf, isKnownCase, loadEdition } from "@/lib/genrank/load";
import { categoryPath, DISCLAIMER, leafOf, nextMeasure, questionPath, shortRegion, SOURCE } from "@/lib/labels";
import { genrankQuestion } from "@/lib/links";
import { sortLocal } from "@/lib/local";

type Props = PageProps<"/c/[category]/[region]">;

async function find(params: Props["params"]) {
  const { category, region } = await params;
  const c = categoryFromLeaf(category);
  if (!c || !isKnownCase(c.key, region)) return null;
  const { week, category: edition, regions, status } = await loadEdition(c.key);
  const r = regions.find((x) => x.region === region)!;
  return { c, region, week, status, question: r.question, place: shortRegion(catalog.regions[region]), ...sortLocal(edition, r) };
}

/** 완성된 HTML만 보낸다. 미리 만들지 않은 주소도 첫 방문에서 다 그린 뒤에 보낸다. */
export const ensureStatic = "navigation";
export const generateStaticParams = () => catalog.categories.flatMap((c) => c.regions.map((region) => ({ category: leafOf(c.key), region })));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await find(params);
  if (!d) return { title: "없는 지역입니다" };
  const title = `${d.place} ${d.c.label} 업체, 누구로 올려야 결재가 통과될까`;
  const description = `“${d.question}”라고 AI 6곳에 ${d.asked}번 물었습니다. 절반 이상이 말한 업체는 ${d.ready.slice(0, 3).map((v) => v.name).join(", ") || "없습니다"}. ${SOURCE}`;
  const path = questionPath(d.c.key, d.region);
  const image = `/api/og?c=${d.c.key}&r=${d.region}`;
  const images = [{ url: image, width: 1200, height: 630, alt: title }];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, images, siteName: "반려방지", locale: "ko_KR", type: "website" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function QuestionPage({ params }: Props) {
  const d = await find(params);
  if (!d) notFound();
  const list = { category: d.c.key, region: d.region, asked: d.asked };
  return (
    <div className="mx-auto max-w-2xl">
      <DataNotice status={d.status} />
      <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sub"><Link href={categoryPath(d.c.key)} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{d.c.label}</Link> {catalog.regions[d.region]}</p>
      <h1 className="font-serif text-[1.875rem] font-extrabold leading-tight sm:text-4xl">{d.place} {d.c.label} 업체, 누구로 올려야 결재가 통과될까</h1>
      <p className="mt-3 leading-7">AI 6곳에 <strong>“{d.question}”</strong> 하고 최근 4주 동안 {d.asked}번 물은 결과입니다. 업체를 누르면 부장님이 네 가지를 묻습니다.</p>
      <WeekTag week={d.week} className="mt-3" />

      <h2 className="mb-1 mt-6 font-serif text-xl font-extrabold text-pass">지역 근거가 충분한 {d.ready.length}곳</h2>
      <p className="mb-2 leading-6 text-sub">AI 6곳 중 절반 이상이 이 지역 업체로 말했습니다. 꾸준함과 출처까지 보려면 눌러 보세요.</p>
      <Paper>{d.ready.length ? <LocalList {...list} items={d.ready} tone="pass" /> : <StateNotice state="noVendors" />}</Paper>
      {d.absent.length > 0 && (
        <>
          <h2 className="mb-1 mt-7 font-serif text-xl font-extrabold text-seal">이름만 믿기 쉬운 {d.absent.length}곳</h2>
          <p className="mb-2 leading-6 text-sub">전국 상위 5위 안이지만 {d.place}에서는 한 번도 나오지 않았습니다.</p>
          <Paper><LocalList {...list} items={d.absent} tone="seal" /></Paper>
        </>
      )}
      {d.weak.length > 0 && (
        <details className="mt-7 bg-paper">
          <summary className="flex min-h-14 cursor-pointer items-center px-4 font-bold hover:bg-wash sm:px-6">지역 근거가 부족한 {d.weak.length}곳</summary>
          <LocalList {...list} items={d.weak} tone="fix" />
        </details>
      )}
      <RegionPhones category={d.c.key} region={d.region} />
      <QuoteLinks category={d.c.key} region={d.region} place={d.place} />
      <p className="mt-4 text-sm leading-6 text-sub">{DISCLAIMER} 다음 측정은 {nextMeasure(d.week)}입니다.</p>
      <GenrankLink href={genrankQuestion(d.c.key, d.region)}>이 질문의 AI 답변 원문</GenrankLink>
      <h2 className="mb-3 mt-6 font-serif text-xl font-extrabold">다른 지역의 {d.c.label}</h2>
      <ul className="flex flex-wrap gap-2">
        {d.c.regions.filter((r) => r !== d.region).map((r) => <li key={r}><Link href={questionPath(d.c.key, r)} className="inline-flex min-h-11 items-center rounded-lg bg-paper px-3 font-semibold hover:bg-wash">{shortRegion(catalog.regions[r])}</Link></li>)}
      </ul>
    </div>
  );
}
