"use client";

import { useState } from "react";

/** 복사하고, 됐는지 막혔는지 화면 아래에 알려 준다. */
export function useCopy() {
  const [notice, setNotice] = useState("");
  async function copy(value: string, done: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(done);
    } catch {
      setNotice("복사가 막혀 있습니다. 글을 길게 눌러 직접 복사해 주세요.");
    }
  }
  return { notice, setNotice, copy };
}

export function Notice({ text }: { text: string }) {
  return <p role="status" className={text ? "sticky bottom-4 z-20 mt-4 rounded-lg bg-ink px-4 py-3 text-center font-semibold text-white" : "sr-only"}>{text}</p>;
}
