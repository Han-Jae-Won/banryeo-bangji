import { describe, expect, it } from "vitest";
import snapshotJson from "@/data/snapshot.json";
import type { CategoryEdition, RegionEdition } from "@/lib/genrank/types";
import { DISCLAIMER } from "@/lib/labels";
import { buildMemo } from "@/lib/verdict/memo";
import { questionOf } from "@/lib/verdict/questions";
import { judge } from "@/lib/verdict/rules";

const snapshot = snapshotJson as unknown as { week: string; categories: CategoryEdition[]; regions: RegionEdition[] };
const verdicts = snapshot.regions.flatMap((region) => {
  const category = snapshot.categories.find((c) => c.category === region.category)!;
  return category.vendors.slice(0, 10).map((v) => judge(category, region, v.id, { category: "업종", region: "지역" })!);
});

describe("선정 사유서", () => {
  it("어떤 판정이든 네 질문의 답과 측정 주, 출처, 한계를 모두 적는다", () => {
    for (const v of verdicts) {
      const memo = buildMemo(v);
      for (const c of v.checks) expect(memo).toContain(c.answer);
      expect(memo).toContain(v.week);
      expect(memo).toContain("출처: GenRank.com");
      expect(memo).toContain("반려방지 자체 계산");
      expect(memo).toContain(DISCLAIMER);
    }
  });

  it("통과하지 못한 질문은 보완할 일로 남긴다", () => {
    const weak = verdicts.filter((v) => v.outcome !== "approved");
    expect(weak.length).toBeGreaterThan(0);
    for (const v of weak) {
      for (const c of v.checks.filter((c) => c.stamp !== "pass")) expect(buildMemo(v)).toContain(questionOf(c.id).todo);
    }
  });

  it("한글 도메인을 xn-- 표기로 내보내지 않는다", () => {
    for (const v of verdicts) expect(buildMemo(v)).not.toContain("xn--");
  });
});
