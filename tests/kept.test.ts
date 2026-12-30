import { describe, expect, it } from "vitest";
import kept from "@/data/kept.json";
import { keptOf } from "@/lib/kept";
import type { Quote } from "@/lib/quotes/quotes";

const say = (low: number, high = low, extra: Partial<Quote> = {}): Quote => ({ item: "pest-once", model: "m", question: "q", region: null, text: "", low, high, from: false, ...extra });
const many = (n: number) => Array.from({ length: 10 }, (_, i) => say(n, n, { question: `q${i}` }));

describe("AI가 말한 값이 다음 주에도 그대로인지", () => {
  it("같은 AI, 같은 질문, 같은 금액일 때만 그대로로 센다", () => {
    const k = keptOf([say(50_000), say(60_000), say(70_000, 70_000, { model: "n" })], [say(50_000), say(60_000, 60_000, { question: "다른 질문" }), say(70_000)], "2026-12-20", "2026-12-27");
    expect([k.total, k.kept, k.both, k.same]).toEqual([3, 1, 1, 0]);
  });
  it("배관 추가금 같은 곁다리 값은 세지 않는다", () => {
    expect(keptOf([say(15_000, 15_000, { item: "pipe" })], [], "a", "b").total).toBe(0);
  });
  it("두 주 모두 범위로 말한 답변만 바뀐 예로 들고, 많이 달라진 것부터 놓는다", () => {
    const k = keptOf([say(50_000, 60_000), say(50_000, 60_000, { model: "n" }), say(50_000, 50_000, { model: "o" })], [say(50_000, 70_000), say(90_000, 99_000, { model: "n" }), say(90_000, 90_000, { model: "o" })], "a", "b");
    expect(k.turned.map((t) => t.model)).toEqual(["n", "m"]);
  });
  it("보통 범위가 내려가면 통과하던 금액이 반려로 바뀐다", () => {
    expect(keptOf(many(100_000), many(80_000), "a", "b").flips).toEqual([{ item: "pest-once", unit: 100_000, from: "approve", to: "pricey" }]);
  });
  it("값이 적으면 도장이 바뀐 예로 들지 않는다", () => {
    expect(keptOf(many(100_000).slice(1), many(80_000), "a", "b").flips).toEqual([]);
  });
  it("저장해 둔 결과는 합이 맞는다", () => {
    expect(kept.kept).toBeLessThan(kept.total);
    expect(kept.same).toBeLessThanOrEqual(kept.both);
    expect(kept.to > kept.from).toBe(true);
  });
});
