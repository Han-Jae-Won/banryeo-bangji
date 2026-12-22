import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { BossGame, type Challenge } from "@/components/boss-game";
import { Finding } from "@/components/finding";
import { decodeStamps, gradeBoss, parseSetNo, pickSet, SET_SIZE } from "@/lib/boss";
import { summarize } from "@/lib/gaps";
import { loadHome, snapshotHome, type HomeData } from "@/lib/genrank/load";
import { weekName } from "@/lib/labels";

type Search = PageProps<"/">["searchParams"];
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function parse(search: Search) {
  const q = await search;
  return { no: parseSetNo(one(q.s)), stamps: decodeStamps(one(q.a)), week: one(q.w) };
}

export async function generateMetadata({ searchParams }: PageProps<"/">): Promise<Metadata> {
  const { no, stamps, week } = await parse(searchParams);
  const alternates = { canonical: "/" };
  if (!stamps) return { alternates, openGraph: { images: [{ url: "/api/boss?size=og", width: 1200, height: 630 }] } };
  const home = await loadHome();
  // 측정 주가 바뀌면 기안도 바뀌어 옛 점수를 다시 매길 수 없다.
  if (home.week !== week) return { alternates, openGraph: { images: [{ url: "/api/boss?size=og", width: 1200, height: 630 }] } };
  const r = gradeBoss(pickSet(home.drafts, home.week, no), stamps);
  const title = `나는 ‘${r.title}’, 기안 ${SET_SIZE}건 중 ${r.correct}건`;
  const description = "같은 기안에 직접 승인과 반려 도장을 찍어 보세요. 출처: GenRank.com";
  const image = `/api/boss?${new URLSearchParams({ s: String(no), a: one((await searchParams).a), w: week, size: "og" })}`;
  return {
    alternates, title: { absolute: title }, description,
    openGraph: { title, description, images: [{ url: image, width: 1200, height: 630, alt: title }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <div className="grid gap-x-12 gap-y-5 lg:grid-cols-[minmax(0,1fr)_29rem] lg:grid-rows-[auto_1fr]">
      <div className="lg:pt-4">
        <h1 className="text-[2rem] font-extrabold leading-[1.2] tracking-tight sm:text-5xl">오늘은 당신이 부장입니다</h1>
        <Suspense fallback={<Lead home={snapshotHome()} />}><LiveLead /></Suspense>
      </div>
      <div className="lg:sticky lg:top-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
        <Suspense fallback={<Desk />}><Game search={searchParams} /></Suspense>
      </div>
      <div className="mt-4 lg:mt-2">
        <Suspense fallback={<Finding {...snapshotHome()} />}><LiveFinding /></Suspense>
        <Link href="/check" className="mt-5 flex min-h-16 items-center justify-between gap-3 rounded-lg bg-ink px-5 py-3 text-white hover:bg-[#333d4b]">
          <span><span className="block text-lg font-bold">진짜 우리 회사 기안도 점검하기</span><span className="block text-sm opacity-90">막힐 질문과 선정 사유서를 바로 받습니다</span></span>
          <span aria-hidden className="text-2xl">›</span>
        </Link>
      </div>
    </div>
  );
}

function Lead({ home }: { home: HomeData }) {
  const { total, absent } = summarize(home.gaps);
  return (
    <p className="mt-3 max-w-[36rem] leading-7 sm:text-lg sm:leading-8">
      AI가 전국 1위로 꼽은 업체도 <a href="#finding" className="font-bold text-seal underline decoration-seal/40 underline-offset-4">지역 {total}곳 중 {absent}곳에서는 한 번도 안 나옵니다.</a> 직원이 AI만 믿고 올린 기안, 승인할까요?
    </p>
  );
}

async function LiveLead() {
  await connection();
  return <Lead home={await loadHome()} />;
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
    <div role="status" className="border-2 border-ink bg-paper px-4 pb-6 pt-3">
      <p className="font-bold">직원이 기안을 가져오는 중입니다</p>
      <div className="mt-6 h-8 w-2/3 animate-pulse rounded bg-wash" /><div className="mt-5 h-16 animate-pulse rounded bg-wash" />
      <div className="mt-24 grid grid-cols-2 gap-3"><div className="h-16 rounded-lg bg-wash" /><div className="h-16 rounded-lg bg-wash" /></div>
    </div>
  );
}
