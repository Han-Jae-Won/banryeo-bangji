"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { replyPath, type CaseRef } from "@/lib/labels";
import { answered, replySheets, sheetId } from "@/lib/reply/sheet";
import { QUESTIONS } from "@/lib/verdict/questions";

const RESULT = { approved: "승인받음", rejected: "반려됨" } as const;

/** 첫 화면: 쓰던 답변을 이어 쓴다. 이 브라우저에만 있다. */
export function ReplyList() {
  const sheets = useSyncExternalStore(replySheets.subscribe, replySheets.read, replySheets.none);
  const [asking, setAsking] = useState("");
  if (sheets.length === 0) return null;
  return (
    <section className="mb-6 mt-5">
      <h2 className="font-serif text-xl font-extrabold">부장님께 드릴 답</h2>
      <ul className="mt-3 grid gap-2">
        {[...sheets].reverse().map((s) => (
          <li key={s.id} className="flex items-stretch rounded-lg bg-paper">
            <Link href={replyPath(s)} className="flex min-h-16 min-w-0 flex-1 flex-col justify-center rounded-lg px-4 py-3 hover:bg-wash">
              <span className="font-semibold">{s.title}</span>
              <span className="text-sm text-sub">{s.result.outcome ? `${RESULT[s.result.outcome]}${s.result.reason.trim() && `: ${s.result.reason.trim()}`}` : `질문 ${QUESTIONS.length}개 중 ${answered(s)}개에 답함, 이어서 쓰기`}</span>
            </Link>
            {/* 직접 쓴 글이라 한 번 더 묻는다. */}
            <button type="button" onClick={() => (asking === s.id ? replySheets.remove(s.id) : setAsking(s.id))} onBlur={() => setAsking("")} aria-label={`${s.title} 답 ${asking === s.id ? "정말 지우기" : "지우기"}`}
              className={`min-w-16 rounded-lg px-2 text-sm hover:bg-wash ${asking === s.id ? "font-bold text-seal" : "text-sub"}`}>{asking === s.id ? "정말 지우기" : "지우기"}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 사전 점검 결과 아래: 답 쓰기로 넘어가는 자리 */
export function ReplyEntry({ caseRef }: { caseRef: CaseRef }) {
  const sheets = useSyncExternalStore(replySheets.subscribe, replySheets.read, replySheets.none);
  const mine = sheets.find((s) => s.id === sheetId(caseRef));
  return (
    <section className="mt-6 bg-paper px-4 py-5 sm:px-6">
      <h2 className="font-serif text-2xl font-extrabold leading-tight">부장님이 이 네 가지를 물으시면?</h2>
      <p className="mt-2 leading-7">위 근거를 내 말로 옮겨 두면 메일이나 결재 문서에 바로 붙일 수 있습니다. 원하는 결정과 기한까지 한 줄로 정리합니다.</p>
      <Link href={replyPath(caseRef)} className="mt-4 flex min-h-14 items-center justify-center rounded-lg bg-ink px-3 text-center text-lg font-bold text-white hover:bg-[#333d4b]">
        {mine ? `쓰던 답 이어서 쓰기 (${QUESTIONS.length}개 중 ${answered(mine)}개)` : "부장님께 드릴 답 쓰기"}
      </Link>
    </section>
  );
}
