import { expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {} }));

import { changeOf } from "@/lib/changes";
import { nextMonday } from "@/lib/contracts";
import { snapshotAnswers } from "@/lib/genrank/load";
import type { BoxQuote } from "@/lib/quote-box";
import { marketOf } from "@/lib/quotes/quotes";

const { quotes } = snapshotAnswers("services-home-cleaning");
const m = marketOf(quotes, "move-in-cleaning", "busan")!;
const saved: BoxQuote = { id: "a", item: "move-in-cleaning", region: "busan", name: "가나클린", total: 480_000, qty: 30, week: "2026-12-20", call: "pricey", low: m.low, high: m.high };
const next = (rate: number) => ({ week: "2026-12-27", quotes: quotes.map((q) => ({ ...q, low: q.low * rate, high: q.high * rate })) });

test("같은 주이거나 값이 그대로면 달라진 것이 없다", () => {
  expect(changeOf(saved, { week: "2026-12-20", quotes })).toBeNull();
  expect(changeOf(saved, next(1))).toBeNull();
  expect(changeOf(saved, undefined)).toBeNull();
});
test("새 주에 도장이 바뀌면 앞뒤 도장과 범위를 알린다", () => {
  const c = changeOf(saved, next(1.2))!;
  expect([c.from, c.to]).toEqual(["pricey", "approve"]);
  expect(c.before).not.toBe(c.after);
});
test("도장은 같아도 범위가 움직이면 알린다", () => expect(changeOf(saved, next(0.9))).toMatchObject({ from: "pricey", to: "pricey" }));
test("범위를 적지 않은 예전 견적은 도장이 바뀐 때만 알린다", () => expect(changeOf({ ...saved, low: undefined, high: undefined }, next(0.9))).toBeNull());
test("알림은 오늘 뒤의 첫 월요일", () => {
  expect(["2026-12-23", "2026-12-27", "2026-12-28"].map(nextMonday)).toEqual(["2026-12-28", "2026-12-28", "2027-01-04"]);
});
