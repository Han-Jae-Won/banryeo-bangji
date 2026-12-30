import { Contracts } from "@/components/contracts";
import { DataNotice } from "@/components/data-notice";
import { Finding } from "@/components/finding";
import { Headline } from "@/components/headline";
import { KeptFinding } from "@/components/kept-finding";
import { PriceBoard, RawFinding } from "@/components/price-board";
import { QuickCheck } from "@/components/quick-check";
import { PaperFinding } from "@/components/paper-finding";
import { RegionQuestions } from "@/components/region-questions";
import { VatFinding } from "@/components/vat-finding";
import { QuoteBox } from "@/components/quote-box";
import { QuoteDesk } from "@/components/quote-desk";
import { ReplyList } from "@/components/reply/reply-list";
import { Since } from "@/components/since";
import { SavedDrafts } from "@/components/saved-drafts";
import { Weekly } from "@/components/weekly";
import { loadBoard } from "@/lib/board";
import { catalog, loadHome } from "@/lib/genrank/load";
import { loadItem } from "@/lib/quotes/load";

/** 처음 열었을 때 들어 있는 예시 견적 */
export const EXAMPLE = { item: "move-in-cleaning", region: "busan", total: 480_000, qty: 30 };

/** 첫 화면. 부장 체험만 주소에 붙은 값에 따라 달라져 밖에서 받는다. 자료를 다 받은 뒤 한 번에 그린다. */
export async function HomeView({ game }: { game: React.ReactNode }) {
  const [board, home, quote] = await Promise.all([loadBoard(), loadHome(), loadItem(EXAMPLE.item)]);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,1fr)_29rem] lg:grid-rows-[auto_1fr]">
      <div>
        <h1 className="mb-2 font-serif text-2xl font-extrabold leading-tight min-[390px]:text-[1.625rem] sm:text-5xl lg:mb-5 lg:mt-4">이 견적, 부장님이 도장 찍을까?</h1>
        <Since />
        <Headline {...board} />
        <DataNotice status={quote!.status} />
        <QuoteDesk catalog={catalog} initial={quote!} start={EXAMPLE} example paste />
        <KeptFinding {...board} />
        <QuoteBox regions={catalog.regions} />
        <Contracts />
        <SavedDrafts />
        <ReplyList />
        <VatFinding {...board} />
        <PaperFinding {...board} />
      </div>
      <div className="lg:sticky lg:top-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
        <h2 className="font-serif text-2xl font-extrabold leading-tight">이번엔 당신이 부장입니다</h2>
        <p className="mb-3 mt-2 leading-7">직원이 AI 추천만 보고 기안을 올렸습니다. 근거 숫자를 읽고 도장을 찍어 보세요.</p>
        {game}
      </div>
      <div className="grid content-start gap-7">
        <PriceBoard {...board} />
        <RawFinding {...board} />
        <section>
          <h2 className="mb-3 font-serif text-2xl font-extrabold leading-tight">금액이 통과됐다면, 업체는?</h2>
          <QuickCheck catalog={catalog} gaps={home.gaps} />
        </section>
        <Weekly {...home} />
        <Finding {...home} />
        <RegionQuestions catalog={catalog} />
      </div>
    </div>
  );
}
