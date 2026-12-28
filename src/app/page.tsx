import type { Metadata } from "next";
import Link from "next/link";
import { Contracts } from "@/components/contracts";
import { DataNotice } from "@/components/data-notice";
import { QuoteBox } from "@/components/quote-box";
import { QuoteDesk } from "@/components/quote-desk";
import { ReplyList } from "@/components/reply/reply-list";
import { SavedDrafts } from "@/components/saved-drafts";
import { Since } from "@/components/since";
import { SameFinding } from "@/components/same-finding";
import { WeekChange } from "@/components/week-change";
import { loadBoard } from "@/lib/board";
import { catalog, loadHome } from "@/lib/genrank/load";
import { loadItem } from "@/lib/quotes/load";

/** 완성된 HTML만 보낸다. 자료가 바뀌면 서버가 뒤에서 다시 그린다. */
export const ensureStatic = "navigation";

/** 처음 열었을 때 들어 있는 예시 견적 */
const EXAMPLE = { item: "move-in-cleaning", region: "busan", total: 480_000, qty: 30 };

const title = "반려방지, 이 견적 통과될까?";
const description = "업체가 보낸 견적 문자를 붙여 넣으면 부장님이 빨간펜으로 비싼 금액과 숨은 비용을 짚고 도장을 찍습니다. AI 6곳의 답변에 나온 값과 견줍니다.";
/** 첫 화면의 공유 그림에는 첫 화면에 놓인 예시 견적의 판정이 그려진다. */
const image = `/api/og?${new URLSearchParams({ q: EXAMPLE.item, r: EXAMPLE.region, p: String(EXAMPLE.total), n: String(EXAMPLE.qty) })}`;
const images = [{ url: image, width: 1200, height: 630, alt: title }];
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", images, siteName: "반려방지", locale: "ko_KR", type: "website" },
  twitter: { card: "summary_large_image", title, description, images },
};

/** 견적 넣기 말고 할 수 있는 일은 저마다 자기 페이지에 있다. */
const MORE = [
  ["/week", "이번 주 시세와 순위", "견적 12종의 보통 범위와 순위가 바뀐 업체"],
  ["/check", "업체가 결재를 통과할까", "업체를 고르면 네 가지 질문과 선정 사유서"],
  ["/facts", "AI 답변에서 찾은 사실", "부가세, 계약금, 전화번호를 AI가 몇 번이나 적었는지"],
  ["/expose", "AI 가격 폭로", "같은 질문에 AI마다 부른 값이 얼마나 다른지"],
  ["/boss", "부장 체험", "직원이 올린 기안 5건에 직접 도장 찍기"],
] as const;

export default async function Home() {
  const [data, board, home] = await Promise.all([loadItem(EXAMPLE.item), loadBoard(), loadHome()]);
  return (
    <div className="mx-auto grid max-w-xl grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-7 lg:max-w-none lg:grid-cols-[minmax(0,1fr)_27rem] lg:grid-rows-[auto_1fr]">
      <div>
        <h1 className="font-serif text-[1.75rem] font-extrabold leading-tight sm:text-5xl lg:mt-4">이 견적, 부장님이 도장 찍을까?</h1>
        <p className="mb-3 mt-1.5 leading-6 sm:text-lg sm:leading-8">받은 견적 문자를 붙여 넣으면 AI 6곳의 답변에 나온 값과 견줘 비싼 금액과 숨은 비용을 짚어 드립니다.</p>
        <DataNotice status={data!.status} />
        <Since />
        <QuoteDesk catalog={catalog} initial={data!} start={EXAMPLE} inputFirst />
      </div>
      <div className="grid content-start gap-7 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-4">
        <WeekChange week={board.week} baseWeek={board.baseWeek} rows={board.rows} moves={home.moves} />
        <SameFinding week={board.week} same={board.same} more />
      </div>
      <div>
        <QuoteBox regions={catalog.regions} />
        <Contracts />
        <SavedDrafts />
        <ReplyList />
        <nav aria-label="다른 할 일" className="mt-7">
          <h2 className="font-serif text-xl font-extrabold">다른 할 일</h2>
          <ul className="mt-2 bg-paper">{MORE.map(([href, name, note]) => (
            <li key={href} className="border-b border-line last:border-b-0"><Link href={href} className="flex min-h-16 items-center justify-between gap-3 px-4 py-2 hover:bg-wash"><span><span className="block font-bold leading-6">{name}</span><span className="block text-sm leading-5 text-sub">{note}</span></span><span aria-hidden className="text-sub">›</span></Link></li>
          ))}</ul>
        </nav>
      </div>
    </div>
  );
}
