import type { Metadata } from "next";
import Link from "next/link";
import { DISCLAIMER } from "@/lib/labels";
import { SITE_URL } from "@/lib/site";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

const description = "직원이 AI만 믿고 올린 업체 선정 기안 5건, 승인할까요 반려할까요? 도장을 찍고 실제 AI 답변 데이터로 확인하세요.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "반려방지", template: "%s | 반려방지" },
  description,
  openGraph: { siteName: "반려방지", locale: "ko_KR", type: "website", title: "반려방지", description },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 pt-2">
          <Link href="/" className="inline-flex min-h-11 items-center text-lg font-extrabold tracking-tight">반려방지</Link>
          <Link href="/check" className="inline-flex min-h-11 items-center font-semibold underline decoration-line underline-offset-4 hover:decoration-ink">우리 회사 기안 점검</Link>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-12 pt-2">{children}</main>
        <footer className="mx-auto w-full max-w-5xl px-4 pb-8 text-sm leading-6 text-sub">
          <p>
            출처: <a className="font-semibold text-ink underline underline-offset-4" href="https://www.genrank.com/ko-kr">GenRank.com</a>.
            {" "}지표와 판정은 반려방지 자체 계산이며 GenRank의 발표가 아닙니다.
          </p>
          <p>{DISCLAIMER}</p>
        </footer>
      </body>
    </html>
  );
}
