import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Interview } from "@/components/interview";
import { getVerdict } from "@/lib/cases";
import { OUTCOME_LABEL, resultPath, type CaseRef } from "@/lib/labels";

type Search = PageProps<"/result">["searchParams"];
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function parse(search: Search) {
  const q = await search;
  const ref: CaseRef = { category: one(q.c), region: one(q.r), vendor: one(q.v) };
  return { ref, week: one(q.w), play: one(q.play) === "1" };
}

export async function generateMetadata({ searchParams }: PageProps<"/result">): Promise<Metadata> {
  const { ref } = await parse(searchParams);
  const result = await getVerdict(ref);
  if (result.kind !== "ok") return { title: "기안을 찾지 못했습니다" };
  const { verdict: v } = result;
  const title = `${v.vendor.name}, 부장님 판정은 ${OUTCOME_LABEL[v.outcome]}`;
  const description = `${v.region.label} ${v.category.label} 업체로 올리면 막힐 질문을 미리 확인해 보세요. 출처: GenRank.com`;
  const image = `/api/card?${new URLSearchParams({ c: ref.category, r: ref.region, v: ref.vendor, w: v.week, size: "og" })}`;
  return {
    title, description,
    alternates: { canonical: resultPath(ref) },
    openGraph: { title, description, url: resultPath(ref), images: [{ url: image, width: 1200, height: 630, alt: title }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default function ResultPage({ searchParams }: PageProps<"/result">) {
  return (
    <Suspense fallback={<Loading />}>
      <Result search={searchParams} />
    </Suspense>
  );
}

async function Result({ search }: { search: Search }) {
  const { ref, week, play } = await parse(search);
  const result = await getVerdict(ref);
  if (result.kind !== "ok") {
    return (
      <section className="mx-auto max-w-xl border-2 border-ink bg-paper p-6">
        <h1 className="text-2xl font-bold">{result.kind === "unknown_vendor" ? "이번 주 답변에는 이 업체가 없습니다" : "기안 내용을 확인할 수 없습니다"}</h1>
        <p className="mt-3 leading-7 text-sub">
          {result.kind === "unknown_vendor"
            ? "지난 측정 주에는 있었지만 이번 주에는 자주 언급되지 않은 업체일 수 있습니다. 다른 업체로 다시 올려 보세요."
            : "링크가 잘렸거나 지금은 다루지 않는 업종, 지역입니다. 처음부터 다시 골라 주세요."}
        </p>
        <Link href="/check" className="mt-5 inline-flex min-h-12 items-center rounded-lg bg-ink px-5 font-bold text-white">새 기안 쓰기</Link>
      </section>
    );
  }
  return <Interview key={`${ref.category}${ref.region}${ref.vendor}`} caseRef={ref} verdict={result.verdict} status={result.status} sharedWeek={week} play={play} />;
}

function Loading() {
  return (
    <div className="mx-auto max-w-xl border-2 border-ink bg-paper p-6" role="status">
      <p className="text-xl font-bold">부장님이 기안서를 읽고 있습니다</p>
      {[0, 1, 2, 3].map((i) => <div key={i} className="mt-4 h-20 animate-pulse rounded-lg bg-wash" />)}
    </div>
  );
}
