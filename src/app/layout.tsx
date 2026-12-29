import type { Metadata } from "next";
import Link from "next/link";
import { catalog } from "@/lib/genrank/load";
import { categoryPath, DISCLAIMER } from "@/lib/labels";
import { SITE_URL } from "@/lib/site";
import "@fontsource/nanum-myeongjo/800.css";
import "@fontsource/nanum-pen-script/400.css";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

const description = "업체가 보낸 견적 문자를 붙여 넣으면 숨은 비용과 빠진 조건을 찾고, 가격을 AI 6곳의 답변과 견줘 원문까지 붙인 검토 보고서를 만듭니다.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "반려방지, 이 견적 계약해도 괜찮을까?", template: "%s | 반려방지" },
  description,
  openGraph: { siteName: "반려방지", locale: "ko_KR", type: "website", title: "반려방지", description },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 pt-2">
          <Link href="/" className="inline-flex min-h-11 items-center font-serif text-xl font-extrabold">반려방지</Link>
          <Link href="/check" className="inline-flex min-h-11 items-center font-semibold underline decoration-line underline-offset-4 hover:decoration-ink">우리 회사 기안 점검</Link>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-12 pt-2">{children}</main>
        <footer className="mx-auto w-full max-w-5xl px-4 pb-8 text-sm leading-6 text-sub">
          <p>
            출처: <a className="font-semibold text-ink underline underline-offset-4" href="https://www.genrank.com/ko-kr">GenRank.com</a>.
            {" "}지표와 판정은 반려방지 자체 계산이며 GenRank의 발표가 아닙니다.
          </p>
          <p>{DISCLAIMER}</p>
          <nav aria-label="업종별 점검" className="mt-3 flex flex-wrap gap-x-4">
            {catalog.categories.map((c) => <Link key={c.key} href={categoryPath(c.key)} className="inline-flex min-h-11 items-center underline underline-offset-4">{c.label}</Link>)}
          </nav>
        </footer>
      </body>
    </html>
  );
}
