import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/paper";
import { catalog } from "@/lib/genrank/load";
import { resultPath } from "@/lib/labels";

export const metadata: Metadata = {
  title: "기안 이동 중",
  description: "예전 공유 주소를 새 결과 주소로 이동합니다.",
  robots: { index: false, follow: false },
};

type Search = PageProps<"/result">["searchParams"];
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** 예전에 공유한 /result?c=&r=&v= 링크를 새 주소로 보낸다. */
export default function OldResultPage({ searchParams }: PageProps<"/result">) {
  return <Suspense fallback={<Loading text="기안을 찾는 중입니다" />}><Forward search={searchParams} /></Suspense>;
}

async function Forward({ search }: { search: Search }) {
  const q = await search;
  const category = one(q.c);
  if (!catalog.categories.some((c) => c.key === category) || !one(q.r) || !one(q.v)) redirect("/check");
  return redirect(resultPath({ category, region: one(q.r), vendor: one(q.v) }, { week: one(q.w) || undefined, play: one(q.play) === "1" }));
}
