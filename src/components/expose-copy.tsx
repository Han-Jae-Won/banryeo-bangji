"use client";

import { Notice, useCopy } from "./use-copy";

/** 카톡·슬랙에 바로 붙여 넣을 한 줄 요약과 /expose 링크를 복사한다. */
export function ExposeCopy({ text }: { text: string }) {
  const { notice, copy } = useCopy();
  return (
    <>
      <button
        type="button"
        onClick={() => void copy(`${text}\n${location.origin}/expose`, "한 줄 요약과 링크를 복사했습니다. 카톡·슬랙에 붙여 넣어 보세요.")}
        className="min-h-12 rounded-lg bg-folder px-4 font-bold text-white hover:opacity-90"
      >
        한 줄 요약 복사
      </button>
      <Notice text={notice} />
    </>
  );
}
