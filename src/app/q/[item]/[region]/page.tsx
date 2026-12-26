import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/paper";
import { pageHead } from "@/lib/page-head";
import { QuotePage, quoteHead } from "@/components/quote-page";

type Props = PageProps<"/q/[item]/[region]">;

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const p = await params;
  const head = await quoteHead(p.item, p.region, await searchParams);
  if (!head) return { title: "없는 견적 종류입니다", robots: { index: false } };
  return pageHead(head);
}
export default function Page(props: Props) {
  return <Suspense fallback={<Loading text="견적서를 펼치는 중입니다" />}><Body {...props} /></Suspense>;
}
async function Body({ params, searchParams }: Props) {
  const p = await params;
  return <QuotePage slug={p.item} region={p.region} query={await searchParams} />;
}
