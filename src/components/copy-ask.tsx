"use client";

import { useCopy } from "./use-copy";

/** 발견 하나에 붙는 다음 행동: 업체에 그대로 보낼 문장을 복사한다. */
export function CopyAsk({ text }: { text: string }) {
  const { notice, copy } = useCopy();
  return (
    <button type="button" onClick={() => copy(text, "복사했습니다. 업체 문자에 붙여 넣으세요.")} className="mt-1.5 flex min-h-12 w-full items-center justify-between gap-3 rounded-lg bg-wash px-3 py-2 text-left leading-6 hover:bg-desk">
      <span className="min-w-0"><span className="block text-sm text-sub">업체에 이렇게 물어보세요</span>{text}</span>
      <span role="status" className="shrink-0 text-sm font-bold text-pass">{notice ? (notice.startsWith("복사했") ? "복사됨" : "복사 막힘") : "복사"}</span>
    </button>
  );
}
