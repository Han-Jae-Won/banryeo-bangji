import { describe, expect, it } from "vitest";
import snapshotJson from "@/data/snapshot.json";
import { findGap, summarize } from "@/lib/gaps";
import type { CategoryEdition, RegionEdition } from "@/lib/genrank/types";
import { judge } from "@/lib/verdict/rules";

const snapshot = snapshotJson as unknown as { week: string; categories: CategoryEdition[]; regions: RegionEdition[] };
const pairs = snapshot.categories.map((c) => ({ c, rs: snapshot.regions.filter((r) => r.category === c.category) }));

describe("전국 1위와 지역 답변의 차이", () => {
  it("전국 1위를 기준으로 삼고 모든 지역을 센다", () => {
    for (const { c, rs } of pairs) {
      const gap = findGap(c.category, c.vendors, rs);
      expect(c.vendors.find((v) => v.id === gap.leader.id)!.ranks.at(-1)).toBe(1);
      expect(gap.regions).toHaveLength(rs.length);
    }
  });

  it("0번으로 센 지역은 결과 화면에서도 반려로 나온다", () => {
    for (const { c, rs } of pairs) {
      const gap = findGap(c.category, c.vendors, rs);
      gap.regions.forEach((r, i) => {
        const check = judge(c, rs[i], gap.leader.id, { category: "", region: "" })!.checks.find((x) => x.id === "region")!;
        if (r.said === 0) expect(check.stamp).toBe("reject");
        else expect(check.answer).not.toContain("언급한 AI가 없습니다");
      });
    }
  });

  it("답변이 없는 지역은 '나오지 않음'으로 세지 않는다", () => {
    const local = { id: "x", slug: null, name: "x", aiCount: 1, nationalTop: false };
    expect(summarize([{ category: "c", leader: { id: "a", slug: null, name: "a" }, regions: [
      { region: "r1", asked: 0, said: 0, aiCount: 0, local: null },
      { region: "r2", asked: 24, said: 0, aiCount: 0, local },
      { region: "r3", asked: 24, said: 2, aiCount: 2, local: { ...local, nationalTop: true } },
    ] }])).toEqual({ total: 2, absent: 1, unknown: 1 });
  });
});
