import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {} }));

import { snapshotBoard } from "@/lib/board";
import { readQuotes, type Quote } from "@/lib/quotes/quotes";
import { sameElsewhere } from "@/lib/quotes/same";
import { findAmounts } from "@/lib/answers/extract";

const quote = (region: string | null, low: number, high: number, model = "a/x"): Quote => ({ item: "moving-5t", model, question: `q--${region}`, region, text: "5톤", low, high, from: false });

describe("도시만 바꿔 물은 값", () => {
  it("같은 AI가 다른 도시에 같은 범위를 말한 것만 묶는다", () => {
    const { ranges, groups } = sameElsewhere([
      quote("busan", 1e6, 17e5), quote("gwangju", 1e6, 17e5), quote("gwangju", 1e6, 17e5), quote("daegu", 1e6, 17e5, "b/y"),
      quote("ulsan", 1e6, 1e6), quote("daejeon", 1e6, 1e6), quote(null, 1e6, 17e5),
    ]);
    expect(ranges).toBe(4);
    expect(groups.map((g) => g.said.map((q) => q.region))).toEqual([["busan", "gwangju"]]);
  });
  it("2.5톤과 7.5톤 값은 5톤 견적에 넣지 않는다", () => {
    const text = "2.5톤 약 60만~110만 원, 5톤 약 100만~170만 원, 7.5톤 약 180만 원";
    const out = readQuotes("services-logistics-moving", [{ model: "a/x", question: "q", region: null, text, amounts: findAmounts(text) }]);
    expect(out.filter((q) => q.item === "moving-5t").map((q) => [q.low, q.high])).toEqual([[1_000_000, 1_700_000]]);
  });
});

describe("지난 주에 통과한 가장 높은 값을 이번 주 값으로 다시 찍는다", () => {
  it("저장본만 있을 때는 견줄 주가 없어 뒤집힌 견적이 없다", () => {
    expect(snapshotBoard().rows.every((r) => r.flipped === null)).toBe(true);
  });
  it("저장본에도 도시만 바꿔 물은 같은 값이 있다", () => {
    const { ranges, groups } = snapshotBoard().same;
    expect(groups.length).toBeGreaterThan(0);
    expect(groups.every((g) => new Set(g.said.map((q) => q.region)).size === g.said.length && g.said.length > 1)).toBe(true);
    expect(ranges).toBeGreaterThan(groups.length);
  });
});
