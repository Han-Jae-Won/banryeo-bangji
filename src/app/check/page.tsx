import type { Metadata } from "next";
import { DraftForm } from "@/components/draft-form";
import { SavedDrafts } from "@/components/saved-drafts";
import { catalog } from "@/lib/genrank/load";

export const metadata: Metadata = {
  title: "우리 회사 기안 점검",
  description: "청소, 이사, 방역 업체를 고르면 결재 때 막힐 네 가지 질문과 선정 사유서를 바로 받습니다.",
  alternates: { canonical: "/check" },
};

export default function CheckPage() {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-[2rem] font-extrabold leading-[1.2] tracking-tight sm:text-4xl">부장님이 반려하기 전에, 먼저 반려당해 보세요</h1>
      <p className="mb-6 mt-3 leading-7 text-sub sm:text-lg">결재에 올릴 업체를 고르면 막힐 질문 네 가지와 근거, 붙여 넣을 선정 사유서를 드립니다.</p>
      <SavedDrafts />
      <DraftForm catalog={catalog} />
    </div>
  );
}
