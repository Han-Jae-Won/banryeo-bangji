import { describe, expect, it } from "vitest";
import { snapshotAnswers } from "@/lib/genrank/load";
import { countPapers } from "@/lib/papers";
import { bundle, compareMemo, pickOf, type BoxQuote } from "@/lib/quote-box";
import { itemOf } from "@/lib/quotes/items";
import { catalog } from "@/lib/genrank/load";

const q = (id: string, total: number, qty = 30, region = "busan"): BoxQuote => ({ id, item: "move-in-cleaning", region, name: id, total, qty, week: "2026-12-20", call: "approve" });

describe("비교견적함", () => {
  it("같은 일과 지역끼리 묶고, 평수가 달라도 단가가 낮은 순서로 놓는다", () => {
    const [seoul, busan] = bundle([q("가", 480_000), q("나", 390_000), q("다", 300_000, 20), q("라", 400_000, 30, "seoul-mapo")]);
    expect(seoul.quotes.map((x) => x.id)).toEqual(["라"]);
    expect(busan.quotes.map((x) => x.id)).toEqual(["나", "다", "가"]);
  });
  it("너무 싼 견적은 고르지 않는다", () => {
    expect(pickOf([{ call: "cheap" as const }, { call: "approve" as const, n: 1 }])).toEqual({ call: "approve", n: 1 });
    expect(pickOf([{ call: "pricey" as const }])).toBeNull();
  });
  it("결재 문서에 붙일 표를 만든다", () => {
    const text = compareMemo(itemOf("move-in-cleaning")!, "부산", [{ quote: q("나", 390_000), call: "approve" }, { quote: q("가", 480_000), call: "pricey" }], "평당 1만 2,000원~1만 4,000원", "2026-12-20");
    expect(text).toContain("1. 나: 39만 원 (평당 1만 3,000원), 승인");
    expect(text).toContain("가장 낮은 나 견적을 올립니다");
  });
});

describe("번호와 금액을 다 적은 답변", () => {
  it("지역 질문 56개의 답변을 AI마다 빠짐없이 센다", () => {
    const rows = countPapers(catalog.categories.flatMap((c) => snapshotAnswers(c.key).papers));
    expect(rows.map((r) => r.total)).toEqual([56, 56, 56, 56, 56, 56]);
    expect(rows.reduce((n, r) => n + r.both.length, 0)).toBe(38);
    expect(rows.filter((r) => r.phone === 0)).toHaveLength(3);
  });
});
