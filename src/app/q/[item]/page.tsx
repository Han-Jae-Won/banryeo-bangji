import { Suspense } from "react";
import { Loading } from "@/components/paper";
import { QuotePage, quoteMetadata } from "@/components/quote-page";

type Props = PageProps<"/q/[item]">;

export async function generateMetadata({ params, searchParams }: Props) {
  return quoteMetadata((await params).item, "", await searchParams);
}
export default function Page(props: Props) {
  return <Suspense fallback={<Loading text="견적서를 펼치는 중입니다" />}><Body {...props} /></Suspense>;
}
async function Body({ params, searchParams }: Props) {
  return <QuotePage slug={(await params).item} region="" query={await searchParams} />;
}
