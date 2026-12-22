import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {} }));

import { snapshotBoard } from "@/lib/board";
import { snapshotAnswers } from "@/lib/genrank/load";
import { itemOf } from "@/lib/quotes/items";
import { findMoney, markLetter, readLetter } from "@/lib/quotes/letter";
import { judgePrice, marketOf } from "@/lib/quotes/quotes";

const regions = { 부산: "busan", 인천: "incheon" };
const read = (text: string) => { const { item, region, qty, total } = readLetter(text, regions); return [item, region, qty, total]; };

function pen(text: string) {
  const letter = readLetter(text, regions);
  const item = itemOf(letter.item!)!;
  const { quotes } = snapshotAnswers(item.category);
  const m = marketOf(quotes, item.slug, letter.region)!;
  const v = judgePrice(item, m, letter.total!, letter.qty ?? item.qty?.initial ?? 1);
  return markLetter(text, letter, item, m, v, quotes).map((k) => [text.slice(k.start, k.end), k.note]);
}

describe("견적 문자 읽기", () => {
  it.each([
    ["부산 하늘클린입니다. 30평 입주청소 총 48만원", ["move-in-cleaning", "busan", 30, 480000]],
    ["인천 24평 입주청소 평당 1만 3천원", ["move-in-cleaning", "incheon", 24, 312000]],
    ["벽걸이 에어컨 2대 설치 40만원\n배관 추가시 m당 25,000원", ["aircon-wall", null, 2, 400000]],
    ["법인 기장료 월 165,000원 (VAT 별도), 조정료 별도 50만원", ["bookkeeping-company", null, null, 165000]],
    ["50명 케이터링 1인 3만5천원 / 출장비 60만원 별도", ["catering", null, 50, 1750000]],
    ["5톤 포장이사 1,300,000원 010-1234-5678", ["moving-5t", null, null, 1300000]],
    ["원룸 이사 480000", ["moving-1t", null, null, 480000]],
    ["12월 30일 방역 10만원", ["pest-once", null, null, 100000]],
    ["2.5톤 이사 90만", [null, null, null, 900000]],
    ["안녕하세요 연락 주세요", [null, null, null, null]],
  ])("%s", (text, want) => expect(read(text)).toEqual(want));

  it("전화번호, 평수, 날짜는 금액으로 읽지 않는다", () => expect(findMoney("010-1234-5000, 1500평, 2027년 1월 5일")).toEqual([]));
});

describe("빨간펜", () => {
  it("비싼 총액과 금액을 안 밝힌 비용을 짚는다", () => {
    expect(pen("부산 30평 입주청소 총 48만원, 폐기물 별도, 부가세 별도, 현장 상황 따라 추가될 수 있음")).toEqual([
      ["48만원", "6만 5,000원 비싸"], ["폐기물 별도", "이건 얼마?"], ["부가세 별도", "그럼 52만 8,000원이네"], ["현장 상황 따라 추가될 수 있음", "당일에 더 달라면 어떡해?"],
    ]);
  });
  it("추가 비용도 AI 답변에 나온 값과 견주고, 금액을 밝힌 항목은 묻지 않는다", () => {
    const notes = Object.fromEntries(pen("벽걸이 에어컨 설치 15만원, 배관 추가시 m당 25,000원, 앵글 별도 13만원"));
    expect(notes["25,000원"]).toMatch(/^보통 1만/);
    expect(notes["15만원"]).toBe("이 값이면 됐어");
    expect(notes["앵글 별도"]).toBeUndefined();
  });
});

describe("이번 주 값", () => {
  it("견적 12종을 모두 싣고, 같은 주끼리는 달라진 폭을 적지 않는다", () => {
    const b = snapshotBoard();
    expect(b.rows).toHaveLength(12);
    expect(b.rows.every((r) => r.moved === null && r.min <= r.low && r.high <= r.max * 1.01)).toBe(true);
    expect(b.phones.agreed).toBeLessThan(b.phones.vendors);
  });
});
