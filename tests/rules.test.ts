import { describe, expect, it } from "vitest";
import snapshotJson from "@/data/snapshot.json";
import type { CategoryEdition, RegionEdition } from "@/lib/genrank/types";
import { agreementCheck, decide, judge, regionCheck, sourcesCheck, trendCheck } from "@/lib/verdict/rules";

const snapshot = snapshotJson as unknown as { week: string; categories: CategoryEdition[]; regions: RegionEdition[] };
const labels = { category: "업종", region: "지역" };
const src = (counts: number[]) => counts.map((answers, i) => ({ domain: `d${i}.kr`, type: "other" as const, answers }));

describe("순위 안정성", () => {
  it.each([
    [[1, 1, 1, 1], "pass"],
    [[3, 5, 4, 4], "pass"],
    [[3, 6, 4, 4], "fix"],
    [[null, 6, 4, 4], "fix"],
    [[9, 14, 10, 10], "fix"],
    [[8, 14, 10, 10], "reject"],
    [[null, null, 4, 4], "reject"],
    [[null, null, null, null], "none"],
  ] as const)("%j → %s", (ranks, stamp) => expect(trendCheck([...ranks]).stamp).toBe(stamp));
});

describe("AI 합의도", () => {
  const edition = (mentions: number[][]): CategoryEdition => ({
    category: "c", week: "w", weeks: [], trials: [],
    surfaces: mentions[0].map((_, i) => ({ id: `s${i}`, name: `AI${i}` })),
    vendors: mentions.map((m, i) => ({ id: `v${i}`, slug: null, name: `업체${i}`, ranks: [], mentions: m, sources: [] })),
  });
  it("동률이면 배열 순서와 상관없이 같은 판정을 받는다", () => {
    const e = edition(Array.from({ length: 7 }, () => [2, 2, 2, 2]));
    expect(e.vendors.map((v) => agreementCheck(e, v).stamp)).toEqual(Array(7).fill("pass"));
  });
  it("한 번도 언급하지 않은 AI는 세지 않는다", () => {
    const e = edition([[0, 0, 0, 1]]);
    expect(agreementCheck(e, e.vendors[0])).toMatchObject({ stamp: "reject", value: "AI 4곳 중 1곳" });
  });
});

describe("지역 일치도", () => {
  const e: RegionEdition = {
    category: "c", region: "r", week: "w", question: "부산 업체 추천", trials: [],
    surfaces: [0, 1, 2, 3].map((i) => ({ id: `s${i}`, name: `AI${i}` })), vendors: [],
  };
  it.each([[[1, 1, 1, 0], "pass"], [[0, 0, 3, 0], "fix"], [null, "reject"]] as const)("%j → %s", (m, stamp) =>
    expect(regionCheck(e, "부산", m ? [...m] : null).stamp).toBe(stamp));
});

describe("출처 분산도", () => {
  const limits = { pass: 5, reject: 3 };
  it.each([
    [[1, 1, 1, 1, 1], "pass"],
    [[3, 2, 2, 2, 2], "fix"],
    [[9, 1, 1, 1, 1], "reject"],
    [[1, 1], "reject"],
    [[], "none"],
  ] as const)("%j → %s", (counts, stamp) => expect(sourcesCheck(src([...counts]), limits).stamp).toBe(stamp));
});

describe("최종 판정", () => {
  it.each([
    [["pass", "pass", "pass", "pass"], "approved"],
    [["pass", "pass", "pass", "none"], "conditional"],
    [["pass", "pass", "pass", "reject"], "conditional"],
    [["pass", "pass", "reject", "reject"], "rejected"],
  ] as const)("%j → %s", (stamps, outcome) => expect(decide([...stamps])).toBe(outcome));
});

describe("실제 스냅샷", () => {
  it("모든 업종·지역·업체가 판정되고 대안에는 후보보다 많이 언급된 다른 업체만 나온다", () => {
    let count = 0;
    for (const region of snapshot.regions) {
      const category = snapshot.categories.find((c) => c.category === region.category)!;
      for (const { id } of [...category.vendors, ...region.vendors]) {
        const v = judge(category, region, id, labels)!;
        expect(v.checks.map((c) => c.id)).toEqual(["trend", "agreement", "region", "sources"]);
        expect(v.week).toBe(snapshot.week);
        const mine = Number(v.checks[2].value.match(/중 (\d)곳/)![1]);
        for (const a of v.alternatives) {
          expect(a.id).not.toBe(v.vendor.id);
          expect(a.aiCount).toBeGreaterThan(mine);
        }
        count++;
      }
    }
    expect(count).toBeGreaterThan(1000);
  });
  it("없는 업체는 null, 다른 주의 자료를 섞으면 오류", () => {
    const [region] = snapshot.regions;
    const category = snapshot.categories.find((c) => c.category === region.category)!;
    expect(judge(category, region, "없음", labels)).toBeNull();
    expect(() => judge({ ...category, week: "2026-12-13" }, region, category.vendors[0].id, labels)).toThrow();
  });
});
