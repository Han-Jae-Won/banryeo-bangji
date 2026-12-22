import { expect, test } from "vitest";
import { parseShared } from "@/lib/shared-letter";

test("공유로 온 문자를 주소에서 읽는다", () => {
  expect(parseShared(`#m=${encodeURIComponent(" 부산 30평 입주청소 48만원\n부가세 별도 ")}`)).toBe("부산 30평 입주청소 48만원\n부가세 별도");
  expect(parseShared("#m=")).toBe("");
  expect(parseShared("#box")).toBeNull();
  expect(parseShared("")).toBeNull();
});
test("깨진 주소와 너무 긴 글에도 멈추지 않는다", () => {
  expect(parseShared("#m=%E0%A4%A")).toBe("");
  expect(parseShared(`#m=${"가".repeat(5000)}`)).toHaveLength(2000);
});
