import { describe, expect, it } from "vitest";
import { findAmounts, readAnswers } from "@/lib/answers/extract";

const won = (t: string) => findAmounts(t).map((a) => [a.low, a.high]);

describe("금액 읽기", () => {
  it.each([
    ["평당 12,000원", [[12000, 12000]]],
    ["24평형은 28~38만원", [[280000, 380000]]],
    ["공급 평당 약 13,000원 ~ 15,000원", [[13000, 15000]]],
    ["월 4만 5천 원~5만 원대", [[45000, 50000]]],
    ["2.5톤 100만~120만 원대, 5톤 150만~180만 원", [[1000000, 1200000], [1500000, 1800000]]],
    ["3만-10만원 정도 더", [[30000, 100000]]],
    ["15.9만 원 선", [[159000, 159000]]],
    ["12만 원에서 18만 원 선", [[120000, 180000]]],
    ["후기 145건, 1위", []],
    ["도시락 1만 3,500원, 40평대 약 8,000만~1억 2,250만 원", [[13500, 13500], [80000000, 122500000]]],
    ["1억 원 한도", [[1e8, 1e8]]],
  ])("%s", (text, want) => expect(won(text)).toEqual(want));
});

describe("전화번호 읽기", () => {
  it("번호를 바로 앞에 적힌 업체와 잇는다", () => {
    const { phones } = readAnswers([{
      question: { slug: "q--busan", text: "" },
      responses: [{ model_id: "m", status: "ok", response_text: "- **가나클린** 02-558-2600\n\n다라홈\n후기 9개\n전화 1800-6594, 계좌 110-123-456789", entities: [{ id: "1", name: "가나클린" }, { id: "2", name: "다라홈" }] }],
    }], () => "busan");
    expect(phones.map((p) => [p.vendor.name, p.phone])).toEqual([["가나클린", "02-558-2600"], ["다라홈", "1800-6594"]]);
  });
});

describe("답변 한 건에 번호와 금액이 있는지", () => {
  const read = (response_text: string, region: string | null = "busan") => readAnswers(
    [{ question: { slug: "q--busan", text: "" }, responses: [{ model_id: "m", status: "ok", response_text, entities: [{ id: "1", name: "가나클린" }] }] }], () => region,
  ).papers;
  it("업체 이름과 이어진 번호, 아무 금액이나 하나", () => {
    expect(read("가나클린 02-558-2600, 평당 12,000원입니다.")).toEqual([{ model: "m", question: "q--busan", region: "busan", phone: true, price: true }]);
    expect(read("문의는 02-558-2600입니다.")[0]).toMatchObject({ phone: false, price: false });
  });
  it("금액이나 날짜를 번호로 세지 않는다", () => expect(read("가나클린, 2026-12-20 기준 1,200,000원")[0]).toMatchObject({ phone: false, price: true }));
  it("전국 질문은 세지 않는다", () => expect(read("가나클린 02-558-2600", null)).toEqual([]));
});
