import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {} }));

import { snapshotBoard } from "@/lib/board";
import { asksFor } from "@/lib/quotes/asks";
import { itemOf } from "@/lib/quotes/items";
import { markLetter, readLetter } from "@/lib/quotes/letter";
import { readQuotes, type Quote } from "@/lib/quotes/quotes";
import { rulesFor } from "@/lib/quotes/rules";
import { sameElsewhere } from "@/lib/quotes/same";
import { LETTERS } from "@/lib/quotes/samples";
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

it("빨간펜이 짚은 말마다 물어볼 문장이 하나씩 붙고, 공식 기준이 있으면 그 기준에 맞춘다", () => {
  const text = LETTERS[1];
  const letter = readLetter(text, { 부산: "busan" });
  const marks = markLetter(text, letter, itemOf("moving-5t")!, null, null, []);
  const asks = asksFor(text, marks, rulesFor(text, "moving-5t", letter.total!));
  expect(asks.map((a) => a.words)).toEqual(["선금 30% 입금", "사다리차 별도", "현장 짐 많으면 추가될 수 있어요", "현금가입니다"]);
  expect(asks[0].ask).toContain("운임의 10%");
  expect(asks[1].ask).toContain("‘사다리차 별도’ 부분은 금액이 얼마인지");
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
