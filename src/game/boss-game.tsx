"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { GenrankLink } from "@/components/genrank-link";
import { Folder } from "@/components/paper";
import { Stamp } from "@/components/seal";
import { encodeStamps, gradeBoss, type Draft, type Stamp as Mark } from "@/game/boss";
import { DISCLAIMER, resultPath, SOURCE, vendorKey, weekLabel, weekName } from "@/lib/labels";
import { genrankBrand, genrankQuestion } from "@/lib/links";
import { questionOf, REGION_PASS } from "@/lib/verdict/questions";

export interface Challenge { correct: number; title: string }

const CLUES = (["trend", "agreement"] as const).map((id) => [id, questionOf(id).question] as const);

const shareQuery = (no: number, marks: Mark[], week: string) => new URLSearchParams({ s: String(no), a: encodeStamps(marks), w: week });
const cardUrl = (no: number, marks: Mark[], week: string) => `/api/boss?${shareQuery(no, marks, week)}`;

export function BossGame({ set, no, week, challenge }: { set: Draft[]; no: number; week: string; challenge: Challenge | null }) {
  const [marks, setMarks] = useState<Mark[]>([]);
  const [showing, setShowing] = useState(false);
  const [clue, setClue] = useState<(typeof CLUES)[number][0] | null>(null);
  const top = useRef<HTMLDivElement>(null);

  const at = showing ? marks.length - 1 : marks.length;
  const over = at >= set.length;

  function stamp(mark: Mark) {
    const all = [...marks, mark];
    setMarks(all);
    // 카드는 서버가 그리는 데 1~2초 걸려, 마지막 정답을 읽는 동안 미리 받는다.
    if (all.length === set.length) new Image().src = cardUrl(no, all, week);
    setShowing(true);
  }
  function next() {
    setShowing(false);
    setClue(null);
    top.current?.scrollIntoView({ block: "start" });
    top.current?.focus({ preventScroll: true });
  }

  return (
    <section ref={top} tabIndex={-1} aria-label="부장 체험" className="scroll-mt-3 outline-none"><Folder>
      <div className="flex min-h-12 items-center justify-between border-b-2 border-ink px-4 sm:px-6">
        <p className="font-bold">{over ? "결재 끝" : `결재할 기안 ${at + 1}/${set.length}`}</p>
        <p className="flex gap-1.5" aria-label={`맞힌 기안 ${marks.filter((m, i) => m === set[i].answer).length}건`}>
          {set.map((d, i) => (
            <span key={i} aria-hidden className={`size-3 rounded-full ${i >= marks.length ? "bg-line" : marks[i] === d.answer ? "bg-pass" : "bg-seal"}`} />
          ))}
        </p>
      </div>
      {over
        ? <Result set={set} marks={marks} no={no} week={week} challenge={challenge} onRetry={() => { setMarks([]); next(); }} />
        : <Case key={at} draft={set[at]} mark={showing ? marks[at] : null} clue={clue} onClue={setClue} onStamp={stamp} onNext={next} last={at === set.length - 1} />}
      <p className="border-t border-line px-4 py-3 text-sm leading-6 text-sub sm:px-6">
        <strong className="font-semibold text-ink">{weekLabel(week)} · {SOURCE}</strong>
        {(over || showing) && <><br />{DISCLAIMER}</>}
      </p>
    </Folder></section>
  );
}

function Case({ draft: d, mark, clue, onClue, onStamp, onNext, last }: {
  draft: Draft; mark: Mark | null; clue: "trend" | "agreement" | null;
  onClue: (c: "trend" | "agreement") => void; onStamp: (m: Mark) => void; onNext: () => void; last: boolean;
}) {
  const right = mark === d.answer;
  return (
    <div>
      <div className="relative px-4 pb-4 pt-4 sm:px-6">
        <p className="text-sm text-sub">{d.region.label} {d.category.label} 업체 선정</p>
        <h2 className={`mt-0.5 pr-20 font-serif font-extrabold leading-tight sm:text-3xl ${d.vendor.name.length > 9 ? "text-[1.3125rem]" : "text-[1.75rem]"}`}>{d.vendor.name}</h2>
        <p className="mt-3 border-l-4 border-ink pl-3 leading-7"><span className="text-sm text-sub">직원의 선정 사유</span><br /><span className="text-lg font-semibold">“{d.pitch}”</span></p>
        {mark && <Stamp kind={mark} animate className="absolute right-3 top-3 bg-paper/80 sm:right-6" />}
      </div>

      {mark ? (
        <div className="animate-rise border-t border-line px-4 pb-4 pt-4 sm:px-6" aria-live="polite">
          <p className={`text-lg font-extrabold ${right ? "text-pass" : "text-seal"}`}>
            {right ? "맞게 찍었습니다." : d.answer === "reject" ? "이 사유로는 반려했어야 합니다." : "승인해도 되는 기안이었습니다."}
          </p>
          <p className="mt-2 leading-7">AI 6곳에 <strong>“{d.question}”</strong> 하고 최근 4주 동안 {d.asked}번 물었습니다.</p>
          <p className="mt-2 flex items-end gap-2">
            <span className={`text-6xl font-extrabold leading-[0.9] tracking-tighter tabular-nums ${d.answer === "reject" ? "text-seal" : "text-pass"}`}>{d.said}</span>
            <span className="pb-0.5 text-lg font-bold">번 나왔습니다</span>
          </p>
          <ul className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-paper sm:grid-cols-3">
            {d.ais.map((a) => (
              <li key={a.name} className={`flex min-h-10 items-center justify-between gap-2 px-3 text-sm ${a.said ? "bg-ink text-white" : "bg-wash text-sub"}`}>
                <span>{a.name}</span><span className="shrink-0 font-bold tabular-nums">{a.said}번</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 leading-7">
            {d.aiCount === 0 ? "언급한 AI가 한 곳도 없습니다." : `AI ${d.ais.length}곳 중 ${d.aiCount}곳이 언급했습니다.`}
            {d.local && d.local.aiCount > d.aiCount && <> 이 지역에서는 <strong>{d.local.name}</strong> 이름이 AI {d.local.aiCount}곳에서 나왔습니다.</>}
          </p>
          <p className="flex flex-wrap gap-x-5">
            <GenrankLink href={genrankQuestion(d.category.key, d.region.slug)}>이 질문의 AI 답변</GenrankLink>
            <GenrankLink href={genrankBrand(d.vendor.slug, genrankQuestion(d.category.key, d.region.slug))}>{d.vendor.name}</GenrankLink>
          </p>
          <button type="button" onClick={onNext} autoFocus className="mt-2 min-h-14 w-full rounded-lg bg-ink text-lg font-bold text-white hover:bg-[#333d4b]">{last ? "내 부장 유형 보기" : "다음 기안"}</button>
        </div>
      ) : (
        <div className="px-4 pb-4 sm:px-6">
          {clue ? (
            <p className="animate-rise min-h-11 rounded-lg bg-wash px-3 py-2.5 leading-6" role="status">{d.clues[clue]}</p>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-full text-sm text-sub">하나만 물어볼 수 있습니다</span>
              {CLUES.map(([id, label]) => (
                <button key={id} type="button" onClick={() => onClue(id)} className="min-h-11 flex-1 rounded-lg bg-wash px-1 text-sm font-semibold sm:text-base hover:bg-desk">“{label}”</button>
              ))}
            </div>
          )}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => onStamp("reject")} className="min-h-16 rounded-lg bg-seal text-xl font-extrabold text-white transition-transform active:scale-95">반려</button>
            <button type="button" onClick={() => onStamp("approve")} className="min-h-16 rounded-lg bg-pass text-xl font-extrabold text-white transition-transform active:scale-95">승인</button>
          </div>
          <p className="mt-3 text-center text-sm text-sub">지역 이름을 넣어 물었을 때 AI 6곳 중 {REGION_PASS}곳 이상이 말하면 승인감입니다.</p>
        </div>
      )}
    </div>
  );
}

function Result({ set, marks, no, week, challenge, onRetry }: {
  set: Draft[]; marks: Mark[]; no: number; week: string; challenge: Challenge | null; onRetry: () => void;
}) {
  const [notice, setNotice] = useState("");
  const r = gradeBoss(set, marks);
  const q = shareQuery(no, marks, week);
  const card = cardUrl(no, marks, week);
  const text = `나는 ‘${r.title}’. 기안 ${set.length}건 중 ${r.correct}건 맞혔어. 같은 기안에 도장 찍어 봐. (GenRank.com 데이터 기준)`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${text}\n${location.origin}/boss?${q}`);
      setNotice("도전장과 링크를 복사했습니다.");
    } catch {
      setNotice("복사가 막혀 있습니다. 카드를 저장해서 보내 주세요.");
    }
  }
  async function share() {
    if (!navigator.share) return copy();
    try {
      await navigator.share({ title: "반려방지", text, url: `${location.origin}/boss?${q}` });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) await copy();
    }
  }

  return (
    <div className="px-4 py-5 sm:px-6">
      <p className="text-sub">{set.length}건 중 {r.correct}건을 맞힌 당신은</p>
      <h2 className="mt-1 font-serif text-4xl font-extrabold">{r.title}</h2>
      <p className="mt-2 leading-7">{r.line}</p>
      {challenge && (
        <p className="mt-3 rounded-lg bg-ink px-4 py-3 font-semibold leading-6 text-white">
          도전장을 보낸 사람은 {challenge.correct}건을 맞혔습니다. {r.correct > challenge.correct ? "당신이 이겼습니다." : r.correct === challenge.correct ? "비겼습니다." : "이번에는 졌습니다."}
        </p>
      )}
      <ul className="mt-4 border-t border-line">
        {set.map((d, i) => (
          <li key={i} className="border-b border-line">
            <Link href={resultPath({ category: d.category.key, region: d.region.slug, vendor: vendorKey(d.vendor) })} className="flex min-h-14 items-center justify-between gap-3 py-2 hover:bg-wash">
              <span className="min-w-0"><span className="block font-semibold leading-6">{d.vendor.name}</span><span className="block text-sm text-sub">{d.region.label} {d.category.label}, {d.asked}번 중 {d.said}번</span></span>
              <span className={`shrink-0 text-sm font-bold ${marks[i] === d.answer ? "text-pass" : "text-seal"}`}>{marks[i] === d.answer ? "맞음" : "틀림"} ›</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-sub">누르면 네 가지 질문으로 자세히 점검한 결과가 나옵니다.</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={card} width={1080} height={1080} alt={`부장 체험 결과 카드: ${r.title}, ${set.length}건 중 ${r.correct}건`} className="mt-5 h-auto w-full bg-wash" />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={share} className="col-span-2 min-h-14 rounded-lg bg-ink text-lg font-bold text-white hover:bg-[#333d4b]">같은 기안으로 도전장 보내기</button>
        <button type="button" onClick={copy} className="min-h-12 rounded-lg bg-wash font-bold hover:bg-desk">링크 복사</button>
        <a href={card} download="banryeo-boss.png" className="flex min-h-12 items-center justify-center rounded-lg bg-wash font-bold hover:bg-desk">카드 저장</a>
        <a href={`/boss?s=${(no % 99) + 1}`} className="flex min-h-12 items-center justify-center rounded-lg border-2 border-ink font-bold hover:bg-wash">새 기안 5건</a>
        <button type="button" onClick={onRetry} className="min-h-12 rounded-lg border-2 border-ink font-bold hover:bg-wash">다시 찍기</button>
      </div>
      <p className="mt-3 text-sm leading-6 text-sub">지금 기안은 {weekName(week)} 자료로 만들었습니다. 매주 일요일 새로 측정하면 기안도 정답도 바뀝니다.</p>
      <p role="status" className={notice ? "sticky bottom-4 z-20 mt-3 rounded-lg bg-ink px-4 py-3 text-center font-semibold text-white" : "sr-only"}>{notice}</p>
    </div>
  );
}
