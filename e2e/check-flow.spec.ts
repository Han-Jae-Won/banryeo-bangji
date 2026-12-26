import { expect, test } from "@playwright/test";

const QUESTIONS = ["지난주에도 그랬어?", "다른 AI도 그래?", "우리 지역에서도 알아줘?", "한쪽 글만 보고 하는 말 아냐?"];

test("업체를 고르면 네 가지 질문을 거쳐 판정과 사유서까지 이어진다", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/check");
  const send = page.getByRole("button", { name: "부장님께 올리기" });
  await expect(send).toBeDisabled();
  await page.getByRole("radio", { name: "방역·해충방제" }).check();
  await page.getByRole("radio", { name: "부산광역시" }).check();
  await page.getByRole("radio", { name: /세스코/ }).first().check();
  await send.click();

  await expect(page).toHaveURL(/\/c\/pest-control\/busan\//);
  await expect(page.getByText("검토 중")).toBeVisible();
  // 질문은 하나씩 나온 뒤 저절로 판정까지 간다.
  await expect(page.getByRole("heading", { name: "결재에 붙일 선정 사유서" })).toBeVisible({ timeout: 15_000 });
  for (const q of QUESTIONS) await expect(page.getByRole("heading", { name: `“${q}”` })).toBeVisible();

  await page.getByRole("button", { name: "사유서 복사" }).click();
  const memo = await page.evaluate(() => navigator.clipboard.readText());
  for (const q of QUESTIONS) expect(memo).toContain(q);
  expect(memo).toContain("출처: GenRank.com");
});

test("기다리지 않고 결과를 바로 볼 수 있다", async ({ page }) => {
  await page.goto("/c/pest-control/busan/세스코?play=1");
  await page.getByRole("button", { name: "결과 바로 보기" }).click();
  await expect(page.getByRole("heading", { name: "결재에 붙일 선정 사유서" })).toBeVisible();
});

test("부장님이 막힌 질문을 골라 반려하면 그 질문이 담당자에게 보인다", async ({ page }) => {
  await page.goto("/c/pest-control/busan/세스코?ask=1");
  await page.getByRole("button", { name: "반려", exact: true }).click();
  await page.getByRole("button", { name: `“${QUESTIONS[2]}”` }).click();
  await expect(page.getByText(`“${QUESTIONS[2]}” 때문에 반려했습니다.`)).toBeVisible();
  await page.goto("/c/pest-control/busan/세스코?sign=reject-region");
  await expect(page.getByText("부장님이 이 질문에서 반려했습니다.")).toBeVisible();
});
