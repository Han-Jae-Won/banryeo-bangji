import type { Metadata } from "next";
import { Suspense } from "react";
import { Folder } from "@/components/paper";
import { decodeStamps, gradeBoss, parseSetNo, pickSet, SET_SIZE } from "@/game/boss";
import { BossGame, type Challenge } from "@/game/boss-game";
import { loadHome } from "@/lib/genrank/load";
import { weekName } from "@/lib/labels";

/** 도전장 링크(/boss?s=&a=&w=)와 새 기안(/boss?s=)이 여는 화면. next.config.ts가 이리로 보낸다. */
type Props = PageProps<"/shared/boss">;
type Search = Props["searchParams"];
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function parse(search: Search) {
  const q = await search;
  return { no: parseSetNo(one(q.s)), stamps: decodeStamps(one(q.a)), week: one(q.w) };
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { no, stamps, week } = await parse(searchParams);
  const home = await loadHome();
  // 측정 주가 바뀌면 기안도 바뀌어 옛 점수를 다시 매길 수 없다.
  const r = stamps && home.week === week ? gradeBoss(pickSet(home.drafts, home.week, no), stamps) : null;
  const title = r ? `나는 ‘${r.title}’, 기안 ${SET_SIZE}건 중 ${r.correct}건` : "부장 체험: 이 기안, 승인할까 반려할까?";
  const description = "같은 기안에 직접 승인과 반려 도장을 찍어 보세요. 출처: GenRank.com";
  const image = r ? `/api/boss?${new URLSearchParams({ s: String(no), a: one((await searchParams).a), w: week, size: "og" })}` : "/api/og?page=boss";
  const images = [{ url: image, width: 1200, height: 630, alt: title }];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/boss" },
    openGraph: { title, description, url: "/boss", images, siteName: "반려방지", locale: "ko_KR", type: "website" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default function ChallengePage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-serif text-[1.875rem] font-extrabold leading-tight sm:text-4xl">이번엔 당신이 부장입니다</h1>
      <p className="mb-4 mt-3 leading-7">직원이 AI 추천만 보고 기안을 올렸습니다. 근거 숫자를 읽고 도장을 찍어 보세요.</p>
      <Suspense fallback={<Desk />}><Game search={searchParams} /></Suspense>
    </div>
  );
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
