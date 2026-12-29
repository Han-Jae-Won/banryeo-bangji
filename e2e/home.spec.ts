import { expect, test } from "@playwright/test";

const LETTER = "부산 5톤 포장이사 총 170만원입니다. 선금 30% 입금, 사다리차 별도, 현장 짐 많으면 추가될 수 있어요. 현금가입니다.";
/** 첫 화면은 여러 조각을 나눠 그리므로, 다 그려지고 버튼이 반응하게 된 뒤에 누른다. */
const open = (page: import("@playwright/test").Page) => page.goto("/", { waitUntil: "networkidle" });

test("첫 화면에서 견적 문자 입력창이 먼저 열리고, 붙여 넣으면 바로 판정한다", async ({ page }) => {
  await open(page);
  const box = page.getByRole("textbox", { name: "업체가 보낸 견적 문자" });
  await expect(box).toBeVisible();
  await expect(page.getByRole("button", { name: "빨간펜 받기" })).toBeVisible();
  // 누르지 않아도 예시 문자의 실제 판정과 다음 할 일이 입력창 아래에 보인다.
  const example = page.locator("section[aria-labelledby='example']");
  await expect(example.getByText(/비쌉니다|보통 범위/).first()).toBeVisible();
  await expect(example.getByRole("heading", { name: "2. 견적 포렌식" })).toBeVisible();
  // 예시 견적은 입력창 아래 버튼으로 연다. 처음에는 예시 문자가 펼쳐져 있지 않다.
  await expect(page.getByText("예시 견적 문자")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "예시 견적으로 먼저 보기" })).toBeVisible();

  await box.fill(LETTER);
  await page.getByRole("button", { name: "빨간펜 받기" }).click();

  await expect(example).toHaveCount(0);
  await expect(page.getByRole("button", { name: "결재 문서용 복사" })).toBeVisible();
  await expect(page.getByText(/포장이사 5톤/).first()).toBeVisible();
  await expect(page.locator("mark").first()).toBeVisible();
  await expect(page.getByText("세금계산서는 되고?")).toBeVisible();
  await expect(page.getByRole("button", { name: /조정 문자 복사|조건 묻는 문자 복사/ })).toBeVisible();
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

test("이번 주 시세 변동은 입력창 아래에 있고, 시세판과 주간 비교 페이지로 이어진다", async ({ page }) => {
  await open(page);
  const week = page.locator("section[aria-labelledby='week-change']");
  await expect(week.getByRole("heading", { name: "이번 주 시세 변동" })).toBeVisible();
  await expect(week.getByText(/새로 측정합니다/)).toBeVisible();
  await expect(week.getByText(/순위는 \d+곳이 바뀌었습니다/)).toBeVisible();
  await week.getByRole("link", { name: /이번 주 시세판/ }).click();
  await expect(page).toHaveURL(/\/week#board$/);
  await expect(page.locator("#board")).toBeInViewport();
});

test("순위가 바뀐 업체 목록으로 이어진다", async ({ page }) => {
  await open(page);
  await page.locator("section[aria-labelledby='week-change']").getByRole("link", { name: /순위가 바뀐 업체/ }).click();
  await expect(page).toHaveURL(/\/week#weekly$/);
  await expect(page.locator("#weekly")).toBeInViewport();
});

test("결재를 막는 말 네 가지를 센 결과에 측정 주와 답변 원문, 공식 기준이 함께 있다", async ({ page }) => {
  await page.goto("/facts", { waitUntil: "networkidle" });
  const terms = page.locator("section[aria-labelledby='terms']");
  await expect(terms.getByText(/측정 주: \d{4}-\d{2}-\d{2} 시작/)).toBeVisible();
  await expect(terms.locator("a[href*='genrank.com/ko-kr/q/']").first()).toBeVisible();
  await expect(terms.locator("a[href*='easylaw.go.kr']")).toBeVisible();
});

test("판정한 뒤 다시 볼 날을 달력 파일로 받는다", async ({ page, request }) => {
  await open(page);
  await page.getByRole("button", { name: "예시 견적으로 먼저 보기" }).click();
  const href = await page.getByRole("link", { name: /재확인, 달력에 넣기/ }).getAttribute("href");
  const r = await request.get(href!);
  expect(r.headers()["content-type"]).toContain("text/calendar");
});

test("예전 도전장 링크는 부장 체험으로 이어지고, 새 기안도 열린다", async ({ page }) => {
  await page.goto("/?s=3&a=11111&w=2026-12-20");
  await expect(page).toHaveURL(/\/boss\?s=3/);
  await expect(page.getByText("결재할 기안 1/5")).toBeVisible();
});

test("짚은 말의 체크를 풀면 업체에 보낼 문자에서 그 문장이 빠진다", async ({ page }) => {
  await open(page);
  const example = page.locator("section[aria-labelledby='example']");
  const message = example.locator("h4:text('업체에 보낼 문자') + p");
  await expect(message).toContainText("일반과세자인지");
  await example.getByRole("checkbox", { name: /부가세 별도/ }).uncheck();
  await expect(message).not.toContainText("일반과세자인지");
});

test("도시만 바꿔 물은 값마다 그 도시 질문의 GenRank 원문이 붙는다", async ({ page }) => {
  await open(page);
  const links = page.locator("section[aria-labelledby='same'] a[href*='genrank.com/ko-kr/q/']");
  expect(await links.count()).toBeGreaterThan(1);
});

test("검토 보고서의 다섯 부분이 첫 화면에 순서대로 있고, 분포 막대를 누르면 그 값의 출처만 남는다", async ({ page }) => {
  await open(page);
  const example = page.locator("section[aria-labelledby='example']");
  await expect(example.getByRole("heading", { level: 3 })).toHaveText(["1. 가격 적정성", "2. 견적 포렌식", "3. 데이터 인사이트", "4. 출처와 근거", "5. 최종 검토 의견"]);
  const sources = example.locator("section[aria-labelledby='sources']");
  await expect(sources.locator("a[href*='genrank.com/ko-kr/q/']").first()).toBeVisible();
  const bar = example.locator("figure button:enabled").first();
  const count = await bar.locator("span").first().innerText();
  await bar.click();
  await expect(sources.getByText(`고른 칸의 값 ${count}개`)).toBeVisible();
  await sources.getByRole("button", { name: "모두 보기" }).click();
  await expect(sources.getByText(/고른 칸의 값/)).toHaveCount(0);
});

test("저장한 견적에는 확인할 조건의 이름만 남고, 붙여 넣은 문자는 남지 않는다", async ({ page }) => {
  await open(page);
  await page.getByRole("textbox", { name: "업체가 보낸 견적 문자" }).fill(LETTER);
  await page.getByRole("button", { name: "빨간펜 받기" }).click();
  await page.getByRole("button", { name: "넣기", exact: true }).click();
  await expect(page.locator("#box").getByText(/확인할 것 \d+개/)).toBeVisible();
  const saved = await page.evaluate(() => JSON.stringify(localStorage));
  expect(saved).toContain("현장 추가비");
  expect(saved).not.toContain("짐 많으면");
});
