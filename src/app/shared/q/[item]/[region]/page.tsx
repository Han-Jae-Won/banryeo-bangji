import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/paper";
import { QuotePage, quoteHead } from "@/components/quote-page";

type Props = PageProps<"/shared/q/[item]/[region]">;

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const p = await params;
  const head = await quoteHead(p.item, p.region, await searchParams);
  if (!head) return { title: "없는 견적 종류입니다", robots: { index: false } };
  const { title, description, path, image } = head;
  const images = [{ url: image, width: 1200, height: 630, alt: title }];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, images, siteName: "반려방지", locale: "ko_KR", type: "website" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
export default function Page(props: Props) {
  return <Suspense fallback={<Loading text="견적서를 펼치는 중입니다" />}><Body {...props} /></Suspense>;
}
async function Body({ params, searchParams }: Props) {
  const p = await params;
  return <QuotePage slug={p.item} region={p.region} query={await searchParams} />;
}
