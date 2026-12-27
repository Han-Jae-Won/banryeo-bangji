import type { Metadata } from "next";
import { DataNotice } from "@/components/data-notice";
import { PriceBoard } from "@/components/price-board";
import { Weekly } from "@/components/weekly";
import { loadBoard } from "@/lib/board";
import { loadHome } from "@/lib/genrank/load";

/** 완성된 HTML만 보낸다. 자료가 바뀌면 서버가 뒤에서 다시 그린다. */
export const ensureStatic = "navigation";

const title = "이번 주 견적 시세와 순위가 바뀐 업체";
const description = "입주청소, 이사, 방역, 에어컨, 기장료 등 견적 12종이 AI 답변에서 얼마로 나왔는지, 지난주보다 순위가 바뀐 업체는 어디인지 매주 새로 보여 드립니다. 출처: GenRank.com";
const image = "/api/og?page=week";
const images = [{ url: image, width: 1200, height: 630, alt: title }];
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/week" },
  openGraph: { title, description, url: "/week", images, siteName: "반려방지", locale: "ko_KR", type: "website" },
  twitter: { card: "summary_large_image", title, description, images },
};

export default async function WeekPage() {
  const [board, home] = await Promise.all([loadBoard(), loadHome()]);
  return (
    <div className="mx-auto max-w-2xl">
      <DataNotice status={board.status} />
      <h1 className="font-serif text-[1.875rem] font-extrabold leading-tight sm:text-4xl">이번 주 견적 시세와 순위</h1>
      <p className="mb-6 mt-3 leading-7">AI 6곳의 답변에 나온 값과 순위는 매주 달라집니다. 견적을 누르면 받은 금액과 바로 견줄 수 있습니다.</p>
      <div className="grid gap-7"><PriceBoard {...board} /><Weekly week={home.week} moves={home.moves} /></div>
    </div>
  );
}
