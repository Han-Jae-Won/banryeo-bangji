import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DataNotice } from "@/components/data-notice";
import { Loading } from "@/components/paper";
import { ReplyDesk } from "@/components/reply/reply-desk";
import { getVerdict } from "@/lib/cases";
import { categoryFromLeaf } from "@/lib/genrank/load";
import { resultPath } from "@/lib/labels";

type Props = PageProps<"/c/[category]/[region]/[vendor]/reply">;

// 내 답을 쓰는 화면이라 검색에 싣지 않는다.
export const metadata: Metadata = { title: "부장님께 드릴 답 쓰기", robots: { index: false } };
// 휴대폰 자판이 올라와도 아래의 다음 버튼이 가리지 않게 한다.
export const viewport: Viewport = { interactiveWidget: "resizes-content" };

export default function ReplyPage(props: Props) {
  return <Suspense fallback={<Loading text="부장님의 질문을 가져오고 있습니다" />}><Body {...props} /></Suspense>;
}

async function Body({ params }: Props) {
  const p = await params;
  let vendor = "";
  try { vendor = decodeURIComponent(p.vendor); } catch { /* 깨진 주소는 없는 업체로 처리한다 */ }
  const ref = { category: categoryFromLeaf(p.category)?.key ?? "", region: p.region, vendor };
  const result = await getVerdict(ref);
  // 이번 주 답변에 없는 업체나 잘못된 주소는 점검 화면이 이유를 설명한다.
  if (result.kind !== "ok") return ref.category ? redirect(resultPath(ref)) : redirect("/check");
  return <><DataNotice status={result.status} /><ReplyDesk key={`${ref.category}${ref.region}${vendor}`} verdict={result.verdict} /></>;
}
