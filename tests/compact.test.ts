import { describe, expect, it } from "vitest";
import { compactCategory, compactSources, compactRegion, EditionMismatch, isBranchName } from "@/lib/genrank/compact";

const W = ["2026-11-29", "2026-12-06", "2026-12-13", "2026-12-20"];
const history = {
  weeks: W.map((week_start) => ({ week_start })),
  entities: [{ id: "a", name: "세스코", current_rank: 1 }],
  points: [{ week_start: W[3], entity_id: "a", rank: 1 }, { week_start: W[1], entity_id: "a", rank: 2 }],
};
const matrix = {
  window: { to_week: W[3] },
  surfaces: [{ model_id: "m1", name: "AI1", role: "scored" }, { model_id: "m2", name: "AI2", role: "observed" }],
  rows: [{ id: "a", slug: "세스코", name: "세스코", rank: 1, cells: [{ model_id: "m1", trials: 32, mentions: 9 }, { model_id: "m2", trials: 32, mentions: 1 }] }],
};
const graph = {
  window: { to_week: W[3] },
  sources: { domains: [{ domain: "x.kr", type: "media" }], links: [{ domain: "x.kr", entity_id: "a", answers: 3 }] },
};
const question = {
  question: { slug: "c--busan", text: "부산 방역 추천" }, week_start: W[3],
  models: [{ model_id: "m1", name: "AI1" }],
  responses: [{
    model_id: "m1", status: "ok", entities: [{ id: "b" }],
    citations: [{ domain: "x.kr", type: "media" }, { domain: "x.kr", type: "media" }, { domain: "y.kr", type: null }],
  }],
  cells_4w: { to_week: W[3], cells: [
    { model_id: "m1", entity_id: "b", trials: 4, mentions: 2 },
    { model_id: "retired", entity_id: "b", trials: 1, mentions: 1 },
    { model_id: "m1", entity_id: "z", trials: 4, mentions: 0 },
  ] },
  entities: [{ id: "b", slug: "세스코-부산지사-busan", name: "세스코 부산지사" }, { id: "z", slug: "z", name: "언급 없음" }],
};
const national = [{ id: "a", name: "세스코" }];

describe("응답 정리", () => {
  it("순위에 없던 주는 null로, 점수에 쓰는 AI만 남긴다", () => {
    const e = compactCategory("c", W[3], history, matrix, compactSources(W[3], graph));
    expect(e.vendors[0]).toMatchObject({ ranks: [null, 2, null, 1], mentions: [9], sources: [{ domain: "x.kr", type: "media", answers: 3 }] });
    expect(e.trials).toEqual([32]);
  });
  it("측정 주가 다른 응답은 섞지 않는다", () => {
    expect(() => compactCategory("c", W[3], history, { ...matrix, window: { to_week: W[2] } }, compactSources(W[3], graph))).toThrow(EditionMismatch);
    expect(() => compactRegion("c", "busan", W[2], question, {}, national)).toThrow(EditionMismatch);
  });
  it("측정을 끝낸 AI와 언급 없는 업체를 빼고, 한 답변의 같은 도메인은 한 번만 센다", () => {
    const e = compactRegion("c", "busan", W[3], question, {}, national);
    expect(e.trials).toEqual([4]);
    expect(e.vendors).toEqual([{
      id: "b", slug: "세스코-부산지사-busan", name: "세스코 부산지사", nationalId: "a", mentions: [2],
      sources: [{ domain: "x.kr", type: "media", answers: 1 }, { domain: "y.kr", type: "other", answers: 1 }],
    }]);
  });
  it("지점 이름만 전국 업체로 잇는다", () => {
    expect(isBranchName("케어원 부산지사", "케어원")).toBe(true);
    expect(isBranchName("미소클린 부산", "미소")).toBe(false);
    expect(isBranchName("세스코", "세스코")).toBe(false);
  });
});
