import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {} }));

import { snapshotBoard } from "@/lib/board";
import { countTerms } from "@/lib/quotes/terms";
import type { Quote } from "@/lib/quotes/quotes";

const quote = (text: string) => ({ item: "moving-5t", model: "m", question: "q", region: null, text, low: 1, high: 1, from: false }) as Quote;
const counts = (text: string) => Object.fromEntries(countTerms([quote(text)]).map((t) => [t.id, t.said.length]));

describe("결재를 막는 말 세기", () => {
  it("부가세 별도는 추가 비용으로 세지 않는다", () => {
    expect(counts("평당 1만 원이며 부가세 별도입니다.")).toEqual({ deposit: 0, receipt: 0, vat: 1, extra: 0 });
    expect(counts("5톤 120만 원, 사다리차 별도, 선금 10%")).toEqual({ deposit: 1, receipt: 0, vat: 0, extra: 1 });
  });
  it("부가세는 부가세 이야기와 같은 수를 센다", () => {
    const b = snapshotBoard();
    const vat = b.terms.find((t) => t.id === "vat")!;
    expect(vat.said).toEqual(b.vat.said);
    expect(b.terms.every((t) => t.total === b.vat.total && t.rule.url.startsWith("https://"))).toBe(true);
  });
});
