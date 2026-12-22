import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {} }));

import { findBrand } from "@/lib/brands";
import { catalog, categoryFromLeaf, snapshotEditions, snapshotHome } from "@/lib/genrank/load";
import { brandPath, leafOf, nextMeasure, parseSign, questionPath, resultPath } from "@/lib/labels";
import { sortLocal } from "@/lib/local";
import { findMoves } from "@/lib/moves";

const data = snapshotEditions();

describe("고유 주소", () => {
  it("업종마다 주소가 겹치지 않고 다시 업종으로 돌아온다", () => {
    expect(new Set(catalog.categories.map((c) => leafOf(c.key))).size).toBe(catalog.categories.length);
    for (const c of catalog.categories) expect(categoryFromLeaf(leafOf(c.key))?.key).toBe(c.key);
  });

  it("한글 slug를 인코딩하고 결재 상태를 덧붙인다", () => {
    const ref = { category: "services-home-pest-control", region: "busan", vendor: "세스코" };
    expect(questionPath(ref.category, ref.region)).toBe("/c/pest-control/busan");
    expect(decodeURIComponent(resultPath(ref, { week: "2026-12-20", sign: "reject-region" }))).toBe("/c/pest-control/busan/세스코?w=2026-12-20&sign=reject-region");
    expect(brandPath({ id: "x", slug: null })).toBe("/b/x");
  });

  it("모르는 결재 값은 버린다", () => {
    expect(parseSign("approve")).toBe("approve");
    expect(parseSign("reject-money")).toBeNull();
  });
});

describe("브랜드 페이지", () => {
  it("전국 업체는 업종의 모든 지역을 보여 준다", () => {
    const e = data.editions[0];
    const v = e.category.vendors[0];
    const brand = findBrand(data, v.slug ?? v.id)!;
    expect(brand.rows.filter((r) => r.category === e.category.category)).toHaveLength(e.regions.length);
    expect(findBrand(data, v.id)).toEqual(brand);
  });
  it("없는 업체는 null", () => expect(findBrand(data, "없는-업체")).toBeNull());
});

describe("질문 페이지", () => {
  it("업체를 지역 근거에 따라 빠짐없이, 겹치지 않게 나눈다", () => {
    for (const { category, regions } of data.editions) for (const r of regions) {
      const { ready, weak, absent } = sortLocal(category, r);
      const ids = [...ready, ...weak, ...absent].map((v) => v.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ready.every((v) => v.aiCount >= 3)).toBe(true);
      expect(absent.every((v) => v.said === 0 && v.rank! <= 5)).toBe(true);
    }
  });
});

describe("매주 바뀌는 것", () => {
  it("순위가 달라진 업체만 업종마다 하나씩 고른다", () => {
    const moves = findMoves(data.editions.map((e) => e.category));
    expect(moves.length).toBeGreaterThan(0);
    expect(moves.every((m) => m.from !== m.to)).toBe(true);
    expect(new Set(moves.map((m) => m.category)).size).toBe(moves.length);
    expect(snapshotHome().moves).toEqual(moves);
  });
  it("다음 측정일은 이레 뒤", () => expect(nextMeasure("2026-12-27")).toBe("1월 3일 일요일"));
});

describe("달력 일정", () => {
  it("다음 측정 뒤 월요일에 같은 기안으로 돌아오는 일정을 만든다", async () => {
    vi.stubEnv("GENRANK_API_KEY", "");
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { GET } = await import("@/app/api/calendar/route");
    const { NextRequest } = await import("next/server");
    const ask = (v: string) => GET(new NextRequest(`http://x/api/calendar?${new URLSearchParams({ c: "services-home-pest-control", r: "busan", v })}`));
    const ics = await (await ask("세스코")).text();
    expect(ics).toContain("DTSTART:20261228T000000Z");
    expect(ics.split("\r\n").every((l) => Buffer.byteLength(l) <= 75)).toBe(true);
    expect(ics.replaceAll("\r\n ", "")).toContain("SUMMARY:세스코 기안 다시 확인");
    expect((await ask("없는 업체")).status).toBe(404);
  });
});
