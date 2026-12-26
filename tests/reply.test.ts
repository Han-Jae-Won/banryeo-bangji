import { describe, expect, it } from "vitest";
import snapshotJson from "@/data/snapshot.json";
import { buildRuling, rulingText } from "@/experiments/ruling/ruling";
import type { CategoryEdition, RegionEdition } from "@/lib/genrank/types";
import { EXAMPLE } from "@/lib/reply/example";
import { answered, emptySheet, frameFor, insertFrame, isBlank, pastReasons, sheetText, type ReplySheet } from "@/lib/reply/sheet";
import { findVague } from "@/lib/reply/vague";
import { koreanVoices, sentences } from "@/lib/reply/voice";
import { QUESTIONS } from "@/lib/verdict/questions";
import { judge } from "@/lib/verdict/rules";

const ref = { category: "services-home-pest-control", region: "busan", vendor: "세스코" };
const sheet = (over: Partial<ReplySheet> = {}): ReplySheet => ({ ...emptySheet(ref, "부산광역시 방역, 세스코"), ...over });
const words = (text: string) => findVague(text).map((v) => v.text);

describe("분명하지 않은 말", () => {
  it("시점, 행동, 분량이 흐린 말과 채우지 않은 빈칸을 짚는다", () => {
    expect(words("빠른 시일 내에 검토하도록 하겠습니다.")).toEqual(["빠른 시일 내에", "검토하도록 하겠습니다"]);
    expect(words("몇 군데 적당히 알아보겠습니다")).toEqual(["몇 군데", "적당히", "알아보겠습니다"]);
    expect(words("○월 ○일까지 보내겠습니다")).toEqual(["○월 ○일까지"]);
  });
  it("다른 낱말 속에 든 글자는 짚지 않는다", () => {
    expect(words("곧바로 잘못을 고쳤고, 12월 30일까지 3곳에 전화하겠습니다.")).toEqual([]);
  });
});

describe("예시", () => {
  it("네 질문을 순서대로 거치고, 처음 답의 흐린 말이 고친 답에는 없다", () => {
    expect(EXAMPLE.rows.map((r) => r.id)).toEqual(QUESTIONS.map((q) => q.id));
    for (const r of EXAMPLE.rows) expect(findVague(r.after), r.after).toEqual([]);
    expect(findVague(EXAMPLE.decisionBefore)).not.toEqual([]);
    expect(findVague(EXAMPLE.decisionAfter)).toEqual([]);
  });
});

describe("문장 틀", () => {
  it("실제 점검 기록에 질문마다 다른 문장이 이어지고, 채울 빈칸이 남아 있다", () => {
    const { categories, regions } = snapshotJson as unknown as { categories: CategoryEdition[]; regions: RegionEdition[] };
    const v = judge(categories[0], regions.find((r) => r.category === categories[0].category)!, categories[0].vendors[0].id, { category: "", region: "" })!;
    const frames = v.checks.map(frameFor);
    expect(new Set(frames).size).toBe(4);
    v.checks.forEach((c, i) => {
      expect(frames[i]).toContain(c.value);
      expect(findVague(frames[i]).length).toBeGreaterThan(0);
    });
  });
  it("쓴 답을 지우지 않는다", () => {
    expect(insertFrame("  ", "틀")).toBe("틀");
    expect(insertFrame("내 답\n", "틀")).toBe("내 답\n틀");
  });
});

describe("복사하는 글", () => {
  it("질문과 답을 차례로 묶고 결정과 기한으로 끝난다", () => {
    const s = sheet({ decision: "12월 30일까지 승인 부탁드립니다." });
    s.replies.trend = { answer: "4주 동안 1위였습니다.", followUp: "3개월만 계약합니다." };
    s.doubt = { id: "region", proof: "지점에 전화하기" };
    const text = sheetText(s, "2026-12-20");
    const at = QUESTIONS.map((q) => text.indexOf(q.question));
    expect(at.every((x) => x > 0) && [...at].sort((a, b) => a - b).join() === at.join()).toBe(true);
    expect(text.endsWith("부탁드리는 결정과 기한\n12월 30일까지 승인 부탁드립니다.")).toBe(true);
    expect(text).toContain("3개월만 계약합니다.");
    // 빈 답은 숨기지 않고, 혼자 보는 점검 메모는 넣지 않는다.
    expect(text.match(/아직 답을 쓰지 않음/g)).toHaveLength(3);
    expect(text).not.toContain("지점에 전화하기");
  });
  it("기록을 옮겨 쓴 답에는 출처와 측정 주를 붙인다", () => {
    const s = sheet();
    s.replies.agreement.answer = "AI 답변 기록은 ‘AI 6곳 중 4곳’입니다.";
    expect(sheetText(s, "2026-12-20")).toContain("측정 주 2026-12-20, 출처: GenRank.com");
  });
});

describe("답변서", () => {
  it("쓴 답을 세고, 아무것도 쓰지 않은 것은 빈 것으로 본다", () => {
    const s = sheet({ step: 3 });
    expect(isBlank(s)).toBe(true);
    s.replies.region.answer = "부산 지점이 있습니다.";
    expect([isBlank(s), answered(s)]).toEqual([false, 1]);
  });
  it("반려된 다른 답변서의 이유만 최근 것부터 꺼낸다", () => {
    const of = (id: string, outcome: "approved" | "rejected" | null, reason: string) => sheet({ id, result: { outcome, reason } });
    const all = [of("a", "rejected", "비교 견적 없음"), of("b", "approved", "좋다고 하심"), of("c", "rejected", " "), of("d", "rejected", "기간이 김"), of("me", "rejected", "내 것")];
    expect(pastReasons(all, "me").map((p) => p.reason)).toEqual(["기간이 김", "비교 견적 없음"]);
  });
});

describe("판결문 (시험 중)", () => {
  it("원하는 결정을 주문에, 네 답을 이유에 적고 실제 결재가 아니라고 밝힌다", () => {
    const s = sheet({ decision: "12월 30일까지 승인 부탁드립니다." });
    s.replies.sources = { answer: "거래처에 전화했습니다.", followUp: "제가 했습니다." };
    expect(buildRuling(s).reasons).toHaveLength(4);
    const text = rulingText(buildRuling(s));
    for (const part of ["12월 30일까지 승인", "거래처에 전화했습니다.", "제가 했습니다.", "실제 판결이나 결재가 아닙니다"]) expect(text).toContain(part);
  });
});

describe("소리 내어 읽기", () => {
  it("한국어 음성만, 자연스러운 음성부터 놓는다", () => {
    const list = koreanVoices([{ lang: "en-US", name: "Google US" }, { lang: "ko-KR", name: "Heami" }, { lang: "ko_KR", name: "Google 한국의" }, { lang: "ko-KR", name: "SunHi Online (Natural)" }]);
    expect(list.map((v) => v.name)).toEqual(["SunHi Online (Natural)", "Google 한국의", "Heami"]);
  });
  it("문장마다 나눠 읽는다", () => expect(sentences("하나입니다. 둘입니다.\n셋")).toEqual(["하나입니다.", "둘입니다.", "셋"]));
});
