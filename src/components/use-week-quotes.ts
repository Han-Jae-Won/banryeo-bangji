"use client";

import { useEffect, useState } from "react";
import type { ItemQuotes } from "@/lib/quotes/load";

/** 저장해 둔 견적과 계약을 다시 판정할 이번 주 값. 받지 못한 종류는 비워 둔다. */
export function useWeekQuotes(slugs: string[]): Record<string, ItemQuotes> {
  const [now, setNow] = useState<Record<string, ItemQuotes>>({});
  const items = [...new Set(slugs)].sort().join();
  useEffect(() => {
    let live = true;
    for (const slug of items.split(",").filter(Boolean)) {
      fetch(`/api/quotes?item=${slug}`).then((r) => (r.ok ? (r.json() as Promise<ItemQuotes>) : null))
        .then((d) => { if (live && d) setNow((all) => ({ ...all, [slug]: d })); })
        .catch(() => { /* 새 값을 못 받아도 저장한 내용은 보여 준다 */ });
    }
    return () => { live = false; };
  }, [items]);
  return now;
}
