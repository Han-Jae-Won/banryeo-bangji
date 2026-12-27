import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));
const CASE = ["services-home-pest-control", "busan"] as const;
const load = async () => (await import("@/lib/genrank/load")).loadCase;

beforeEach(() => { vi.resetModules(); vi.spyOn(console, "error").mockImplementation(() => {}); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("장애 대응", () => {
  it("키가 없으면 호출하지 않고 스냅샷을 쓴다", async () => {
    vi.stubEnv("GENRANK_API_KEY", "");
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    const data = await (await load())(...CASE);
    expect(data.status).toMatchObject({ source: "snapshot", reason: "no_key" });
    expect(data.category.vendors.length).toBeGreaterThan(0);
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    [429, "rate_limited"], [401, "unauthorized"], [503, "upstream"],
  ])("응답 %i이면 스냅샷과 이유를 돌려준다", async (status, reason) => {
    vi.stubEnv("GENRANK_API_KEY", "test");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status, headers: { "retry-after": "30" } })));
    expect((await (await load())(...CASE)).status).toMatchObject({ source: "snapshot", reason });
  });

  it("한도를 넘기면 기다리라는 시간 동안 다시 부르지 않는다", async () => {
    vi.stubEnv("GENRANK_API_KEY", "test");
    const fetch = vi.fn(async () => new Response("{}", { status: 429, headers: { "retry-after": "30" } }));
    vi.stubGlobal("fetch", fetch);
    const loadCase = await load();
    await loadCase(...CASE);
    const before = fetch.mock.calls.length;
    await loadCase(...CASE);
    expect(fetch.mock.calls.length).toBe(before);
  });

  it("시간 초과와 깨진 JSON도 화면을 막지 않는다", async () => {
    vi.stubEnv("GENRANK_API_KEY", "test");
    vi.stubGlobal("fetch", vi.fn(async () => { throw new DOMException("늦음", "TimeoutError"); }));
    expect((await (await load())(...CASE)).status).toMatchObject({ reason: "timeout" });
    vi.resetModules();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>")));
    expect((await (await load())(...CASE)).status).toMatchObject({ reason: "upstream" });
  });

  it("목록에 없는 조합은 API를 부르기 전에 거절한다", async () => {
    await expect((await load())("services-home-pest-control", "nowhere")).rejects.toThrow();
  });
});

describe("배포할 때", () => {
  it("키가 있어도 GenRank를 부르지 않고 저장본으로 HTML을 만든다", async () => {
    vi.stubEnv("GENRANK_API_KEY", "test"); vi.stubEnv("NEXT_PHASE", "phase-production-build");
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    const data = await (await load())(...CASE);
    expect(data.status).toMatchObject({ source: "snapshot", reason: "build" });
    expect(fetch).not.toHaveBeenCalled();
  });
});
