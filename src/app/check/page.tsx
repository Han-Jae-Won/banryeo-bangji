import type { Metadata } from "next";
import { DataNotice } from "@/components/data-notice";
import { DraftForm } from "@/components/draft-form";
import { QuickCheck } from "@/components/quick-check";
import { ReplyList } from "@/components/reply/reply-list";
import { SavedDrafts } from "@/components/saved-drafts";
import { catalog, loadHome } from "@/lib/genrank/load";
import { SOURCE, weekLabel } from "@/lib/labels";
import { QUESTIONS } from "@/lib/verdict/questions";

/** 완성된 HTML만 보낸다. 자료가 바뀌면 서버가 뒤에서 다시 그린다. */
export const ensureStatic = "navigation";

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

export default async function CheckPage() {
  const home = await loadHome();
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-serif text-[1.875rem] font-extrabold leading-tight sm:text-4xl">부장님이 반려하기 전에, 먼저 반려당해 보세요</h1>
      <p className="mb-6 mt-3 leading-7 text-sub sm:text-lg">결재에 올릴 업체를 고르면 막힐 질문 네 가지와 근거, 붙여 넣을 선정 사유서를 드립니다.</p>
      <SavedDrafts />
      <ReplyList />
      <DraftForm catalog={catalog} />
      <h2 className="mb-2 mt-8 font-serif text-xl font-extrabold">부장님이 묻는 네 가지</h2>
      <ol className="bg-paper">{QUESTIONS.map((q, i) => (
        <li key={q.id} className="border-b border-line px-4 py-3 last:border-b-0"><p className="font-bold leading-6">{i + 1}. {q.question}</p><p className="mt-0.5 leading-6">{q.why}</p></li>
      ))}</ol>
      <h2 className="mb-1 mt-8 font-serif text-xl font-extrabold">아직 업체를 못 정했다면</h2>
      <p className="mb-3 leading-7">지역과 업종만 고르면 AI 전국 1위와 그 지역에서 가장 많이 나온 업체를 견줘 드립니다.</p>
      <DataNotice status={home.status} />
      <QuickCheck catalog={catalog} gaps={home.gaps} />
      <p className="mt-3 text-sm leading-6 text-sub"><strong className="text-ink">{weekLabel(home.week)} · {SOURCE}</strong></p>
    </div>
  );
}
