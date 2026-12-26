import type { Metadata } from "next";
import { DraftForm } from "@/components/draft-form";
import { ReplyList } from "@/components/reply/reply-list";
import { SavedDrafts } from "@/components/saved-drafts";
import { catalog } from "@/lib/genrank/load";

const title = "우리 회사 기안 점검";
const description = "청소, 이사, 방역 업체를 고르면 결재 때 막힐 네 가지 질문과 선정 사유서를 바로 받습니다.";
const image = "/api/og?check=1";
const images = [{ url: image, width: 1200, height: 630, alt: title }];
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/check" },
  openGraph: { title, description, url: "/check", images, siteName: "반려방지", locale: "ko_KR", type: "website" },
  twitter: { card: "summary_large_image", title, description, images },
};

export default function CheckPage() {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-serif text-[1.875rem] font-extrabold leading-tight sm:text-4xl">부장님이 반려하기 전에, 먼저 반려당해 보세요</h1>
      <p className="mb-6 mt-3 leading-7 text-sub sm:text-lg">결재에 올릴 업체를 고르면 막힐 질문 네 가지와 근거, 붙여 넣을 선정 사유서를 드립니다.</p>
      <SavedDrafts />
      <ReplyList />
      <DraftForm catalog={catalog} />
    </div>
  );
}
