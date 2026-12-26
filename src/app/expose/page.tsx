import type { Metadata } from "next";
import { AiExpose, AiExposeDetails } from "@/components/ai-expose";
import { snapshotExpose } from "@/lib/expose";

const ex = snapshotExpose();
const title = `AI 가격 폭로: 같은 질문에 AI ${ex.ais}곳이 부른 값, 어디까지 다를까?`;
const description = `같은 질문에 AI ${ex.ais}곳이 말한 견적 값의 최대 격차, 같은 AI가 같은 업체에 서로 다른 번호를 준 곳 ${ex.mismatches.length}곳, ‘~부터’ 하한가 비율을 원문 문장과 함께 공개합니다. 출처: GenRank.com`;
const image = "/api/og?expose=1";
const images = [{ url: image, width: 1200, height: 630, alt: title }];
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/expose" },
  openGraph: { title, description, url: "/expose", images, siteName: "반려방지", locale: "ko_KR", type: "website" },
  twitter: { card: "summary_large_image", title, description, images },
};

export default function ExposePage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-serif text-[1.875rem] font-extrabold leading-tight sm:text-4xl">AI 가격 폭로</h1>
      <p className="mb-6 mt-3 leading-7 text-sub sm:text-lg">같은 질문에 AI {ex.ais}곳이 말한 값이 어디까지 다른지, 같은 AI가 같은 업체에 다른 번호를 준 곳은 몇 곳인지 원문 문장과 함께 공개합니다.</p>
      <AiExpose page />
      <section aria-labelledby="share-card" className="mt-7 scroll-mt-4">
        <h2 id="share-card" className="font-serif text-xl font-extrabold leading-7">공유 그림</h2>
        {/* 카드는 서버가 그린 이미지라 화면과 공유물이 같은 숫자를 쓴다. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} width={1200} height={630} loading="lazy" alt={`${title} 공유 카드`} className="mt-3 h-auto w-full bg-paper" />
        <a href={image} download="banryeo-ai-expose.png" className="mt-2 flex min-h-12 items-center justify-center rounded-lg bg-paper font-bold hover:bg-wash">공유 그림 저장</a>
      </section>
      <AiExposeDetails />
    </div>
  );
}
