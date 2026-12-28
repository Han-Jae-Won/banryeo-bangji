import type { Metadata } from "next";
import { DataNotice } from "@/components/data-notice";
import { Finding } from "@/components/finding";
import { PaperFinding } from "@/components/paper-finding";
import { RawFinding } from "@/components/price-board";
import { SameFinding } from "@/components/same-finding";
import { TermFinding } from "@/components/term-finding";
import { VatFinding } from "@/components/vat-finding";
import { loadBoard } from "@/lib/board";
import { loadHome } from "@/lib/genrank/load";

/** 완성된 HTML만 보낸다. 자료가 바뀌면 서버가 뒤에서 다시 그린다. */
export const ensureStatic = "navigation";

const title = "AI 답변 원문에서 찾은 사실 여섯 가지";
const description = "도시만 바꿔 물어도 시세가 같은지, AI가 말한 견적 값에 부가세가 들어 있는지, 업체 번호와 금액을 둘 다 적었는지, AI끼리 번호가 맞는지, 전국 1위 업체가 우리 지역에서도 나오는지 세어 봤습니다. 출처: GenRank.com";
const image = "/api/og?page=facts";
const images = [{ url: image, width: 1200, height: 630, alt: title }];
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/facts" },
  openGraph: { title, description, url: "/facts", images, siteName: "반려방지", locale: "ko_KR", type: "website" },
  twitter: { card: "summary_large_image", title, description, images },
};

export default async function FactsPage() {
  const [board, home] = await Promise.all([loadBoard(), loadHome()]);
  return (
    <div className="mx-auto max-w-2xl">
      <DataNotice status={board.status} />
      <h1 className="font-serif text-[1.875rem] font-extrabold leading-tight sm:text-4xl">{title}</h1>
      <p className="mt-3 leading-7">GenRank.com이 모은 AI 답변을 반려방지가 문장까지 읽고 셌습니다. 견적을 판정할 때 이 사실들을 근거로 씁니다.</p>
      <div className="mb-7 mt-5 grid gap-7"><SameFinding {...board} /><TermFinding {...board} /></div>
      <VatFinding {...board} />
      <PaperFinding {...board} />
      <div className="mt-7 grid gap-7"><RawFinding {...board} /><Finding week={home.week} gaps={home.gaps} /></div>
    </div>
  );
}
