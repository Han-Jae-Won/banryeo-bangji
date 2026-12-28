import { describe, expect, it } from "vitest";
import type { Paper, PhoneLine } from "@/lib/answers/extract";
import {
  buildExpose, compareConditions, countFrom, countSplit, findGaps, findNumberMismatches,
  isMobile, pct, savedAnswers, shareText, snapshotExpose, type RawAnswers,
} from "@/lib/expose";
import type { Quote } from "@/lib/quotes/quotes";

const ex = snapshotExpose();

const quote = (over: Partial<Quote>): Quote => ({
  item: "pest-once", model: "anthropic/claude-haiku-5.5", question: "q-1", region: null,
  text: "원룸 기준 방역 1회 5만 원입니다.", low: 50_000, high: 50_000, from: false, ...over,
});
const phone = (model: string, number: string, name = "가나다 방역"): PhoneLine => ({
  model, question: "q-1", region: "busan", phone: number, vendor: { id: `id-${name}`, name },
});
const paper = (p: boolean, price: boolean): Paper => ({ model: "m", question: "q", region: "busan", phone: p, price });

describe("같은 질문에 AI별 가격 격차", () => {
  it("이번 주 answers.json에서 가장 큰 격차를 계산한다", () => {
    expect(ex.week).toBe("2026-12-20");
    expect(ex.ais).toBe(6);
    const [top, second] = ex.gaps;
    // 출장·세팅비 1회: 다과형 출장비 10만 원(네이버 AI 탭) ↔ 출장 세팅 최소 100만 원부터(ChatGPT 계열)
    expect(top).toMatchObject({ item: "setup", per: "1회", region: null, ratio: 10 });
    expect([top.lo.model, top.lo.low]).toEqual(["serpapi/naver-ai-mode", 100_000]);
    expect([top.hi.model, top.hi.high]).toEqual(["openai/gpt-6-luna", 1_000_000]);
    expect(top.when).toContain("다과·핑거푸드");
    // 해충 방역 1회 원룸: 5만 원부터(Claude) ↔ 15만~25만 원 이상(Gemini)
    expect(second).toMatchObject({ item: "pest-once", per: "1회", region: null, ratio: 5 });
    expect([second.lo.low, second.hi.high]).toEqual([50_000, 250_000]);
    expect(second.when).toEqual(["원룸"]);
  });

  it("모든 격차는 서로 다른 AI의 답이고, 비율과 조건이 맞는다", () => {
    expect(ex.gaps.length).toBeGreaterThan(3);
    expect(ex.gaps.every((g) => g.lo.model !== g.hi.model)).toBe(true);
    expect(ex.gaps.every((g) => compareConditions(g.lo.text, g.hi.text).differs.length === 0)).toBe(true);
    for (const g of ex.gaps) {
      expect(g.ratio).toBe(Math.round((g.hi.high / g.lo.low) * 10) / 10);
      expect(g.hi.high).toBeGreaterThan(g.lo.low);
    }
    expect(ex.gaps.map((g) => g.ratio)).toEqual([...ex.gaps.map((g) => g.ratio)].sort((a, b) => b - a));
  });

  it("조건이 다른 10배 후보는 격차로 세지 않고 따로 남긴다", () => {
    const menu = ex.dropped.find((d) => d.label === "출장 뷔페·도시락" && d.region === null)!;
    expect(menu.differs).toEqual(["메뉴"]);
    expect(menu.ratio).toBe(7.7);
    expect([menu.lo.low, menu.hi.high]).toEqual([13_000, 100_000]);
    // 기장료 2만~4만 ↔ 직원 5인 이하 15만: 사업자 조건이 달라 뺀다.
    const biz = ex.dropped.find((d) => d.label === "개인사업자 기장료")!;
    expect(biz.differs).toEqual(["사업자"]);
    expect(biz.ratio).toBe(7.5);
    expect(ex.gaps.some((g) => g.label === "출장 뷔페·도시락" && g.region === null && g.ratio > 5)).toBe(false);
    expect(ex.gaps.some((g) => g.label === "개인사업자 기장료" && g.ratio > 5)).toBe(false);
    expect(ex.dropped.every((d) => d.differs.length > 0)).toBe(true);
  });

  it("문장 조건이 어긋나면 다른 조건으로 본다", () => {
    expect(compareConditions("다과형 1인 1만 3천 원", "식사가 1인 5만~10만 원").differs).toEqual(["메뉴"]);
    expect(compareConditions("개인사업자 월 8만 원", "직원 5인 이하 월 15만 원").differs).toEqual(["사업자"]);
    expect(compareConditions("원룸 기준 1회 5만 원", "원룸 기준 15만~25만 원").differs).toEqual([]);
    expect(compareConditions("원룸 기준 1회 5만 원", "원룸 기준 15만~25만 원").when).toEqual(["원룸"]);
    expect(compareConditions("벽걸이 설치 10만 원", "벽걸이 설치 19~23만 원")).toEqual({ differs: [], when: [] });
  });

  it("'1만 원대 후반'과 두 선택지를 견주는 문장은 값으로 쓰지 않는다", () => {
    const quotes = [
      quote({ model: "a", text: "(보통 1인당 1만 원대 후반~2만 원대 이용 가능)", low: 10_000, high: 10_000 }),
      quote({ model: "b", text: "다과 중심 vs 식사 중심: 다과 코스 1인 1~2만 원대", low: 10_000, high: 20_000 }),
      quote({ model: "b", text: "원룸 방역 1회는 5만 원입니다.", low: 50_000, high: 50_000 }),
      quote({ model: "c", text: "원룸 방역 1회는 20만 원입니다.", low: 200_000, high: 200_000 }),
    ];
    const { gaps } = findGaps(quotes);
    expect(gaps).toHaveLength(1);
    expect(gaps[0].ratio).toBe(4);
  });

  it("새 주 answers.json이 들어오면 숫자가 따라 바뀐다", () => {
    const raw: RawAnswers = {
      week: "2026-12-27", facts: { vendors: 1, agreed: 0 },
      categories: { c: {
        quotes: [quote({ model: "a", low: 20_000, high: 20_000 }), quote({ model: "b", low: 80_000, high: 90_000 })],
        phones: [phone("a", "02-111-1111"), phone("a", "02-222-2222")],
        papers: [paper(true, true), paper(false, true)],
      } },
    };
    const next = buildExpose(raw);
    expect(next.week).toBe("2026-12-27");
    expect(next.gaps[0].ratio).toBe(4.5);
    expect(next.mismatches).toHaveLength(1);
    expect(next.from).toEqual({ total: 2, from: 0 });
    expect(next.split).toEqual({ total: 2, both: 1, onlyPrice: 1, onlyPhone: 0, neither: 0 });
    expect(snapshotExpose()).toEqual(buildExpose(savedAnswers));
  });
});

describe("같은 AI가 같은 업체에 다른 번호", () => {
  it("이번 주 불일치 업체 12곳과 대표 사례를 찾는다", () => {
    expect(ex.mismatches).toHaveLength(12);
    const mujin = ex.mismatches[0];
    expect(mujin.vendor).toBe("무진노무법인");
    expect(mujin.count).toBe(3);
    expect(mujin.ais).toEqual([{ model: "openai/gpt-6-luna", phones: ["062-400-3330", "1588-0620", "1588-6546"], hidden: 0 }]);
    expect(mujin.regions).toEqual(["gwangju"]);
    expect(ex.mismatches.every((m) => m.ais.every((a) => a.phones.length + a.hidden >= 2))).toBe(true);
  });

  it("한 AI가 한 번호만 말했거나 AI끼리만 다르면 세지 않는다", () => {
    const lines = [
      phone("a", "02-111-1111"), phone("a", "02-111-1111"), phone("b", "02-999-9999"),
      phone("c", "02-333-3333", "다른 업체"), phone("c", "02-444-4444", "다른 업체"),
    ];
    const found = findNumberMismatches(lines);
    expect(found.map((m) => m.vendor)).toEqual(["다른 업체"]);
  });

  it("010 개인 번호는 절대 싣지 않는다", () => {
    expect(isMobile("010-1234-5678")).toBe(true);
    expect(isMobile("02-123-4567")).toBe(false);
    const lines = [phone("a", "010-1234-5678"), phone("a", "02-111-1111"), phone("a", "02-222-2222")];
    const found = findNumberMismatches(lines);
    expect(found[0].ais[0]).toEqual({ model: "a", phones: ["02-111-1111", "02-222-2222"], hidden: 1 });
    expect(found[0].count).toBe(3);
    expect(JSON.stringify(found)).not.toContain("010-1234-5678");
    expect(JSON.stringify(found)).not.toContain("5678");
    expect(JSON.stringify(ex.mismatches)).not.toMatch(/01\d-\d{3,4}-\d{4}/);
  });
});

describe("‘~부터’ 하한가와 번호·금액 동시 제공", () => {
  it("견적 12종 값 219개 중 41개가 ‘~부터’ 하한가다", () => {
    expect(ex.from).toEqual({ total: 219, from: 41 });
    expect(pct(ex.from.from, ex.from.total)).toBe(18.7);
  });

  it("지역 답변 336건의 번호·금액 제공 분포를 센다", () => {
    expect(ex.answers).toBe(336);
    expect(ex.split).toEqual({ total: 336, both: 38, onlyPrice: 80, onlyPhone: 45, neither: 173 });
    expect(pct(ex.split.both, ex.split.total)).toBe(11.3);
    expect(ex.split.both + ex.split.onlyPrice + ex.split.onlyPhone + ex.split.neither).toBe(ex.split.total);
  });

  it("하한가와 제공 분포를 직접 센다", () => {
    expect(countFrom([quote({ item: "pest-once", from: true }), quote({ item: "pest-once" }), quote({ item: "pipe", from: true })])).toEqual({ total: 2, from: 1 });
    expect(countSplit([paper(true, true), paper(true, false), paper(false, true), paper(false, false)])).toEqual({ total: 4, both: 1, onlyPrice: 1, onlyPhone: 1, neither: 1 });
    expect(pct(1, 0)).toBe(0);
  });
});

describe("한 줄 요약", () => {
  it("공유 글에 세 숫자와 출처, 링크가 들어간다", () => {
    const text = shareText(ex, "https://banryeo.test/expose");
    expect(text).toContain("10.0배");
    expect(text).toContain("10만 원↔100만 원");
    expect(text).toContain("다른 번호를 준 곳 12곳");
    expect(text).toContain("41개(18.7%)");
    expect(text).toContain("38건(11.3%)");
    expect(text).toContain("측정 주: 2026-12-20 시작 · 출처: GenRank.com");
    expect(text.trimEnd().endsWith("https://banryeo.test/expose")).toBe(true);
  });
});
