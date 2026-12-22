import { expect, test } from "vitest";
import { rulesFor } from "@/lib/quotes/rules";

const ids = (text: string, item: string, total = 1_000_000) => rulesFor(text, item, total).map((r) => r.id);

test("이사 문자의 선금, 당일 추가, 현금가에 기준을 붙인다", () => {
  const text = "부산 5톤 포장이사 총 170만원입니다. 선금 30% 입금, 현장 짐 많으면 추가될 수 있어요. 현금가입니다.";
  expect(ids(text, "moving-5t")).toEqual(["moving-deposit", "moving-extra", "cash"]);
  const [deposit] = rulesFor(text, "moving-5t", 1_700_000);
  expect(deposit.words).toBe("선금 30% 입금");
  expect(deposit.text).toContain("17만 원");
});
test("이사 약관은 다른 견적에 붙이지 않는다", () => {
  expect(ids("입주청소 48만원, 선금 입금, 당일 추가될 수 있어요", "move-in-cleaning")).toEqual(["cleaning-extra"]);
});
test("의무발행업종이 아닌 견적의 현금가에는 기준을 붙이지 않는다", () => {
  expect(ids("벽걸이 에어컨 15만원 현금가", "aircon-wall")).toEqual([]);
});
test("부가세 별도는 모든 견적에서, 포함이면 붙이지 않는다", () => {
  expect(ids("기장료 월 10만원 VAT 별도", "bookkeeping")).toEqual(["vat"]);
  expect(ids("기장료 월 10만원 부가세 포함", "bookkeeping")).toEqual([]);
});
