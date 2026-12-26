import { expect, test } from "@playwright/test";

/** 공유용 「AI 가격 폭로」 카드와 /expose 상세 */
test("AI 가격 폭로 카드에 세 숫자가 보이고 한 줄 요약을 복사한다", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/expose");
  await expect(page.getByRole("heading", { level: 1, name: "AI 가격 폭로" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /AI 6곳이 부른 견적, 어디까지 다를까\?/ })).toBeVisible();
  await expect(page.getByText("출장·세팅비").first()).toBeVisible();
  await expect(page.getByText("10.0배").first()).toBeVisible();
  await expect(page.getByText("번호 불일치 업체")).toBeVisible();
  await expect(page.getByText("같은 AI가 같은 업체에 다른 번호를 준 곳").last()).toBeVisible();

  await page.getByRole("button", { name: "한 줄 요약 복사" }).click();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain("10.0배");
  expect(text).toContain("다른 번호를 준 곳 12곳");
  expect(text).toContain("41개(18.6%)");
  expect(text).toContain("38건(11.3%)");
  expect(text).toContain("출처: GenRank.com");
  expect(text).toContain("/expose");
  await expect(page.getByText("한 줄 요약과 링크를 복사했습니다")).toBeVisible();
});

test("/expose 상세에 격차 순위·번호 불일치 전체 목록·‘~부터’ 분포가 있다", async ({ page }) => {
  await page.goto("/expose");
  await page.getByRole("heading", { name: "같은 항목·지역 질문에서 AI별 가격 격차" }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("link", { name: /질문 원문/ }).first()).toBeVisible();
  // 같은 AI가 같은 업체에 번호 3개를 준 대표 사례
  await expect(page.getByText("무진노무법인")).toBeVisible();
  await expect(page.getByText("062-400-3330, 1588-0620, 1588-6546")).toBeVisible();
  await expect(page.getByText("18.6%").first()).toBeVisible();
  // 010 개인 번호는 싣지 않는다.
  expect(await page.locator("main").innerText()).not.toMatch(/01\d-\d{3,4}-\d{4}/);
});

test("/expose 머리말에 제목·설명·대표 주소·공유 그림이 있고 그림이 열린다", async ({ request }) => {
  const html = await (await request.get("/expose", { headers: { "User-Agent": "Twitterbot" } })).text();
  const meta = (name: string) => html.match(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`))?.[1].replaceAll("&amp;", "&") ?? "";
  expect(html).toMatch(/<title>AI 가격 폭로: 같은 질문에 AI 6곳이 부른 값, 어디까지 다를까\? \| 반려방지<\/title>/);
  expect(meta("description")).toContain("출처: GenRank.com");
  expect(html).toContain('rel="canonical" href="http://localhost:3000/expose"');
  expect(meta("og:url")).toBe("http://localhost:3000/expose");
  expect(meta("og:description")).toBe(meta("description"));
  expect(meta("twitter:card")).toBe("summary_large_image");
  const image = meta("og:image");
  expect(image).toContain("/api/og?expose=1");
  const { pathname, search } = new URL(image);
  const res = await request.get(pathname + search);
  expect(res.headers()["content-type"]).toContain("image/png");
});

test("첫 화면에 AI 가격 폭로 카드가 있고 누르면 /expose로 간다", async ({ page }) => {
  await page.goto("/");
  const heading = page.getByRole("heading", { name: /AI 6곳이 부른 견적, 어디까지 다를까\?/ });
  await heading.scrollIntoViewIfNeeded();
  await expect(heading).toBeVisible();
  await page.getByRole("link", { name: /전체 보기/ }).click();
  await expect(page).toHaveURL(/\/expose$/);
});

test("좁은 휴대폰 화면에서도 /expose와 첫 화면 카드가 옆으로 넘치지 않는다", async ({ page }) => {
  for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    for (const path of ["/expose", "/"]) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${path} ${width}px`).toBe(0);
    }
  }
});
