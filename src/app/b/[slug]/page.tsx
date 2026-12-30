import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DataNotice } from "@/components/data-notice";
import { GenrankLink } from "@/components/genrank-link";
import { Paper } from "@/components/paper";
import { WeekTag } from "@/components/week-tag";
import { REGION_PASS } from "@/lib/verdict/questions";
import { findBrand } from "@/lib/brands";
import { evidence, TONE } from "@/lib/evidence";
import { catalog, categoryLabel, loadEditions, snapshotEditions } from "@/lib/genrank/load";
import { brandPath, categoryPath, DISCLAIMER, resultPath, SOURCE, vendorKey } from "@/lib/labels";
import { genrankBrand, genrankQuestion } from "@/lib/links";

type Props = PageProps<"/b/[slug]">;

async function find(params: Props["params"]) {
  const data = await loadEditions();
  let key: string;
  try { key = decodeURIComponent((await params).slug); } catch { return null; }
  const brand = findBrand(data, key);
  return brand && { ...brand, week: data.week, status: data.status, passes: brand.rows.filter((r) => r.aiCount >= REGION_PASS) };
}

/** 완성된 HTML만 보낸다. 미리 만들지 않은 주소도 첫 방문에서 다 그린 뒤에 보낸다. */
export const ensureStatic = "navigation";
/** 전국 순위에 든 업체는 미리 만들고, 지역에만 나오는 업체는 처음 열 때 만든다. */
export const generateStaticParams = () => [...new Set(snapshotEditions().editions.flatMap((e) => e.category.vendors.map(vendorKey)))].map((slug) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = await find(params);
  if (!b) return { title: "이번 주 답변에 없는 업체입니다" };
  const title = `${b.name}, 우리 지역에서 결재 올려도 될까`;
  const description = `지역 질문 ${b.rows.length}개 중 ${b.passes.length}개에서 AI 절반 이상이 ${b.name} 이름을 말했습니다. 지역별 근거를 확인하세요. ${SOURCE}`;
  const path = brandPath(b);
  const image = `/api/og?${new URLSearchParams({ b: vendorKey(b) })}`;
  const images = [{ url: image, width: 1200, height: 630, alt: title }];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, images, siteName: "반려방지", locale: "ko_KR", type: "website" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function BrandPage({ params }: Props) {
  const b = await find(params);
  if (!b) notFound();
  const categories = [...new Set(b.rows.map((r) => r.category))];
  return (
    <div className="mx-auto max-w-2xl">
      <DataNotice status={b.status} />
      <h1 className="mt-3 font-serif text-[1.875rem] font-extrabold leading-tight sm:text-4xl">{b.name}, 우리 지역에서 결재 올려도 될까</h1>
      <p className="mt-3 leading-7">지역 이름을 넣은 질문 {b.rows.length}개 중 <strong className={b.passes.length ? "text-pass" : "text-seal"}>{b.passes.length}개</strong>에서 AI 6곳 중 절반 이상이 이 이름을 말했습니다.</p>
      <WeekTag week={b.week} className="mt-3" />
      {categories.map((key) => {
        const national = b.ranks.find((r) => r.category === key);
        return (
          <Paper key={key} className="mt-5">
            <div className="flex items-baseline justify-between gap-3 border-b border-line px-4 py-3 sm:px-6">
              <h2><Link href={categoryPath(key)} className="inline-flex min-h-11 items-center font-serif text-xl font-extrabold underline decoration-line underline-offset-4">{categoryLabel(key)}</Link></h2>
              <span className="text-right text-sm leading-5 text-sub">{national ? <>최근 4주 전국<br /><strong className="tabular-nums text-ink">{national.ranks.map((r) => (r ? `${r}위` : "밖")).join(", ")}</strong></> : "전국 상위 15위 밖"}</span>
            </div>
            <ul>
              {b.rows.filter((r) => r.category === key).sort((x, y) => y.aiCount - x.aiCount || y.said - x.said).map((r) => (
                <li key={r.region} className="flex items-center pr-4 sm:pr-6 border-b border-line last:border-b-0">
                  <Link href={resultPath({ category: key, region: r.region, vendor: vendorKey(b) }, { play: true })} className="flex min-h-14 min-w-0 flex-1 items-center justify-between gap-3 py-2 pl-4 pr-2 hover:bg-wash sm:pl-6">
                    <span><span className="block font-semibold leading-6">{catalog.regions[r.region]}</span><span className="block text-sm tabular-nums text-sub">{r.asked}번 중 {r.said}번, AI {r.aiCount}곳</span></span>
                    <span className={`shrink-0 font-serif text-lg font-extrabold ${TONE[evidence(r.aiCount)]}`}>{evidence(r.aiCount)}</span>
                  </Link>
                  <GenrankLink href={genrankQuestion(key, r.region)} className="shrink-0 pl-2">원문</GenrankLink>
                </li>
              ))}
            </ul>
          </Paper>
        );
      })}
      <p className="mt-3 text-sm leading-6 text-sub">{DISCLAIMER}</p>
      <GenrankLink href={genrankBrand(b.slug, genrankQuestion(b.rows[0].category, b.rows[0].region))}>{b.name} GenRank 원문</GenrankLink>
    </div>
  );
}
