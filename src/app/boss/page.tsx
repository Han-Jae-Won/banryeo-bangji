import type { Metadata } from "next";
import { pickSet } from "@/game/boss";
import { BossGame } from "@/game/boss-game";
import { loadHome } from "@/lib/genrank/load";

/** 완성된 HTML만 보낸다. 자료가 바뀌면 서버가 뒤에서 다시 그린다. */
export const ensureStatic = "navigation";

const title = "부장 체험: 이 기안, 승인할까 반려할까?";
const description = "직원이 AI 추천만 보고 올린 기안 5건에 직접 승인과 반려 도장을 찍어 보세요. 근거 숫자는 이번 주 GenRank 자료입니다. 출처: GenRank.com";
const image = "/api/og?page=boss";
const images = [{ url: image, width: 1200, height: 630, alt: title }];
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/boss" },
  openGraph: { title, description, url: "/boss", images, siteName: "반려방지", locale: "ko_KR", type: "website" },
  twitter: { card: "summary_large_image", title, description, images },
};

export default async function BossPage() {
  const home = await loadHome();
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-serif text-[1.875rem] font-extrabold leading-tight sm:text-4xl">이번엔 당신이 부장입니다</h1>
      <p className="mb-4 mt-3 leading-7">직원이 AI 추천만 보고 기안을 올렸습니다. 근거 숫자를 읽고 도장을 찍어 보세요.</p>
      <BossGame key={home.week} set={pickSet(home.drafts, home.week, 1)} no={1} week={home.week} challenge={null} />
    </div>
  );
}
