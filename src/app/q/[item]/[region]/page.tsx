import type { Metadata } from "next";
import { QuotePage, quoteHead } from "@/components/quote-page";
import { catalog } from "@/lib/genrank/load";
import { ITEMS } from "@/lib/quotes/items";

type Props = PageProps<"/q/[item]/[region]">;

/** 완성된 HTML만 보낸다. 미리 만들지 않은 주소도 첫 방문에서 다 그린 뒤에 보낸다. */
export const ensureStatic = "navigation";
export const generateStaticParams = () => ITEMS.flatMap((i) => catalog.categories.find((c) => c.key === i.category)!.regions.map((region) => ({ item: i.slug, region })));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const head = await quoteHead(p.item, p.region, {});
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

export default async function Page({ params }: Props) {
  const p = await params;
  return <QuotePage slug={p.item} region={p.region} query={{}} />;
}
