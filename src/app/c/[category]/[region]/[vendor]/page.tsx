import type { Metadata } from "next";
import { CaseView, parseCase } from "@/components/check/case-view";
import { getVerdict, topCases } from "@/lib/cases";
import { OUTCOME_LABEL, resultPath, vendorKey } from "@/lib/labels";

type Props = PageProps<"/c/[category]/[region]/[vendor]">;

/** 완성된 HTML만 보낸다. 미리 만들지 않은 주소도 첫 방문에서 다 그린 뒤에 보낸다. */
export const ensureStatic = "navigation";
/** 지역마다 많이 나온 업체는 미리 만들고, 나머지는 처음 열 때 만든다. */
export const generateStaticParams = topCases;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const ref = await parseCase(params);
  const result = await getVerdict(ref);
  if (result.kind !== "ok") return { title: "기안을 찾지 못했습니다", robots: { index: false } };
  const { verdict: v } = result;
  const title = `${v.region.label} ${v.category.label} 업체 ${v.vendor.name}, 결재 올려도 될까? 사전 점검 ${OUTCOME_LABEL[v.outcome]}`;
  const description = `${v.checks.map((c) => `${c.question} ${c.value}`).join(" / ")}. 출처: GenRank.com`;
  const canonical = resultPath({ ...ref, vendor: vendorKey(v.vendor) });
  const image = `/api/card?${new URLSearchParams({ c: ref.category, r: ref.region, v: v.vendor.id, w: v.week, size: "og" })}`;
  const images = [{ url: image, width: 1200, height: 630, alt: title }];
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, images, siteName: "반려방지", locale: "ko_KR", type: "website" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function CasePage({ params }: Props) {
  return <CaseView caseRef={await parseCase(params)} query={{}} />;
}
