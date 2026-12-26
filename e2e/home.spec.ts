import { expect, test } from "@playwright/test";

const LETTER = "부산 5톤 포장이사 총 170만원입니다. 선금 30% 입금, 사다리차 별도, 현장 짐 많으면 추가될 수 있어요. 현금가입니다.";
/** 첫 화면은 여러 조각을 나눠 그리므로, 다 그려지고 버튼이 반응하게 된 뒤에 누른다. */
const open = (page: import("@playwright/test").Page) => page.goto("/", { waitUntil: "networkidle" });

test("첫 화면에서 견적 문자 입력창이 먼저 열리고, 붙여 넣으면 바로 판정한다", async ({ page }) => {
  await open(page);
  const box = page.getByRole("textbox", { name: "업체가 보낸 견적 문자" });
  await expect(box).toBeVisible();
  await expect(page.getByRole("button", { name: "빨간펜 받기" })).toBeVisible();
  // 예시 견적은 입력창 아래 버튼으로 연다. 처음에는 예시 문자가 펼쳐져 있지 않다.
  await expect(page.getByText("예시 견적 문자")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "예시 견적으로 먼저 보기" })).toBeVisible();

  await box.fill(LETTER);
  await page.getByRole("button", { name: "빨간펜 받기" }).click();

  await expect(page.getByRole("button", { name: "결재 문서용 복사" })).toBeVisible();
  await expect(page.getByText(/포장이사 5톤/).first()).toBeVisible();
  await expect(page.locator("mark").first()).toBeVisible();
  await expect(page.getByText("세금계산서는 되고?")).toBeVisible();
  await expect(page.getByRole("button", { name: /조정 문자 복사|포함 항목 묻는 문자 복사/ })).toBeVisible();
});

test("금액만 적기도 그대로 되고, 견적 문자 붙여 넣기로 돌아오면 입력창이 열린다", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "금액만 적기" }).click();
  await expect(page.getByLabel("받은 견적 금액, 만 원 단위")).toBeVisible();
  await expect(page.getByRole("button", { name: "결재 문서용 복사" })).toBeVisible();

  await page.getByRole("button", { name: "견적 문자 붙여 넣기" }).click();
  await expect(page.getByRole("textbox", { name: "업체가 보낸 견적 문자" })).toBeVisible();
  await expect(page.getByRole("button", { name: "빨간펜 받기" })).toBeVisible();
});

test("예시 견적은 입력창 아래에서 열고, 다른 예시와 내 문자 입력으로 오간다", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "예시 견적으로 먼저 보기" }).click();

  await expect(page.getByText("예시 견적 문자")).toBeVisible();
  await expect(page.getByText("부산 30평 입주청소")).toBeVisible();
  await expect(page.getByRole("button", { name: "다른 예시 보기" })).toBeVisible();
  await expect(page.getByRole("button", { name: "내가 받은 견적 문자 넣기" })).toBeVisible();
  await expect(page.getByRole("button", { name: "고치기" })).toBeVisible();
  await expect(page.getByRole("button", { name: "결재 문서용 복사" })).toBeVisible();

  await page.getByRole("button", { name: "다른 예시 보기" }).click();
  await expect(page.getByText(/부산 5톤 포장이사/)).toBeVisible();

  await page.getByRole("button", { name: "내가 받은 견적 문자 넣기" }).click();
  await expect(page.getByRole("textbox", { name: "업체가 보낸 견적 문자" })).toBeVisible();
});

test("이번 주 시세 변동 요약이 입력창 아래에 먼저 오고, 시세판과 주간 비교로 이어진다", async ({ page }) => {
  await open(page);
  const week = page.locator("section[aria-labelledby='week-change']");
  const heading = week.getByRole("heading", { name: "이번 주 시세 변동" });
  await expect(heading).toBeVisible();
  await expect(heading).toBeInViewport();
  await expect(week.getByText(/새로 측정합니다/)).toBeVisible();
  await expect(week.getByText(/순위는 \d+곳이 바뀌었습니다/)).toBeVisible();

  // 입력창보다 아래, 상세 섹션(#board, #weekly)보다는 위에 있다.
  const order = await page.evaluate(() => {
    const a = document.querySelector("#week-change")!;
    const input = document.querySelector("main textarea")!;
    const board = document.querySelector("#board")!;
    const weekly = document.querySelector("#weekly")!;
    const after = (x: Node, y: Node) => !!(x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING);
    return { afterInput: after(input, a), beforeBoard: after(a, board), beforeWeekly: after(a, weekly) };
  });
  expect(order).toEqual({ afterInput: true, beforeBoard: true, beforeWeekly: true });

  await week.getByRole("link", { name: /이번 주 시세판/ }).click();
  await expect(page).toHaveURL(/#board$/);
  await expect(page.locator("#board")).toBeInViewport();

  await open(page);
  await page.locator("section[aria-labelledby='week-change']").getByRole("link", { name: /순위가 바뀐 업체/ }).click();
  await expect(page).toHaveURL(/#weekly$/);
  await expect(page.locator("#weekly")).toBeInViewport();
});
