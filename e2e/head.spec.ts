import { expect, test } from "@playwright/test";

/** 검색과 공유에 쓰는 정보. 페이지마다 자기 내용이어야 한다. */
const PAGES = ["/", "/check", "/q/bookkeeping", "/q/move-in-cleaning/busan", "/c/pest-control", "/c/pest-control/daegu", "/c/pest-control/busan/세스코", "/c/pest-control/busan/세스코/reply", "/b/세스코"];

test("페이지마다 제목, 설명, 대표 주소, 공유 그림이 있고 서로 겹치지 않는다", async ({ request }) => {
  const heads = await Promise.all(PAGES.map(async (path) => {
    // 미리보기를 만드는 로봇은 머리말이 다 채워진 글을 받는다.
    const html = await (await request.get(path, { headers: { "User-Agent": "Twitterbot" } })).text();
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
