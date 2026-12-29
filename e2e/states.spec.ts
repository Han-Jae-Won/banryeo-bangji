import { expect, test, type Page } from "@playwright/test";

const pickOther = async (page: Page) => {
  await page.goto("/q/bookkeeping");
  await page.getByLabel("견적 종류").selectOption("pest-once");
};
const retry = (page: Page) => page.getByRole("button", { name: "다시 불러오기" });

test("서버 오류를 알리고, 다시 불러오면 판정이 나온다", async ({ page }) => {
  let broken = true;
  await page.route("**/api/quotes?*", (r) => (broken ? r.fulfill({ status: 500 }) : r.continue()));
  await pickOther(page);
  await expect(page.getByText("자료를 불러오지 못했습니다")).toBeVisible();
  broken = false;
  await retry(page).click();
  await expect(page.getByText("자료를 불러오지 못했습니다")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "결재 문서용 복사" })).toBeVisible();
});

test("인터넷이 끊기면 끊겼다고 알린다", async ({ page, context }) => {
  await page.goto("/q/bookkeeping");
  await expect(page.getByLabel("견적 종류")).toBeVisible();
  await context.setOffline(true);
  await page.getByLabel("견적 종류").selectOption("pest-once");
  await expect(page.getByText("인터넷이 끊겨 있습니다")).toBeVisible();
  await expect(retry(page)).toBeVisible();
});

test("느리면 기다리는 중이라고, 한도를 넘으면 너무 늦다고 알린다", async ({ page }) => {
  // 15초 한도를 4초로 줄여, 3초 뒤의 늦어진다는 안내와 한도를 넘긴 안내를 모두 본다.
  await page.addInitScript(() => { const real = AbortSignal.timeout.bind(AbortSignal); AbortSignal.timeout = () => real(4_000); });
  await page.route("**/api/quotes?*", () => { /* 답하지 않는다 */ });
  await pickOther(page);
  await expect(page.getByText("AI 답변에서 값을 찾는 중입니다")).toBeVisible();
  await expect(page.getByText(/평소보다 늦어지고 있습니다/)).toHaveCSS("opacity", "1");
  await expect(page.getByText("응답이 너무 늦습니다")).toBeVisible();
});

test("값이 없으면 빈 화면 대신 견줄 값이 없다고 알린다", async ({ page }) => {
  await page.route("**/api/quotes?*", (r) => r.fulfill({ json: { item: "pest-once", week: "2026-12-20", quotes: [], extras: [], status: { source: "live" } } }));
  await pickOther(page);
  await expect(page.getByText("이번 주에는 견줄 값이 없습니다")).toBeVisible();
});

test("업체 목록과 비교견적함도 같은 안내를 쓴다", async ({ page }) => {
  await page.route(/\/api\/(options|quotes)\?/, (r) => r.fulfill({ status: 503 }));
  await page.goto("/check");
  await page.getByRole("radio", { name: "방역·해충방제" }).check();
  await page.getByRole("radio", { name: "부산광역시" }).check();
  await expect(page.getByText("자료를 불러오지 못했습니다")).toBeVisible();
  await page.goto("/");
  await page.getByRole("button", { name: "예시 세 장으로 미리 보기" }).click();
  await expect(page.locator("#box").getByText("자료를 불러오지 못했습니다")).toBeVisible();
});
