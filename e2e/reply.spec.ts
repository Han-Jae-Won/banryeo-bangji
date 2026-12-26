import { expect, test, type Page } from "@playwright/test";

const PATH = "/c/pest-control/busan/세스코";
const next = (page: Page) => page.getByRole("button", { name: "다음", exact: true });

test("점검 결과에서 답 네 개와 결정까지 쓰고 한 번에 복사한다", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(PATH);
  await page.getByRole("link", { name: "부장님께 드릴 답 쓰기" }).click();
  await expect(page.getByRole("heading", { name: /예시: 사무실 정수기/ })).toBeVisible();
  await page.getByRole("button", { name: "내 답 쓰기" }).click();

  // 한 번에 질문 하나만 크게 보인다.
  await expect(page.getByRole("heading", { level: 1, name: "“지난주에도 그랬어?”" })).toBeVisible();
  await expect(page.getByLabel("내 답")).toHaveCount(1);
  await page.getByText("부장님이 왜 물어볼까요?").click();
  await expect(page.getByText(/이번 주에만 반짝/)).toBeVisible();

  // 문장 틀의 빈칸과 흐린 말을 짚는다.
  await page.getByRole("button", { name: /이 문장 틀 넣고/ }).click();
  await expect(page.getByLabel("내 답")).toHaveValue(/AI 답변 기록은/);
  await expect(page.getByText(/되물을 만한 말/)).toBeVisible();
  await page.getByLabel("내 답").fill("조만간 정하겠습니다.");
  await expect(page.locator("mark")).toHaveText("조만간");
  await page.getByLabel("내 답").fill("첫째 답입니다.");
  await expect(page.locator("mark")).toHaveCount(0);
  await page.getByLabel(/이어서 이렇게 물으면/).fill("첫째 꼬리 답입니다.");

  // 키보드만으로 다음 질문으로 가고, Enter만 누르면 줄이 바뀐다.
  await page.getByLabel("내 답").press("Control+Enter");
  await expect(page.getByRole("heading", { level: 1, name: "“다른 AI도 그래?”" })).toBeVisible();
  await expect(page.getByLabel("내 답")).toBeFocused();
  await page.keyboard.type("둘째");
  await page.keyboard.press("Enter");
  await page.keyboard.type("줄");
  await expect(page.getByLabel("내 답")).toHaveValue("둘째\n줄");

  await next(page).click();
  await page.getByLabel("내 답").fill("셋째 답입니다.");
  await next(page).click();
  await next(page).click();
  await page.getByRole("radio", { name: /한쪽 글만/ }).check();
  await page.getByLabel("보완할 근거 한 줄").fill("거래처에 전화하기");
  await next(page).click();
  await page.getByLabel("원하는 결정과 기한").fill("12월 30일까지 승인 부탁드립니다.");
  await page.getByRole("button", { name: "마무리" }).click();

  // 빠진 답을 짚고, 누르면 그 질문으로 간다.
  await page.getByRole("button", { name: /한쪽 글만.*비어 있습니다/ }).last().click();
  await page.getByLabel("내 답").fill("넷째 답입니다.");
  await page.getByRole("button", { name: /원하는 결정과 기한/ }).click();
  await page.getByRole("button", { name: "마무리" }).click();
  await expect(page.getByRole("heading", { name: "이대로 올리셔도 됩니다" })).toBeVisible();

  await page.getByRole("button", { name: "질문과 답 모두 복사" }).click();
  const text = (await page.evaluate(() => navigator.clipboard.readText())).replaceAll("\r\n", "\n");
  expect(text).toMatch(/지난주에도 그랬어\?\n첫째 답입니다\.[\s\S]*첫째 꼬리[\s\S]*둘째\n줄[\s\S]*셋째[\s\S]*넷째[\s\S]*부탁드리는 결정과 기한\n12월 30일까지 승인 부탁드립니다\.$/);
  expect(text).not.toContain("거래처에 전화하기");

  await page.getByText("판결문 한 장으로 정리해 보기").click();
  await expect(page.getByRole("article", { name: "판결문" })).toContainText("12월 30일까지 승인 부탁드립니다.");
});

test("새로고침하거나 닫았다 열어도 쓰던 단계에서 이어 쓴다", async ({ page, context }) => {
  await page.goto(`${PATH}/reply`);
  await page.getByRole("button", { name: "내 답 쓰기" }).click();
  await next(page).click();
  await page.getByLabel("내 답").fill("쓰다 만 답");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "“다른 AI도 그래?”" })).toBeVisible();
  await expect(page.getByLabel("내 답")).toHaveValue("쓰다 만 답");
  await page.close();

  const again = await context.newPage();
  await again.goto("/check");
  await again.getByRole("link", { name: /4개 중 1개에 답함/ }).click();
  await expect(again.getByLabel("내 답")).toHaveValue("쓰다 만 답");
});

test("반려 이유를 적어 두면 다음 답변서의 점검에 나온다", async ({ page }) => {
  await page.goto(`${PATH}/reply`);
  await page.getByRole("button", { name: "내 답 쓰기" }).click();
  await page.getByRole("button", { name: /원하는 결정과 기한/ }).click();
  await page.getByRole("button", { name: "마무리" }).click();
  await page.getByRole("radio", { name: "반려됨" }).check();
  await page.getByLabel("반려된 이유 한 줄").fill("비교 견적이 없다고 하심");

  await page.goto("/c/pest-control/daegu/세스코/reply");
  await page.getByRole("button", { name: "내 답 쓰기" }).click();
  await page.getByRole("button", { name: /가장 자신 없는 답/ }).click();
  await expect(page.getByText("비교 견적이 없다고 하심")).toBeVisible();
});

test("저장소가 막힌 브라우저에서도 쓸 수 있고, 저장되지 않는다고 알린다", async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error("막힘"); }; });
  await page.goto(`${PATH}/reply`);
  await page.getByRole("button", { name: "내 답 쓰기" }).click();
  await page.getByLabel("내 답").fill("답");
  await expect(page.getByText("이 브라우저에는 저장할 수 없습니다.")).toBeVisible();
  await expect(page.getByLabel("내 답")).toHaveValue("답");
});

test("한국어 음성으로 네 답을 차례로 읽고, 음성이 없으면 없다고 말한다", async ({ page }) => {
  await page.addInitScript(() => {
    const said: string[] = [];
    const list = location.hash === "#none" ? [] : [{ lang: "ko-KR", name: "시험 음성", voiceURI: "t", localService: true }];
    Object.assign(window, { said, SpeechSynthesisUtterance: class { constructor(public text: string) {} } });
    Object.defineProperty(window, "speechSynthesis", { value: {
      getVoices: () => list, addEventListener() {}, removeEventListener() {}, cancel() {},
      speak(u: { text: string; onstart?: () => void; onend?: () => void }) { said.push(u.text); u.onstart?.(); u.onend?.(); },
    } });
  });
  for (const hash of ["", "#none"]) {
    await page.goto("about:blank");
    await page.goto(`${PATH}/reply${hash}`);
    if (!hash) {
      await page.getByRole("button", { name: "내 답 쓰기" }).click();
      await page.getByLabel("내 답").fill("하나입니다. 둘입니다.");
      await next(page).click();
      await page.getByLabel("내 답").fill("셋입니다.");
      await page.getByRole("button", { name: /원하는 결정과 기한/ }).click();
      await page.getByRole("button", { name: "마무리" }).click();
      await page.getByRole("button", { name: "내 답 차례로 읽기" }).click();
      expect(await page.evaluate(() => (window as unknown as { said: string[] }).said)).toEqual(["지난주에도 그랬어?", "하나입니다.", "둘입니다.", "다른 AI도 그래?", "셋입니다."]);
    } else {
      await expect(page.getByText("이 브라우저에는 한국어 음성이 없습니다.")).toBeVisible();
    }
  }
});
