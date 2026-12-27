import type { Metadata } from "next";
import { Suspense } from "react";
import { CaseView, parseCase } from "@/components/check/case-view";
import { Loading } from "@/components/paper";
import { getVerdict } from "@/lib/cases";
import { OUTCOME_LABEL, parseSign, resultPath, vendorKey } from "@/lib/labels";

type Props = PageProps<"/shared/c/[category]/[region]/[vendor]">;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [ref, q] = await Promise.all([parseCase(params), searchParams]);
  const result = await getVerdict(ref);
  if (result.kind !== "ok") return { title: "기안을 찾지 못했습니다", robots: { index: false } };
  const { verdict: v } = result;
  const what = `${v.region.label} ${v.category.label} 업체 ${v.vendor.name}`;
  const sign = parseSign(one(q.sign));
  const title = sign ? `부장님이 ${sign === "approve" ? "승인" : "반려"}했습니다: ${v.vendor.name}`
    : one(q.ask) === "1" ? `결재 부탁드립니다: ${what}`
    : `${what}, 결재 올려도 될까? 사전 점검 ${OUTCOME_LABEL[v.outcome]}`;
  const description = one(q.ask) === "1" && !sign
    ? "근거 네 가지를 보고 승인이나 반려 도장을 찍어 주세요. 가입은 필요 없습니다. 출처: GenRank.com"
    : `${v.checks.map((c) => `${c.question} ${c.value}`).join(" / ")}. 출처: GenRank.com`;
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

export default function CasePage(props: Props) {
  return <Suspense fallback={<Loading text="부장님이 기안서를 읽고 있습니다" />}><Body {...props} /></Suspense>;
}

async function Body({ params, searchParams }: Props) {
  return <CaseView caseRef={await parseCase(params)} query={await searchParams} />;
}
