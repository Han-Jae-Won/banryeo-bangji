import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {} }));

import { analyze, opinionOf, requestsOf } from "@/lib/forensics/analyze";
import { conditionsOf } from "@/lib/forensics/rules";
import { snapshotAnswers } from "@/lib/genrank/load";
import { ITEMS, itemOf } from "@/lib/quotes/items";
import { markLetter, readLetter } from "@/lib/quotes/letter";
import { judgePrice, marketOf, quoteMemo, vendorMessage } from "@/lib/quotes/quotes";
import { rulesFor } from "@/lib/quotes/rules";
import { LETTERS } from "@/lib/quotes/samples";

function look(text: string) {
  const letter = readLetter(text, { 부산: "busan", 송파: "seoul-songpa" });
  const item = itemOf(letter.item!)!;
  const { quotes } = snapshotAnswers(item.category);
  const own = quotes.filter((q) => q.item === item.slug);
  const m = marketOf(own, item.slug, letter.region)!;
  const qty = letter.qty ?? item.qty?.initial ?? 1;
  const v = judgePrice(item, m, letter.total!, qty);
  const findings = analyze({ text, item: item.slug, marks: markLetter(text, letter, item, m, v, []), rules: rulesFor(text, item.slug, letter.total!), quotes: own });
  return { findings, item, m, v, total: letter.total!, qty };
}
const found = (text: string) => look(text).findings.filter((f) => f.words).map((f) => [f.kind, f.level, f.words]);
const missing = (text: string) => look(text).findings.filter((f) => !f.words).map((f) => f.id.replace("missing-", ""));

describe("견적 포렌식", () => {
  it("이사 문자에서 찾은 말을 갈래와 수준으로 나눈다", () => {
    expect(found(LETTERS[1])).toEqual([
      ["payment", "check", "선금 30% 입금"], ["hidden", "warn", "사다리차 별도"], ["extra", "warn", "현장 짐 많으면 추가될 수 있어요"], ["payment", "check", "현금가입니다"],
    ]);
  });
  it("공식 기준이 있는 말에는 그 기준에 맞춘 질문을 붙인다", () => {
    const [deposit, ladder] = look(LETTERS[1]).findings;
    expect(deposit.ask).toContain("운임의 10%");
    expect(deposit.rule?.source).toContain("표준약관");
    expect(ladder.ask).toContain("‘사다리차 별도’ 부분은 금액이 얼마인지");
  });
  it("찾은 말의 자리는 원래 문자의 그 글자를 가리킨다", () => {
    for (const text of LETTERS) for (const f of look(text).findings) if (f.words && f.kind !== "duplicate") expect(text.slice(...f.at!)).toBe(f.words);
  });
  it("적혀 있지 않은 조건만 빠졌다고 한다", () => {
    expect(missing(LETTERS[1]).sort()).toEqual(["crew", "damage", "vat"]);
    expect(missing("부산 5톤 포장이사 총 130만원, 부가세 포함, 사다리차 포함, 작업자 3명, 파손 보상보험 가입, 잔금은 이사 후 입금")).toEqual([]);
  });
  it("금액이 따로 붙은 인건비와 시공비는 겹칠 수 있다고 묻고, 단정하지 않는다", () => {
    const dup = look(LETTERS[5]).findings.find((f) => f.kind === "duplicate")!;
    expect(dup).toMatchObject({ level: "review", label: "인건비, 시공비 겹침 가능성" });
    expect(dup.why).toContain("서로 다른 일이면 문제가 없습니다");
    expect(found("부산 30평 입주청소 총 39만원, 인건비와 작업비 포함").some(([k]) => k === "duplicate")).toBe(false);
  });
  it("추후 협의로 미룬 작업은 범위가 정해지지 않은 것으로 본다", () => {
    expect(found(LETTERS[5])).toContainEqual(["scope", "check", "철거는 추후 협의"]);
  });
  it("모든 견적에 확인할 조건이 있다", () => { for (const i of ITEMS) expect(conditionsOf(i.slug).length, i.slug).toBeGreaterThan(2); });
  it("빠진 조건을 같이 적은 AI 문장은 이 견적의 값에서만 센다", () => {
    for (const f of look(LETTERS[1]).findings) if (f.backing) {
      expect(f.backing.said.length).toBeLessThanOrEqual(f.backing.total);
      expect(f.backing.said.every((q) => q.item === "moving-5t")).toBe(true);
    }
  });
});

describe("문자와 마지막 의견", () => {
  it("빠진 조건은 한 문장으로 묶고, 뺀 것은 묻지 않는다", () => {
    const { findings, item, m, v, total, qty } = look(LETTERS[1]);
    const message = vendorMessage(item, m, v, total, qty, [], requestsOf(findings));
    expect(message.match(/문자에 없는/g)).toHaveLength(1);
    expect(requestsOf(findings.filter((f) => f.words))).toHaveLength(4);
    expect(quoteMemo(item, m, v, total, qty, "2026-12-20", { checks: ["선금"], links: ["https://www.genrank.com/ko-kr/q/x"] })).toContain("5. 근거 원문: https://www.genrank.com/ko-kr/q/x");
  });
  it("가격이 괜찮아도 확인할 조건이 있으면 바로 계약하라고 하지 않는다", () => {
    const { findings, v } = look("부산 5톤 포장이사 총 140만원, 사다리차 별도");
    expect(v.call).toBe("approve");
    expect(opinionOf(v, findings, 20).state).toBe("ask");
    expect(opinionOf(v, [], 20).state).toBe("go");
    expect(opinionOf(v, [], 5).text).toContain("참고만");
    expect(opinionOf({ ...v, call: "pricey", over: 100_000 }, findings, 20)).toMatchObject({ state: "stop", title: "아직 계약하지 마세요" });
  });
});
