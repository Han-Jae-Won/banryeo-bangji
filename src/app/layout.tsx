import type { Metadata } from "next";
import Link from "next/link";
import { DISCLAIMER } from "@/lib/labels";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const description = "업체 선정 결재를 올리기 전에, 부장님이 물어볼 네 가지를 AI 답변 데이터로 미리 점검하세요.";

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: { default: "반려방지", template: "%s | 반려방지" },
  description,
  openGraph: { siteName: "반려방지", locale: "ko_KR", type: "website", title: "반려방지", description },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="mx-auto w-full max-w-5xl px-4 pt-3">
          <Link href="/" className="inline-flex min-h-11 items-center text-lg font-bold">반려방지</Link>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-12 pt-2">{children}</main>
        <footer className="mx-auto w-full max-w-5xl px-4 pb-8 text-sm leading-6 text-sub">
          <p>
            출처: <a className="font-semibold text-ink underline underline-offset-4" href="https://www.genrank.com">GenRank.com</a>.
            {" "}지표와 판정은 반려방지 자체 계산이며 GenRank의 발표가 아닙니다.
          </p>
          <p>{DISCLAIMER}</p>
        </footer>
      </body>
    </html>
  );
}
