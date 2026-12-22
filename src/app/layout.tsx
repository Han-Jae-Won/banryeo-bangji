import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "반려방지",
  description: "업체 선정 결재를 올리기 전에, 부장님이 물어볼 네 가지를 AI 답변 데이터로 미리 점검하세요.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
