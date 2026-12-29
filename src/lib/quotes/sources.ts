import type { Cite } from "../genrank/types.ts";
import { genrankAsked } from "../links.ts";
import type { Quote } from "./quotes.ts";

/** AI 답변 하나와, 거기서 뽑은 값들 */
export interface QuoteSource {
  /** 질문, AI, 측정 주를 이은 이름. API가 답변마다의 번호를 주지 않아 이 셋으로 가려낸다. */
  id: string;
  question: string;
  asked: string;
  model: string;
  region: string | null;
  /** 원문이 실린 질문 페이지. 확인할 수 없으면 null */
  url: string | null;
  measuredAt: string | null;
  cites: Cite[];
  quotes: Quote[];
}

/** 값을 답변마다 묶는다. 앞에 온 값의 순서를 지킨다. */
export function sourcesOf(quotes: Quote[], week: string): QuoteSource[] {
  const out = new Map<string, QuoteSource>();
  for (const q of quotes) {
    const id = `${q.question}/${q.model}/${week}`;
    const seen = out.get(id);
    if (seen) { seen.quotes.push(q); continue; }
    const s = q.source;
    out.set(id, { id, question: q.question, asked: s?.asked ?? "", model: q.model, region: q.region, url: s && !s.gone ? genrankAsked(q.question) : null, measuredAt: s?.measuredAt ?? null, cites: s?.cites ?? [], quotes: [q] });
  }
  return [...out.values()];
}

/** API의 측정 시각을 한국 날짜로 적는다. "2026-12-27" */
export const measuredDay = (iso: string) => new Date(Date.parse(iso) + 9 * 3_600_000).toISOString().slice(0, 10);
