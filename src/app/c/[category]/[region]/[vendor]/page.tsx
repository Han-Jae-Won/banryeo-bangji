import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PreCheck } from "@/components/check/pre-check";
import { Folder, Loading } from "@/components/paper";
import { VendorPhones } from "@/components/phones";
import { getVerdict } from "@/lib/cases";
import { categoryFromLeaf } from "@/lib/genrank/load";
import { OUTCOME_LABEL, parseSign, resultPath, vendorKey, type CaseRef } from "@/lib/labels";

type Props = PageProps<"/c/[category]/[region]/[vendor]">;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function parse(params: Props["params"]): Promise<CaseRef> {
  const p = await params;
  let vendor = "";
  try { vendor = decodeURIComponent(p.vendor); } catch { /* 깨진 주소는 없는 업체로 처리한다 */ }
  return { category: categoryFromLeaf(p.category)?.key ?? "", region: p.region, vendor };
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [ref, q] = await Promise.all([parse(params), searchParams]);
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
  const [ref, q] = await Promise.all([parse(params), searchParams]);
  const result = await getVerdict(ref);
  if (result.kind !== "ok") {
    return (
      <Folder className="mx-auto max-w-xl">
        <div className="p-6">
          <h1 className="font-serif text-2xl font-extrabold">{result.kind === "unknown_vendor" ? "이번 주 답변에는 이 업체가 없습니다" : "기안 내용을 확인할 수 없습니다"}</h1>
          <p className="mt-3 leading-7 text-sub">
            {result.kind === "unknown_vendor"
              ? "지난 측정 주에는 있었지만 이번 주에는 자주 언급되지 않은 업체일 수 있습니다. 다른 업체로 다시 올려 보세요."
              : "링크가 잘렸거나 지금은 다루지 않는 업종, 지역입니다. 처음부터 다시 골라 주세요."}
          </p>
          <Link href="/check" className="mt-5 inline-flex min-h-12 items-center rounded-lg bg-ink px-5 font-bold text-white">새 기안 쓰기</Link>
        </div>
      </Folder>
    );
  }
  const sign = parseSign(one(q.sign));
  return (
    <>
      <PreCheck key={`${ref.category}${ref.region}${ref.vendor}${one(q.ask)}${sign}`} verdict={result.verdict} status={result.status}
        sharedWeek={one(q.w)} play={one(q.play) === "1" && !sign} ask={one(q.ask) === "1" && !sign} sign={sign} />
      <Suspense><VendorPhones category={ref.category} region={ref.region} vendor={result.verdict.vendor} /></Suspense>
    </>
  );
}
