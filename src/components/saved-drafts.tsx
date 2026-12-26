"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { failureOf, fetchJson, HttpError, type LoadFailure } from "@/lib/fetch-json";
import { OUTCOME_LABEL, resultPath, weekName } from "@/lib/labels";
import { noDrafts, readDrafts, removeDraft, subscribeDrafts, type SavedDraft } from "@/lib/saved";
import type { Outcome, Verdict } from "@/lib/verdict/types";
import { StateNotice } from "./state-notice";

type Fresh = { week: string; outcome: Outcome } | "gone";
const idOf = (d: SavedDraft) => `${d.category}/${d.region}/${d.vendor}`;

function Now({ draft: d, now }: { draft: SavedDraft; now?: Fresh }) {
  if (now === "gone") return <span className="text-sm font-bold text-seal">이번 주 AI 답변에서 사라졌습니다</span>;
  if (now && now.week !== d.week && now.outcome !== d.outcome) {
    return <span className="text-sm font-bold text-seal">판정이 바뀌었습니다: {OUTCOME_LABEL[d.outcome]}에서 {OUTCOME_LABEL[now.outcome]}</span>;
  }
  return <span className="text-sm text-sub">{now && now.week !== d.week ? `새 측정 주에도 그대로 ${OUTCOME_LABEL[d.outcome]}` : `${weekName(d.week)} 판정: ${OUTCOME_LABEL[d.outcome]}`}</span>;
}

/** 결재가 나기 전에 다시 확인할 기안. 이 브라우저에만 저장한다. */
export function SavedDrafts() {
  const drafts = useSyncExternalStore(subscribeDrafts, readDrafts, noDrafts);
  const [fresh, setFresh] = useState<Record<string, Fresh>>({});
  const [failed, setFailed] = useState<LoadFailure | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    for (const d of drafts) {
      fetchJson<{ verdict: Verdict }>(`/api/verdict?${new URLSearchParams({ category: d.category, region: d.region, vendor: d.vendor })}`)
        .then(({ verdict }): Fresh => ({ week: verdict.week, outcome: verdict.outcome }))
        .catch((e): Fresh => { if (e instanceof HttpError && e.status === 404) return "gone"; throw e; })
        .then((now) => { if (live) setFresh((all) => ({ ...all, [idOf(d)]: now })); })
        // 새 판정을 못 받으면 저장한 판정을 그대로 두고 이유를 알린다.
        .catch((e) => { if (live) setFailed(failureOf(e)); });
    }
    return () => { live = false; };
  }, [drafts, attempt]);
  if (drafts.length === 0) return null;
  return (
    <div className="mb-6 mt-5">
      <h2 className="font-serif text-xl font-extrabold">결재 기다리는 기안</h2>
      <p className="mt-1 text-sm leading-6 text-sub">측정은 매주 일요일에 새로 합니다. 판정이 바뀌면 여기에 표시합니다.</p>
      {failed && <div className="mt-3 bg-paper p-4"><StateNotice state={failed} onRetry={() => { setFailed(null); setAttempt((n) => n + 1); }} /></div>}
      <ul className="mt-3 grid gap-2">
        {drafts.map((d) => (
          <li key={`${d.category}${d.region}${d.vendor}`} className="flex items-stretch rounded-lg bg-paper">
            <Link href={resultPath(d)} className="flex min-h-16 min-w-0 flex-1 flex-col justify-center rounded-lg px-4 py-3 hover:bg-wash">
              <span className="font-semibold">{d.title}</span>
              <Now draft={d} now={fresh[idOf(d)]} />
            </Link>
            <button type="button" onClick={() => removeDraft(d)} aria-label={`${d.title} 기안 지우기`} className="min-w-14 rounded-lg text-sm text-sub hover:bg-wash">
              지우기
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
