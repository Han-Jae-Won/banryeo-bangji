import { DraftForm } from "@/components/draft-form";
import { SavedDrafts } from "@/components/saved-drafts";
import { ExampleDrafts } from "@/components/example-drafts";
import { catalog } from "@/lib/genrank/load";

export default function Home() {
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_26rem] lg:items-start lg:gap-14">
      <section className="lg:sticky lg:top-6 lg:pt-8">
        <h1 className="text-[2rem] font-extrabold leading-[1.25] tracking-tight sm:text-5xl sm:leading-[1.2]">
          부장님이 반려하기 전에, 먼저 반려당해 보세요
        </h1>
        <p className="mt-4 max-w-[34rem] text-lg leading-8 text-sub">
          청소, 이사, 방역 업체를 고르면 부장님이 물어볼 네 가지를 AI 6곳의 답변 데이터로 미리 따져 드립니다.
        </p>
        <ExampleDrafts />
        <SavedDrafts />
      </section>
      <DraftForm catalog={catalog} />
    </div>
  );
}
