import { Suspense } from "react";
import { Loading } from "@/components/paper";
import { QuotePage, quoteMetadata } from "@/components/quote-page";

type Props = PageProps<"/q/[item]/[region]">;

export async function generateMetadata({ params, searchParams }: Props) {
  const p = await params;
  return quoteMetadata(p.item, p.region, await searchParams);
}
export default function Page(props: Props) {
  return <Suspense fallback={<Loading text="견적서를 펼치는 중입니다" />}><Body {...props} /></Suspense>;
}
async function Body({ params, searchParams }: Props) {
  const p = await params;
  return <QuotePage slug={p.item} region={p.region} query={await searchParams} />;
}
