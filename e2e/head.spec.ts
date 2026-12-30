import { expect, test } from "@playwright/test";

/** 검색과 공유에 쓰는 정보. 페이지마다 자기 내용이어야 한다. */
const PAGES = ["/", "/check", "/q/bookkeeping", "/q/move-in-cleaning/busan", "/c/pest-control", "/c/pest-control/daegu", "/c/pest-control/busan/세스코", "/c/pest-control/busan/세스코/reply", "/b/세스코"];

test("페이지마다 제목, 설명, 대표 주소, 공유 그림이 있고 서로 겹치지 않는다", async ({ request }) => {
  const heads = await Promise.all(PAGES.map(async (path) => {
    const html = await (await request.get(path)).text();
    const meta = (name: string) => html.match(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`))?.[1].replaceAll("&amp;", "&") ?? "";
    const head = { path, title: html.match(/<title>([^<]*)/)?.[1] ?? "", description: meta("description"), image: meta("og:image"), url: meta("og:url") };
    for (const [key, value] of Object.entries(head)) expect(value, `${path} ${key}`).not.toBe("");
    expect(meta("og:description"), path).toBe(head.description);
    expect(meta("twitter:card"), path).toBe("summary_large_image");
    return head;
  }));
  // 답 쓰기의 그림은 그 업체의 판정 그림을 함께 쓴다.
  for (const key of ["title", "description", "url"] as const) expect(new Set(heads.map((h) => h[key])).size, key).toBe(PAGES.length);
  expect(new Set(heads.map((h) => h.image)).size).toBe(PAGES.length - 1);
  for (const { image, path } of heads) {
    const { pathname, search } = new URL(image);
    const r = await request.get(pathname + search);
    expect(r.headers()["content-type"], path).toContain("image/png");
  }
});

test("자바스크립트 없이 받은 첫 HTML에 본문이 보이고, 메타태그는 head 안에 있다", async ({ request, browser }) => {
  for (const path of PAGES) {
    const html = await (await request.get(path)).text();
    const head = html.slice(0, html.indexOf("</head>"));
    for (const tag of ["<title>", 'name="description"', 'property="og:image"']) expect(head, path).toContain(tag);
    // 숨겨 두었다가 스크립트로 끼워 넣는 조각이 없어야 한다.
    expect(html, path).not.toContain('<div hidden id="S:');
    expect(html, path).not.toContain("GenRank 응답이 늦어지고 있습니다");
  }
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  // 답 쓰기는 이 브라우저에 쓰던 답을 읽어야 시작하는 화면이라 본문 길이를 보지 않는다.
  for (const path of PAGES.filter((p) => !p.endsWith("/reply"))) {
    await page.goto(path);
    await expect(page.locator("h1"), path).toBeVisible();
    expect((await page.locator("main").innerText()).length, path).toBeGreaterThan(200);
    await expect(page.locator("main").getByText(/측정 주/).first(), path).toBeVisible();
  }
  await context.close();
});

test("첫 화면에서 지역 질문 56개의 주소가 모두 이어진다", async ({ request }) => {
  const html = await (await request.get("/")).text();
  const list = html.slice(html.indexOf('id="regions"'));
  const paths = new Set([...list.matchAll(/href="(\/c\/[a-z-]+\/[a-z-]+)"/g)].map((m) => m[1]));
  expect(paths.size).toBe(56);
  for (const path of ["/c/pest-control/daegu", "/c/cleaning/busan"]) expect((await request.get(path)).status(), path).toBe(200);
});

test("첫 화면의 자료마다 바로 옆에 측정 주가 있고, 다시 올 날이 스크롤 없이 보인다", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/측정 주: \d{4}-\d{2}-\d{2}/).first()).toBeInViewport();
  await expect(page.getByText(/저장하면 \d+월 \d+일에 다시 찍습니다/)).toBeInViewport();
  await expect(page.getByRole("button", { name: "내가 받은 견적 문자 넣기" })).toBeInViewport({ ratio: 1 });
  for (const id of ["kept", "vat", "papers", "board", "raw", "weekly", "finding"]) await expect(page.locator(`section[aria-labelledby=${id}]`).getByText(/측정 주: \d{4}-\d{2}-\d{2}/).first(), id).toBeVisible();
  await page.getByRole("link", { name: "이 견적 저장하고 다시 확인하기" }).click();
  await expect(page.getByLabel("저장하고 다음 주에 다시 견주기")).toBeInViewport();
});
