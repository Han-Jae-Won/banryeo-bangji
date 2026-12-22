import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {} }));

import { addDays, daysLeft, renewDay } from "@/lib/contracts";
import { catalog, snapshotAnswers } from "@/lib/genrank/load";
import { parseQuoteSign, quotePath } from "@/lib/labels";
import { findAmounts, type PriceLine } from "@/lib/answers/extract";
import { byVendor, judgePhones, phonesOf, samePlace } from "@/lib/phones";
import { ITEMS, itemOf } from "@/lib/quotes/items";
import { judgePrice, marketOf, parseMoney, parseQty, pickEvidence, quoteMemo, range, readQuotes, vendorMessage, won, type Quote } from "@/lib/quotes/quotes";
import { vatOf } from "@/lib/quotes/quotes";

const line = (text: string, region: string | null = null): PriceLine => ({ model: "a", question: "q", region, text, amounts: findAmounts(text) });
const read = (category: string, text: string) => readQuotes(category, [line(text)]).map((q) => [q.item, q.low, q.high]);

describe("문장에서 견적 종류 가려내기", () => {
  it.each([
    ["services-home-cleaning", "평당 약 10,000~15,000원 수준", [["move-in-cleaning", 10000, 15000]]],
    ["services-home-cleaning", "24평형은 24만원", [["move-in-cleaning", 10000, 10000]]],
    ["services-home-cleaning", "20평대 20만~30만 원대", []],
    ["services-logistics-moving", "5톤 포장이사 130만 원", [["moving-5t", 1300000, 1300000]]],
    ["services-home-hvac", "벽걸이 15만 원부터, 스탠드 20만 원부터", [["aircon-wall", 150000, 150000], ["aircon-stand", 200000, 200000]]],
    ["services-home-hvac", "1억 원 배상 책임보험에 가입되어 있어", []],
    ["services-professional-accounting", "로뎀세무법인 LITE — 월 5만 원", [["bookkeeping", 50000, 50000]]],
    ["services-professional-accounting", "법인사업자: 평균 월 15만 원 ~ 20만 원", [["bookkeeping-company", 150000, 200000]]],
    ["services-professional-accounting", "상속재산 10억 원 기준 신고 보수를 300만 원으로", []],
  ])("%s: %s", (category, text, want) => expect(read(category, text)).toEqual(want));

  it("시작 가격을 따로 표시한다", () => {
    expect(readQuotes("services-home-hvac", [line("벽걸이 15만 원부터")])[0].from).toBe(true);
    expect(readQuotes("services-home-hvac", [line("벽걸이 15만 원입니다")])[0].from).toBe(false);
  });
});

const quote = (n: number, region: string | null = null, model = "a"): Quote => ({ item: "move-in-cleaning", model, question: "q", region, text: "", low: n, high: n, from: false });
const item = itemOf("move-in-cleaning")!;

describe("보통 범위와 판정", () => {
  const quotes = [10000, 11000, 12000, 13000, 14000].map((n) => quote(n));
  const m = marketOf(quotes, item.slug, null)!;

  it("가운데 절반을 보통 범위로 삼는다", () => expect(m).toMatchObject({ low: 11000, middle: 12000, high: 13000, scope: "all" }));
  it("값이 두 개뿐이면 판정하지 않는다", () => expect(marketOf(quotes.slice(0, 2), item.slug, null)).toBeNull());
  it("지역 값이 5개 이상이면 지역 값만 쓴다", () => {
    const busan = [1, 2, 3, 4, 5].map((n) => quote(20000 + n * 100, "busan"));
    expect(marketOf([...quotes, ...busan], item.slug, "busan")).toMatchObject({ scope: "region", middle: 20300 });
    expect(marketOf([...quotes, ...busan.slice(0, 4)], item.slug, "busan")!.scope).toBe("all");
  });
  it.each([[480000, "pricey"], [390000, "approve"], [330000, "approve"], [240000, "cheap"]])("30평 %i원은 %s", (total, call) => {
    expect(judgePrice(item, m, total, 30).call).toBe(call);
  });
  it("조정을 부탁할 금액은 보통 범위의 위 끝이다", () => expect(judgePrice(item, m, 480000, 30)).toMatchObject({ target: 390000, over: 90000, above: 5 }));
  it("판정마다 다른 문자와 결재 글을 만든다", () => {
    const v = judgePrice(item, m, 480000, 30);
    expect(vendorMessage(item, m, v, 480000, 30)).toContain("39만 원 정도로 조정");
    expect(vendorMessage(item, m, judgePrice(item, m, 240000, 30), 240000, 30)).toContain("모두 포함된 금액인지");
    expect(quoteMemo(item, m, v, 480000, 30, "2026-12-20")).toContain("9만 원 높음");
  });
  it("지역 답변을 앞에 놓고 빠뜨리지 않는다", () => {
    const all = [quote(1, null, "a"), quote(2, null, "b"), quote(3, "busan", "b")];
    expect(pickEvidence(all, "busan").map((q) => q.low)).toEqual([3, 1, 2]);
  });
});

describe("저장해 둔 값", () => {
  it("모든 견적 종류를 판정할 만큼 있고, 원문 문장 안의 값만 쓴다", () => {
    expect(new Set(ITEMS.map((i) => i.slug)).size).toBe(ITEMS.length);
    for (const i of ITEMS) {
      expect(catalog.categories.some((c) => c.key === i.category)).toBe(true);
      const { quotes } = snapshotAnswers(i.category);
      expect(marketOf(quotes, i.slug, null), i.slug).not.toBeNull();
      for (const q of quotes) if (q.item === i.slug) expect(q.low >= i.range[0] && q.high <= i.range[1] && q.text.length > 0).toBe(true);
    }
  });
});

describe("금액 표기와 주소", () => {
  it("만 단위로 읽기 쉽게 적는다", () => {
    expect([won(480000), won(13500), won(8800), range(10000, 10000), range(11000, 13000)]).toEqual(["48만 원", "1만 3,500원", "8,800원", "1만 원", "1만 1,000원~1만 3,000원"]);
  });
  it("말이 안 되는 입력은 버린다", () => {
    expect([parseMoney("abc"), parseMoney("-5"), parseMoney("1e99"), parseMoney("480000")]).toEqual([null, null, null, 480000]);
    expect([parseQty("", item), parseQty("0", item), parseQty("24", item)]).toEqual([30, 30, 24]);
    expect([parseQuoteSign("approve"), parseQuoteSign("reject-price"), parseQuoteSign("toString")]).toEqual(["approve", "reject-price", null]);
  });
  it("견적 상태를 주소에 담는다", () => {
    expect(quotePath("bookkeeping", "")).toBe("/q/bookkeeping");
    expect(quotePath("move-in-cleaning", "busan", { total: 480000, qty: 30, sign: "reject-price" })).toBe("/q/move-in-cleaning/busan?p=480000&n=30&sign=reject-price");
  });
});

describe("계약 달력", () => {
  it("끝나기 30일 전에, 이미 그 안이면 내일 알린다", () => {
    expect(renewDay("2027-12-22", "2026-12-22")).toBe("2027-11-22");
    expect(renewDay("2027-01-05", "2026-12-22")).toBe("2026-12-23");
    expect([daysLeft("2027-01-01", "2026-12-22"), addDays("2026-12-31", 1)]).toEqual([10, "2027-01-01"]);
  });
  it("업체 이름 없이 일정 파일을 만들고 잘못된 날짜는 거절한다", async () => {
    const { GET } = await import("@/app/api/calendar/route");
    const { NextRequest } = await import("next/server");
    const ask = (d: string) => GET(new NextRequest(`http://x/api/calendar?${new URLSearchParams({ q: "bookkeeping", r: "busan", d, p: "110000", n: "1" })}`));
    const ics = (await (await ask("2099-12-31")).text()).replaceAll("\r\n ", "");
    expect(ics).toContain("DTSTART:20991201T000000Z");
    expect(ics).toContain("SUMMARY:개인사업자 기장료 견적 다시 받기");
    expect((await ask("2020-01-01")).status).toBe(400);
    expect((await ask("내일")).status).toBe(400);
  });
});

describe("전화번호", () => {
  const p = (model: string, phone: string, id = "1", name = "가나 클린") => ({ model, question: "q", region: "busan", phone, vendor: { id, name } });
  it("같은 번호를 모으고 AI가 많은 번호를 앞에 둔다", () => {
    const list = phonesOf([p("a", "1588-0000"), p("a", "02-111-2222"), p("b", "021112222"), p("c", "02-111-2222", "9", "가나클린")], { id: "1", name: "가나 클린" });
    expect(list.map((x) => [x.phone, x.models])).toEqual([["02-111-2222", ["a", "b", "c"]], ["1588-0000", ["a"]]]);
    expect(judgePhones(list)).toBe("agree");
    expect(judgePhones(phonesOf([p("a", "1"), p("b", "2")], { id: "1", name: "" }))).toBe("split");
    expect(judgePhones(phonesOf([p("a", "1")], { id: "1", name: "" }))).toBe("single");
  });
  it("업체마다 한 번씩만 나온다", () => expect(byVendor([p("a", "1"), p("b", "1", "2")])).toHaveLength(1));
  it("지점 이름이 붙어도 같은 곳으로 본다", () => expect([samePlace("가나클린 부산점", "가나 클린"), samePlace("다른곳", "가나클린")]).toEqual([true, false]));
});

describe("부가세를 밝힌 문장", () => {
  it.each([
    ["1인 22,000원~ VAT 별도이며", "별도"], ["1인 35,000원 (출장비+VAT별도)", "별도"], ["부가세와 출장 세팅비는 별도라고", "별도"], ["월 88,000원(부가세 포함)", "포함"],
    ["추가 비용: 앵글, 부가세 포함 여부. (벽걸이 14만 원 선과 별도 추가금)", null], ["평당 12,000원, 폐기물 별도", null],
  ])("%s", (text, want) => expect(vatOf(text)).toBe(want));
});
