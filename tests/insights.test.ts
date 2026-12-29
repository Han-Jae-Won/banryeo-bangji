import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {} }));

import { readAnswers } from "@/lib/answers/extract";
import { snapshotAnswers } from "@/lib/genrank/load";
import { binsOf, insightOf } from "@/lib/insights/calculate";
import { ITEMS } from "@/lib/quotes/items";
import { mid, readQuotes, type Quote } from "@/lib/quotes/quotes";
import { measuredDay, sourcesOf } from "@/lib/quotes/sources";

const q = (n: number, o: Partial<Quote> = {}): Quote => ({ item: "moving-5t", model: "a", question: `q${n}`, region: null, text: `5톤 ${n}`, low: n, high: n, from: false, ...o });

describe("데이터 인사이트", () => {
  it("값이 3개보다 적으면 계산하지 않는다", () => expect(insightOf([q(1e6), q(2e6)], "moving-5t")).toBeNull());
  it("퍼진 정도는 가운데 절반의 폭을 가운데 값으로 나눈다", () => {
    const d = insightOf([1e6, 1.1e6, 1.2e6, 1.3e6, 1.4e6].map((n) => q(n)), "moving-5t")!;
    expect(d).toMatchObject({ sampleCount: 5, q25: 1.1e6, median: 1.2e6, q75: 1.3e6, spread: "낮음" });
    expect(d.spreadRate).toBeCloseTo(16.67, 1);
  });
  it("값이 3개 이상인 지역만 견준다", () => {
    const d = insightOf([q(1e6), q(1e6 + 1), q(1e6 + 2), ...[2e6, 2e6 + 1, 2e6 + 2].map((n) => q(n, { region: "busan" })), q(9e5, { region: "daegu" })], "moving-5t")!;
    expect(d.regions.map((r) => [r.region, r.count])).toEqual([["busan", 3]]);
    expect(d.regions[0].rate).toBeGreaterThan(0);
  });
  it("같은 질문에 다른 AI가 말한 값끼리만 맞는지 본다", () => {
    const same = { question: "x" };
    const d = insightOf([q(1e6, same), q(1.1e6, { ...same, model: "b" }), q(1e6, { question: "y" }), q(2e6, { question: "y", model: "b" }), q(3e6)], "moving-5t")!;
    expect(d.agreement).toEqual({ compared: 2, agreed: 1 });
  });
  it("한 문장에 값이 둘이어도 조건은 한 번 센다", () => {
    const text = "5톤 100만 원, 150만 원, 사다리차 별도";
    const d = insightOf([q(1e6, { question: "x", text }), q(1.5e6, { question: "x", text }), q(1.2e6)], "moving-5t")!;
    expect(d.conditions.find((c) => c.id === "ladder")).toMatchObject({ total: 2, said: [{ low: 1e6 }] });
  });
  it.each(ITEMS.map((i) => i.slug))("%s: 저장본의 값이 분포에서 하나도 빠지지 않는다", (slug) => {
    const quotes = snapshotAnswers(ITEMS.find((i) => i.slug === slug)!.category).quotes.filter((x) => x.item === slug);
    const d = insightOf(quotes, slug)!;
    expect(d.bins.length).toBeLessThanOrEqual(6);
    expect(d.bins.reduce((n, b) => n + b.count, 0)).toBe(d.sampleCount);
    for (const b of d.bins) expect(quotes.filter((x) => mid(x) >= b.low && mid(x) < b.high)).toHaveLength(b.count);
  });
  it("값이 모두 같아도 칸을 만든다", () => expect(binsOf([5, 5, 5]).reduce((n, b) => n + b.count, 0)).toBe(3));
});

describe("값에서 원문까지", () => {
  const asked = (status: string) => [{
    question: { slug: "services-logistics-moving--busan", text: "부산 이삿짐센터 추천해 줘", status },
    responses: [{ model_id: "m", status: "ok", measured_at: "2026-12-26T19:22:40.367+00:00", response_text: "5톤 약 100만~170만 원", entities: [],
      citations: [{ domain: "a.kr", url: "https://a.kr/1" }, { domain: "a.kr", url: "https://a.kr/2" }, { domain: "b.kr", url: "http://b.kr/" }, { domain: "c.kr" }] }],
  }];
  const source = (status: string) => sourcesOf(readQuotes("services-logistics-moving", readAnswers(asked(status), () => "busan").prices), "2026-12-27")[0];
  it("질문, 측정 시각, 인용한 곳이 값과 함께 남는다", () => {
    expect(source("active")).toMatchObject({ asked: "부산 이삿짐센터 추천해 줘", url: "https://www.genrank.com/ko-kr/q/services-logistics-moving--busan", cites: [{ domain: "a.kr", url: "https://a.kr/1" }] });
    expect(measuredDay(source("active").measuredAt!)).toBe("2026-12-27");
  });
  it("사라진 질문이면 링크를 만들지 않는다", () => expect(source("retired").url).toBeNull());
  it("저장본의 모든 값에 AI에게 물은 말이 있다", () => {
    for (const c of new Set(ITEMS.map((i) => i.category))) for (const x of snapshotAnswers(c).quotes) expect(x.source!.asked, x.question).not.toBe("");
  });
});
