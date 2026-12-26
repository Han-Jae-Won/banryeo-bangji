import { describe, expect, it } from "vitest";
import catalog from "@/data/catalog.json";
import snapshotJson from "@/data/snapshot.json";
import { buildDrafts, decodeStamps, encodeStamps, gradeBoss, pickSet, SET_SIZE } from "@/game/boss";
import type { CategoryEdition, RegionEdition } from "@/lib/genrank/types";
import { judge } from "@/lib/verdict/rules";

const snapshot = snapshotJson as unknown as { week: string; categories: CategoryEdition[]; regions: RegionEdition[] };
const regionsOf = (key: string) => snapshot.regions.filter((r) => r.category === key);
const pool = snapshot.categories.flatMap((c) => buildDrafts(c, regionsOf(c.category), {
  category: catalog.categories.find((x) => x.key === c.category)!.label,
  region: (slug) => (catalog.regions as Record<string, string>)[slug],
}));
const numbers = Array.from({ length: 99 }, (_, i) => i + 1);

describe("부장 체험 기안", () => {
  it("정답이 결과 화면의 지역 질문 도장과 어긋나지 않는다", () => {
    for (const d of pool) {
      const c = snapshot.categories.find((x) => x.category === d.category.key)!;
      const r = regionsOf(d.category.key).find((x) => x.region === d.region.slug)!;
      const check = judge(c, r, d.vendor.id, { category: "", region: "" })!.checks.find((x) => x.id === "region")!;
      expect(check.stamp === "pass", `${d.vendor.name} ${d.region.slug}`).toBe(d.answer === "approve");
    }
  });

  it("어느 번호든 서로 다른 기안 5건이고 승인과 반려가 모두 있다", () => {
    for (const no of numbers) {
      const set = pickSet(pool, snapshot.week, no);
      expect(set).toHaveLength(SET_SIZE);
      expect(new Set(set.map((d) => d.vendor.id + d.region.slug)).size).toBe(SET_SIZE);
      const approvals = set.filter((d) => d.answer === "approve").length;
      expect(approvals).toBeGreaterThanOrEqual(2);
      expect(approvals).toBeLessThanOrEqual(3);
    }
  });

  it("같은 주와 번호면 후보 순서가 달라도 같은 세트가 나온다", () => {
    expect(pickSet([...pool].reverse(), snapshot.week, 7)).toEqual(pickSet(pool, snapshot.week, 7));
    expect(pickSet(pool, "2026-12-27", 1)).not.toEqual(pickSet(pool, snapshot.week, 1));
  });

  it("도장 기록을 주소에 담았다가 그대로 되살리고, 틀린 값은 거절한다", () => {
    const stamps = ["approve", "reject", "reject", "approve", "approve"] as const;
    expect(decodeStamps(encodeStamps([...stamps]))).toEqual(stamps);
    for (const bad of ["", "AR", "ARXAA", "ARRAAA"]) expect(decodeStamps(bad)).toBeNull();
  });

  it("틀린 방향에 따라 부장 유형이 달라진다", () => {
    const set = pickSet(pool, snapshot.week, 1);
    expect(gradeBoss(set, set.map((d) => d.answer)).title).toBe("결재의 달인");
    expect(gradeBoss(set, set.map(() => "approve" as const)).title).toBe("프리패스 부장");
    expect(gradeBoss(set, set.map(() => "reject" as const)).title).toBe("일단 반려 부장");
  });
});
