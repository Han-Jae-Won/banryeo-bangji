"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { OUTCOME_LABEL, resultPath, weekName } from "@/lib/labels";
import { noDrafts, readDrafts, removeDraft, subscribeDrafts } from "@/lib/saved";

/** 결재가 나기 전에 다시 확인할 기안. 이 브라우저에만 저장한다. */
export function SavedDrafts() {
  const drafts = useSyncExternalStore(subscribeDrafts, readDrafts, noDrafts);
  if (drafts.length === 0) return null;
  return (
    <div className="mb-6 mt-5">
      <h2 className="font-serif text-xl font-extrabold">결재 기다리는 기안</h2>
      <p className="mt-1 text-sm leading-6 text-sub">측정은 매주 일요일에 새로 합니다. 다시 열면 지난 판정이 뒤집혔는지 알려 드립니다.</p>
      <ul className="mt-3 grid gap-2">
        {drafts.map((d) => (
          <li key={`${d.category}${d.region}${d.vendor}`} className="flex items-stretch rounded-lg bg-paper">
            <Link href={resultPath(d)} className="flex min-h-16 min-w-0 flex-1 flex-col justify-center rounded-lg px-4 py-3 hover:bg-wash">
              <span className="font-semibold">{d.title}</span>
              <span className="text-sm text-sub">{weekName(d.week)} 판정: {OUTCOME_LABEL[d.outcome]}</span>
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
