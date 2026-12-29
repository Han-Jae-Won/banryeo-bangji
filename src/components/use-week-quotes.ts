"use client";

import { useEffect, useState } from "react";
import { failureOf, fetchJson, type LoadFailure } from "@/lib/fetch-json";
import type { ItemQuotes } from "@/lib/quotes/load";

/** 저장해 둔 견적과 계약을 다시 판정할 이번 주 값. 받지 못했으면 이유와 다시 받는 함수를 준다. */
export function useWeekQuotes(slugs: string[]) {
  const [now, setNow] = useState<Record<string, ItemQuotes>>({});
  const [failed, setFailed] = useState<LoadFailure | null>(null);
  const [attempt, setAttempt] = useState(0);
  const items = [...new Set(slugs)].sort().join();
  useEffect(() => {
    const stop = new AbortController();
    for (const slug of items.split(",").filter(Boolean)) {
      fetchJson<ItemQuotes>(`/api/quotes?item=${slug}`, stop.signal)
        .then((d) => { if (!stop.signal.aborted) setNow((all) => ({ ...all, [slug]: d })); })
        .catch((e) => { if (!stop.signal.aborted) setFailed(failureOf(e)); });
    }
    return () => stop.abort();
  }, [items, attempt]);
  const waiting = !failed && items.split(",").some((slug) => slug && !now[slug]);
  return { now, failed, waiting, retry: () => { setFailed(null); setAttempt((n) => n + 1); } };
}
