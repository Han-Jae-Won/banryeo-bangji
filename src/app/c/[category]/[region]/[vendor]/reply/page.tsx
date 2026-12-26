import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DataNotice } from "@/components/data-notice";
import { Loading } from "@/components/paper";
import { ReplyDesk } from "@/components/reply/reply-desk";
import { getVerdict } from "@/lib/cases";
import { categoryFromLeaf } from "@/lib/genrank/load";
import { replyPath, resultPath, SOURCE, type CaseRef } from "@/lib/labels";

type Props = PageProps<"/c/[category]/[region]/[vendor]/reply">;

async function parse(params: Props["params"]): Promise<CaseRef> {
  const p = await params;
  let vendor = "";
  try { vendor = decodeURIComponent(p.vendor); } catch { /* 깨진 주소는 없는 업체로 처리한다 */ }
  return { category: categoryFromLeaf(p.category)?.key ?? "", region: p.region, vendor };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const ref = await parse(params);
  const result = await getVerdict(ref);
  if (result.kind !== "ok") return { title: "기안을 찾지 못했습니다", robots: { index: false } };
  const { verdict: v } = result;
  const title = `${v.region.label} ${v.category.label} 업체 ${v.vendor.name}, 부장님께 드릴 답 쓰기`;
  const description = `“${v.checks.map((c) => c.question).join("” “")}”에 ${v.vendor.name}의 이번 주 근거로 답을 쓰고, 원하는 결정과 기한까지 한 번에 복사합니다. ${SOURCE}`;
  const path = replyPath(ref);
  const image = `/api/card?${new URLSearchParams({ c: ref.category, r: ref.region, v: v.vendor.id, w: v.week, size: "og" })}`;
  const images = [{ url: image, width: 1200, height: 630, alt: title }];
  return {
    title,
    description,
    alternates: { canonical: path },
    // 내 답을 쓰는 화면이라 검색에는 싣지 않고, 보낸 링크의 미리보기만 채운다.
    robots: { index: false },
    openGraph: { title, description, url: path, images, siteName: "반려방지", locale: "ko_KR", type: "website" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
// 휴대폰 자판이 올라와도 아래의 다음 버튼이 가리지 않게 한다.
export const viewport: Viewport = { interactiveWidget: "resizes-content" };

export default function ReplyPage(props: Props) {
  return <Suspense fallback={<Loading text="부장님의 질문을 가져오고 있습니다" />}><Body {...props} /></Suspense>;
}

async function Body({ params }: Props) {
  const ref = await parse(params);
  const result = await getVerdict(ref);
  // 이번 주 답변에 없는 업체나 잘못된 주소는 점검 화면이 이유를 설명한다.
  if (result.kind !== "ok") return ref.category ? redirect(resultPath(ref)) : redirect("/check");
  return <><DataNotice status={result.status} /><ReplyDesk key={`${ref.category}${ref.region}${ref.vendor}`} verdict={result.verdict} /></>;
}
