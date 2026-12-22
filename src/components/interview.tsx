"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { DataStatus } from "@/lib/genrank/load";
import type { FailureReason } from "@/lib/genrank/client";
import { shortRegion, questionPath, brandPath, DISCLAIMER, OUTCOME_LABEL, OUTCOME_LINE, resultPath, SOURCE, STAMP_LABEL, weekLabel, weekName, vendorKey, type CaseRef, type Sign } from "@/lib/labels";
import { findDraft, saveDraft, type SavedDraft } from "@/lib/saved";
import { TODO } from "@/lib/verdict/memo";
import type { Check, Evidence, Stamp, Verdict } from "@/lib/verdict/types";
import { genrankBrand, genrankCategory, genrankQuestion, genrankRegion } from "@/lib/links";
import { AskBoss, BossDesk, SignedNote } from "./approval";
import { GenrankLink } from "./genrank-link";
import { Folder } from "./paper";
import { Share } from "./share";

const STEP_MS = 1400;
const REASON: Record<FailureReason, string> = {
  no_key: "실시간 연결이 설정되지 않아",
  unauthorized: "실시간 연결이 거절되어",
  rate_limited: "지금 조회가 몰려",
  timeout: "GenRank 응답이 늦어",
  upstream: "GenRank에 연결되지 않아",
  edition_mismatch: "새 측정 주를 집계하는 중이라",
};
const INK: Record<Stamp, string> = {
  pass: "border-pass text-pass", fix: "border-fix text-fix", reject: "border-seal text-seal", none: "border-sub text-sub",
};
const noop = () => () => {};

export function Interview({ verdict: v, status, sharedWeek, play, ask, sign }: {
  verdict: Verdict; status: DataStatus; sharedWeek: string; play: boolean; ask: boolean; sign: Sign | null;
}) {
  const caseRef: CaseRef = { category: v.category.key, region: v.region.slug, vendor: vendorKey(v.vendor) };
  const total = v.checks.length;
  const [step, setStep] = useState(play ? 0 : total);
  const done = step >= total;
  const title = `${v.region.label} ${v.category.label}, ${v.vendor.name}`;

  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => setStep((s) => s + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [step, done]);

  // 저장은 버튼을 눌렀을 때만 바뀐다. 처음 열었을 때의 기록과 비교해야 "뒤집혔다"고 말할 수 있다.
  const mounted = useSyncExternalStore(noop, () => true, () => false);

  return (
    <div className="mx-auto max-w-xl">
      {status.source === "snapshot" && (
        <p role="status" className="mb-3 rounded-lg bg-[#fff1d6] px-4 py-3 leading-6">
          {REASON[status.reason]} 저장해 둔 {weekName(status.week)} 자료로 보여 드립니다. 숫자는 그 주의 실제 GenRank 응답입니다.
        </p>
      )}
      {sharedWeek && sharedWeek !== v.week && (
        <p className="mb-3 rounded-lg bg-paper px-4 py-3 leading-6">
          이 링크는 {weekName(sharedWeek)}에 공유됐습니다. 지금은 {weekName(v.week)} 자료로 다시 판정한 결과입니다.
        </p>
      )}
      {ask && (
        <div className="mb-4 bg-paper px-4 py-4">
          <p className="font-serif text-2xl font-extrabold leading-tight">부장님, 결재 부탁드립니다</p>
          <p className="mt-1 leading-6 text-sub">{v.region.label}에서 쓸 {v.category.label} 업체 기안입니다. 근거를 보고 아래에서 도장을 찍어 주세요.</p>
        </div>
      )}
      {sign && <SignedNote sign={sign} verdict={v} />}
      {mounted && !ask && <Changed caseRef={caseRef} verdict={v} />}

      <Folder><article>
        <header className="flex items-stretch border-b-2 border-ink">
          <div className="flex-1 px-4 py-4 sm:px-6">
            <p className="text-sm text-sub">{v.region.label} {v.category.label}</p>
            <h1 className="font-serif text-[1.625rem] font-extrabold leading-tight sm:text-4xl">{v.vendor.name}</h1>
            <p className="mt-1 text-sm text-sub">{v.vendor.scope === "national" && v.vendor.rank ? `전국 ${v.vendor.rank}위` : "지역 답변에 나온 업체"}</p>
            <GenrankLink href={genrankBrand(v.vendor.slug, v.vendor.scope === "national" ? genrankCategory(v.category.key) : genrankQuestion(v.category.key, v.region.slug))} className="-mb-3">GenRank에서 보기</GenrankLink>
          </div>
          <div className="flex w-28 shrink-0 flex-col border-l-2 border-ink sm:w-36">
            <p className="border-b border-line py-1 text-center text-sm">사전 점검</p>
            <div className="flex min-h-24 flex-1 items-center justify-center p-2" aria-live="polite">
              {done ? <Seal outcome={v.outcome} animate={play} /> : <span className="text-sm text-sub">검토 중</span>}
            </div>
          </div>
        </header>

        {done && (
          <div className="border-b border-line px-4 py-5 sm:px-6">
            <p className="font-serif text-2xl font-extrabold leading-8">“{OUTCOME_LINE[v.outcome]}”</p>
            <p className="mt-1 leading-7 text-sub">{summary(v)}</p>
          </div>
        )}

        <ol>
          {v.checks.slice(0, done ? total : step + 1).map((c, i) => (
            <QuestionRow key={c.id} check={c} source={sourceOf(c, v)} answered={i < step} animate={play} />
          ))}
        </ol>

        {!done && (
          <div className="p-4">
            <button type="button" onClick={() => setStep(total)} className="min-h-12 w-full rounded-lg bg-wash font-semibold hover:bg-desk">결과 바로 보기</button>
          </div>
        )}
        <p className="px-4 py-4 text-sm leading-6 text-sub sm:px-6">
          <strong className="font-semibold text-ink">{weekLabel(v.week)} · {SOURCE}</strong>
          <br />{DISCLAIMER}
          <br />
          원자료 보기:{" "}
          <a className="font-semibold text-ink underline underline-offset-4" href={genrankCategory(caseRef.category)} target="_blank" rel="noreferrer">{v.category.label} 순위</a>
          {" · "}
          <a className="font-semibold text-ink underline underline-offset-4" href={`https://www.genrank.com/ko-kr/r/${caseRef.region}`} target="_blank" rel="noreferrer">{v.region.label} 지역 순위</a>
          {" · "}
          <a className="font-semibold text-ink underline underline-offset-4" href={genrankBrand(v.vendor.slug, genrankQuestion(v.category.key, v.region.slug))} target="_blank" rel="noreferrer">{v.vendor.name} 페이지</a>
        </p>
      </article></Folder>

      {ask && <BossDesk caseRef={caseRef} verdict={v} />}

      {done && !ask && (
        <>
          {!sign && <AskBoss caseRef={caseRef} verdict={v} />}
          {v.alternatives.length > 0 && (
            <section id="alternatives" className="mt-6 scroll-mt-4">
              <h2 className="font-serif text-xl font-bold">“{v.region.label}에서는 이런 데도 나오던데?”</h2>
              <p className="mt-1 text-sub">같은 지역 질문에서 더 많은 AI가 언급한 업체입니다. 누르면 이 업체로 다시 올립니다.</p>
              <ul className="mt-3 grid gap-2">
                {v.alternatives.map((a) => (
                  <li key={a.id} className="flex items-stretch rounded-lg bg-paper">
                    <Link href={resultPath({ ...caseRef, vendor: vendorKey(a) }, { play: true })} className="flex min-h-14 min-w-0 flex-1 items-center justify-between gap-3 rounded-lg py-3 pl-4 pr-3 hover:bg-wash">
                      <span className="font-semibold">{a.name}</span>
                      <span className="shrink-0 text-sm tabular-nums text-sub">AI {v.surfaces.length}곳 중 {a.aiCount}곳</span>
                    </Link>
                    <a href={genrankBrand(a.slug, genrankQuestion(v.category.key, v.region.slug))} target="_blank" rel="noopener" aria-label={`${a.name} GenRank.com 페이지 (새 창)`} className="flex min-w-12 items-center justify-center rounded-lg border-l border-line text-lg font-bold text-pass hover:bg-wash">↗</a>
                  </li>
                ))}
              </ul>
              <GenrankLink href={genrankRegion(v.category.key, v.region.slug)} className="mt-1">{v.region.label} {v.category.label} 전체 순위 보기</GenrankLink>
            </section>
          )}
          <Share caseRef={caseRef} verdict={v} title={title} />
          <nav aria-label="이어서 보기" className="mt-6 grid gap-2">
            <Link href={questionPath(v.category.key, v.region.slug)} className="flex min-h-13 items-center rounded-lg bg-paper px-4 font-semibold hover:bg-wash">{shortRegion(v.region.label)} {v.category.label} 업체 모두 보기</Link>
            <Link href={brandPath(v.vendor)} className="flex min-h-13 items-center rounded-lg bg-paper px-4 font-semibold hover:bg-wash">{v.vendor.name}, 다른 지역에서는?</Link>
          </nav>
          <Link href="/check" className="mt-6 flex min-h-14 items-center justify-center rounded-lg border-2 border-ink text-lg font-bold hover:bg-paper">
            {sharedWeek ? "내 업체도 올려 보기" : "다른 기안 올리기"}
          </Link>
        </>
      )}
    </div>
  );
}

function summary(v: Verdict): string {
  const names = (s: Stamp) => v.checks.filter((c) => c.stamp === s).map((c) => `‘${c.question}’`).join(", ");
  if (v.outcome === "approved") return "네 가지 질문에 모두 답할 근거가 있습니다.";
  const parts = [
    names("reject") && `${names("reject")}에서 막힙니다.`,
    names("fix") && `${names("fix")}에는 근거를 더 챙겨야 합니다.`,
    names("none") && `${names("none")}에는 확인할 자료가 없습니다.`,
  ];
  return parts.filter(Boolean).join(" ");
}

/** 질문마다 그 숫자가 나온 GenRank 페이지 */
function sourceOf(c: Check, v: Verdict): { href: string; label: string } {
  const question = genrankQuestion(v.category.key, v.region.slug);
  const national = v.vendor.scope === "national";
  if (c.id === "region" || !national) return { href: question, label: `${v.region.label} 질문과 AI 답변 보기` };
  if (c.id === "sources") return { href: genrankBrand(v.vendor.slug, genrankCategory(v.category.key)), label: `${v.vendor.name} 인용 출처 보기` };
  return { href: genrankCategory(v.category.key), label: `${v.category.label} 전국 순위 보기` };
}

/** 전에 저장한 기안이면 지난 판정과 비교하고, 비교가 끝난 뒤 이번 판정으로 갱신한다. */
function Changed({ caseRef, verdict: v }: { caseRef: CaseRef; verdict: Verdict }) {
  const [before] = useState<SavedDraft | undefined>(() => findDraft(caseRef));
  useEffect(() => {
    if (before && before.week !== v.week) saveDraft({ ...before, week: v.week, outcome: v.outcome });
  }, [before, v]);
  if (!before || before.week === v.week) return null;
  const flipped = before.outcome !== v.outcome;
  return (
    <p role="status" className="mb-3 rounded-lg bg-ink px-4 py-3 font-semibold leading-6 text-white">
      {flipped
        ? `판정이 바뀌었습니다. ${weekName(before.week)}에는 ${OUTCOME_LABEL[before.outcome]}, 이번 주에는 ${OUTCOME_LABEL[v.outcome]}입니다.`
        : `새 측정 주에도 ${OUTCOME_LABEL[v.outcome]} 판정이 그대로입니다.`}
    </p>
  );
}

function Seal({ outcome, animate }: { outcome: Verdict["outcome"]; animate: boolean }) {
  return (
    <span className={`flex size-20 -rotate-8 items-center justify-center rounded-full border-4 border-seal seal-ink text-center font-serif font-extrabold leading-tight text-seal sm:size-24 ${outcome === "conditional" ? "text-lg sm:text-xl" : "text-2xl sm:text-3xl"} ${animate ? "animate-stamp" : ""}`}>
      {outcome === "conditional" ? <>조건부<br />승인</> : OUTCOME_LABEL[outcome]}
    </span>
  );
}

function QuestionRow({ check: c, source, answered, animate }: { check: Check; source: { href: string; label: string }; answered: boolean; animate: boolean }) {
  return (
    <li className={`border-b border-line px-4 py-5 sm:px-6 ${animate ? "animate-rise" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-serif text-xl font-extrabold leading-7">“{c.question}”</h2>
        {answered && (
          <span className={`shrink-0 rounded border-2 px-2 py-0.5 text-sm font-bold ${INK[c.stamp]} ${animate ? "animate-stamp" : ""}`}>{STAMP_LABEL[c.stamp]}</span>
        )}
      </div>
      {answered ? (
        <>
          <p className="mt-1 text-2xl font-extrabold leading-9 tracking-tight tabular-nums">{c.value}</p>
          <EvidenceView evidence={c.evidence} />
          <p className="mt-3 leading-7 text-sub">{c.answer}</p>
          {(c.stamp === "fix" || c.stamp === "reject") && <p className="mt-2 leading-7"><strong>보완하려면</strong> {TODO[c.id]}</p>}
          <GenrankLink href={source.href} className="mt-1">{source.label}</GenrankLink>
        </>
      ) : (
        <p className="mt-2 text-sub">근거를 찾는 중입니다.</p>
      )}
    </li>
  );
}

function EvidenceView({ evidence: e }: { evidence: Evidence }) {
  if (e.kind === "ranks") {
    return (
      <ol className="mt-3 grid grid-cols-4 gap-px bg-line text-center">
        {e.ranks.map((r, i) => (
          <li key={e.weeks[i] ?? i} className="bg-wash py-2">
            <span className="block text-sm tabular-nums text-sub">{e.weeks[i]?.slice(5).replace("-", "/")}</span>
            <span className="font-bold tabular-nums">{r ? `${r}위` : "순위 밖"}</span>
          </li>
        ))}
      </ol>
    );
  }
  if (e.kind === "ais") {
    return (
      <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-3">
        {e.items.map((s) => (
          <li key={s.id} className={`flex items-center gap-2 text-sm ${s.on ? "font-semibold" : "text-sub"}`}>
            <span aria-hidden className={`size-3 shrink-0 rounded-full border-2 ${s.on ? "border-ink bg-ink" : "border-[#8b95a1]"}`} />
            {s.name}<span className="sr-only">{s.on ? "해당" : "해당 없음"}</span>
          </li>
        ))}
      </ul>
    );
  }
  if (e.kind === "sources") {
    return (
      <ul className="mt-3 grid gap-1.5 text-sm">
        {e.top.map((s) => (
          <li key={s.domain} className="grid grid-cols-[minmax(0,9rem)_1fr_2.5rem] items-center gap-2">
            <span className="truncate">{s.domain}</span>
            <span aria-hidden className="h-2.5 bg-wash"><span className="block h-full bg-ink" style={{ width: `${s.share * 100}%` }} /></span>
            <span className="text-right tabular-nums">{Math.round(s.share * 100)}%</span>
          </li>
        ))}
        {e.rest > 0 && <li className="text-sub">그 밖에 {e.rest}곳</li>}
      </ul>
    );
  }
  if (e.kind === "repeat") {
    return <span aria-hidden className="mt-3 block h-2.5 bg-wash"><span className="block h-full bg-ink" style={{ width: `${(e.said / e.asked) * 100}%` }} /></span>;
  }
  return null;
}
