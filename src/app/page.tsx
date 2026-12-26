import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BossGame, type Challenge } from "@/game/boss-game";
import { AiExpose } from "@/components/ai-expose";
import { Contracts } from "@/components/contracts";
import { DataNotice } from "@/components/data-notice";
import { Finding } from "@/components/finding";
import { Headline } from "@/components/headline";
import { Folder } from "@/components/paper";
import { PriceBoard, RawFinding } from "@/components/price-board";
import { QuickCheck } from "@/components/quick-check";
import { PaperFinding } from "@/components/paper-finding";
import { VatFinding } from "@/components/vat-finding";
import { QuoteBox } from "@/components/quote-box";
import { QuoteDesk } from "@/components/quote-desk";
import { ReplyList } from "@/components/reply/reply-list";
import { Since } from "@/components/since";
import { SavedDrafts } from "@/components/saved-drafts";
import { WeekChange } from "@/components/week-change";
import { Weekly } from "@/components/weekly";
import { loadBoard, snapshotBoard } from "@/lib/board";
import { decodeStamps, gradeBoss, parseSetNo, pickSet, SET_SIZE } from "@/game/boss";
import { catalog, loadHome, snapshotHome } from "@/lib/genrank/load";
import { weekName } from "@/lib/labels";
import { loadItem, snapshotItem } from "@/lib/quotes/load";

/** 처음 열었을 때 들어 있는 예시 견적 */
const EXAMPLE = { item: "move-in-cleaning", region: "busan", total: 480_000, qty: 30 };

type Search = PageProps<"/">["searchParams"];
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function parse(search: Search) {
  const q = await search;
  return { no: parseSetNo(one(q.s)), stamps: decodeStamps(one(q.a)), week: one(q.w) };
}

const title = "반려방지, 이 견적 통과될까?";
const description = "업체가 보낸 견적 문자를 붙여 넣으면 부장님이 빨간펜으로 비싼 금액과 숨은 비용을 짚고 도장을 찍습니다. AI 6곳의 답변에 나온 값과 견줍니다.";
/** 첫 화면의 공유 그림에는 첫 화면에 놓인 예시 견적의 판정이 그려진다. */
const image = `/api/og?${new URLSearchParams({ q: EXAMPLE.item, r: EXAMPLE.region, p: String(EXAMPLE.total), n: String(EXAMPLE.qty) })}`;
const images = [{ url: image, width: 1200, height: 630, alt: title }];
const HEAD: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", images, siteName: "반려방지", locale: "ko_KR", type: "website" },
  twitter: { card: "summary_large_image", title, description, images },
};

export async function generateMetadata({ searchParams }: PageProps<"/">): Promise<Metadata> {
  const { no, stamps, week } = await parse(searchParams);
  if (!stamps) return HEAD;
  const home = await loadHome();
  // 측정 주가 바뀌면 기안도 바뀌어 옛 점수를 다시 매길 수 없다.
  if (home.week !== week) return HEAD;
  const r = gradeBoss(pickSet(home.drafts, home.week, no), stamps);
  const title = `나는 ‘${r.title}’, 기안 ${SET_SIZE}건 중 ${r.correct}건`;
  const description = "같은 기안에 직접 승인과 반려 도장을 찍어 보세요. 출처: GenRank.com";
  const image = `/api/boss?${new URLSearchParams({ s: String(no), a: one((await searchParams).a), w: week, size: "og" })}`;
  const images = [{ url: image, width: 1200, height: 630, alt: title }];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/" },
    openGraph: { title, description, url: "/", images, siteName: "반려방지", locale: "ko_KR", type: "website" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,1fr)_29rem] lg:grid-rows-[auto_1fr]">
      <div>
        <h1 className="mb-2 font-serif text-[1.75rem] font-extrabold leading-tight sm:text-5xl lg:mb-5 lg:mt-4">이 견적, 부장님이 도장 찍을까?</h1>
        <Since />
        <Suspense fallback={<QuoteDesk catalog={catalog} initial={snapshotItem(EXAMPLE.item)} start={EXAMPLE} inputFirst />}><LiveQuote /></Suspense>
        <Suspense fallback={<WeekChange {...snapshotBoard()} moves={snapshotHome().moves} />}><LiveWeekChange /></Suspense>
        <QuoteBox regions={catalog.regions} />
        <AiExpose />
        <Contracts />
        <SavedDrafts />
        <ReplyList />
        <Suspense fallback={<><Headline {...snapshotBoard()} /><VatFinding {...snapshotBoard()} /><PaperFinding {...snapshotBoard()} /></>}><LivePapers /></Suspense>
      </div>
      <div className="lg:sticky lg:top-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
        <h2 className="font-serif text-2xl font-extrabold leading-tight">이번엔 당신이 부장입니다</h2>
        <p className="mb-3 mt-2 leading-7">직원이 AI 추천만 보고 기안을 올렸습니다. 근거 숫자를 읽고 도장을 찍어 보세요.</p>
        <Suspense fallback={<Desk />}><Game search={searchParams} /></Suspense>
      </div>
      <div className="grid content-start gap-7">
        <Suspense fallback={<PriceBoard {...snapshotBoard()} />}><LiveBoard /></Suspense>
        <Suspense fallback={<RawFinding {...snapshotBoard()} />}><LiveRaw /></Suspense>
        <section>
          <h2 className="mb-3 font-serif text-2xl font-extrabold leading-tight">금액이 통과됐다면, 업체는?</h2>
          <Suspense fallback={<QuickCheck catalog={catalog} gaps={snapshotHome().gaps} />}><LiveCheck /></Suspense>
        </section>
        <Suspense fallback={<Weekly {...snapshotHome()} />}><LiveWeekly /></Suspense>
        <Suspense fallback={<Finding {...snapshotHome()} />}><LiveFinding /></Suspense>
      </div>
    </div>
  );
}

async function LiveQuote() {
  await connection();
  const data = (await loadItem(EXAMPLE.item))!;
  return <><DataNotice status={data.status} /><QuoteDesk catalog={catalog} initial={data} start={EXAMPLE} inputFirst /></>;
}

/** 입력창 바로 아래: 이번 주에 달라진 값과 순위. */
async function LiveWeekChange() {
  await connection();
  const [board, home] = await Promise.all([loadBoard(), loadHome()]);
  return <WeekChange {...board} moves={home.moves} />;
}

async function LiveCheck() {
  await connection();
  const home = await loadHome();
  return <QuickCheck catalog={catalog} gaps={home.gaps} />;
}

async function LivePapers() {
  await connection();
  const board = await loadBoard();
  return <><Headline {...board} /><VatFinding {...board} /><PaperFinding {...board} /></>;
}

async function LiveBoard() {
  await connection();
  return <PriceBoard {...await loadBoard()} />;
}

async function LiveRaw() {
  await connection();
  return <RawFinding {...await loadBoard()} />;
}

async function LiveWeekly() {
  await connection();
  return <Weekly {...await loadHome()} />;
}

async function LiveFinding() {
  await connection();
  return <Finding {...await loadHome()} />;
}

async function Game({ search }: { search: Search }) {
  const { no, stamps, week } = await parse(search);
  const home = await loadHome();
  const set = pickSet(home.drafts, home.week, no);
  const same = week === home.week;
  let challenge: Challenge | null = null;
  if (stamps && same) {
    const r = gradeBoss(set, stamps);
    challenge = { correct: r.correct, title: r.title };
  }
  return (
    <>
      {challenge && <p className="mb-3 rounded-lg bg-ink px-4 py-3 font-semibold leading-6 text-white">‘{challenge.title}’에게서 도전장이 왔습니다. {SET_SIZE}건 중 {challenge.correct}건을 맞혔습니다. 같은 기안입니다.</p>}
      {stamps && !same && <p className="mb-3 rounded-lg bg-paper px-4 py-3 leading-6">도전장을 보낸 뒤 측정 주가 바뀌어, {weekName(home.week)} 자료로 만든 새 기안을 드립니다.</p>}
      <BossGame key={`${home.week}#${no}`} set={set} no={no} week={home.week} challenge={challenge} />
    </>
  );
}

function Desk() {
  return (
    <div role="status"><Folder><div className="px-4 pb-6 pt-4">
      <p className="font-bold">직원이 기안을 가져오는 중입니다</p>
      <div className="mt-6 h-8 w-2/3 animate-pulse bg-wash" /><div className="mt-5 h-16 animate-pulse bg-wash" />
      <div className="mt-24 grid grid-cols-2 gap-3"><div className="h-16 rounded-lg bg-wash" /><div className="h-16 rounded-lg bg-wash" /></div>
    </div></Folder></div>
  );
}
