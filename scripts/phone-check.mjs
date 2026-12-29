/**
 * 실제 브라우저로 화면을 열어 휴대폰 배치를 재고 docs/phone-check.md에 적는다.
 *   npm run build && npm start 뒤에
 *   npx -y -p playwright node scripts/phone-check.mjs [http://localhost:3000]
 */
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";

const { chromium } = createRequire(import.meta.url)("playwright");
const host = process.argv[2] ?? "http://localhost:3000";
const SIZES = [[320, 568, "아주 작은 폰"], [360, 740, "작은 폰"], [390, 844, "기준 폰"], [430, 932, "큰 폰"], [768, 1024, "태블릿"], [1280, 900, "컴퓨터"]];
const PAGES = ["/", "/week", "/facts", "/q/move-in-cleaning/busan?p=480000&n=30", "/c/pest-control/daegu", "/check", "/c/pest-control/busan/세스코/reply"];

const browser = await chromium.launch();
const measure = () => {
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden" && !e.closest(".sr-only"); };
  // 체크 상자는 글과 함께 묶은 줄 전체가 눌린다.
  const taps = [...document.querySelectorAll("main a, main button, main input, main select, main summary, main textarea")].map((e) => (e.type === "checkbox" && e.closest("label")) || e).filter(seen);
  // 문장 속 링크는 글줄 높이를 따르므로 따로 센다 (WCAG 2.5.8의 예외).
  const inline = (e) => e.tagName === "A" && getComputedStyle(e).display === "inline";
  const texts = [...document.querySelectorAll("main *")].filter((e) => seen(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  return {
    over: document.documentElement.scrollWidth - innerWidth,
    taps: taps.filter((e) => !inline(e)).length,
    low: taps.filter((e) => !inline(e) && e.getBoundingClientRect().height < 43.5).map((e) => (e.textContent || e.getAttribute("aria-label") || e.tagName).trim().slice(0, 20)),
    small: Math.min(...texts.map((e) => parseFloat(getComputedStyle(e).fontSize))),
  };
};
const rows = await Promise.all(SIZES.map(async ([width, height, name]) => {
  const context = await browser.newContext({ viewport: { width, height }, locale: "ko-KR" });
  const out = [];
  for (const path of PAGES) {
    const page = await context.newPage();
    await page.goto(host + path, { waitUntil: "networkidle" });
    await page.locator("main h1").first().waitFor();
    out.push({ width, name, path, ...await page.evaluate(measure) });
  }
  await context.close();
  return out;
}));

/** 첫 화면에서 스크롤 없이 보이는 것, 본문 크기, 글자와 바탕의 명암비 */
const first = () => {
  const rgb = (c) => { const x = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data]; };
  const light = ([r, g, b]) => [r, g, b].map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const back = (e) => { for (let n = e; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c[3] === 255) return c; } return [255, 255, 255]; };
  const texts = [...document.querySelectorAll("main *")].filter((e) => e.getBoundingClientRect().height > 0 && !e.closest(".sr-only, svg, [aria-hidden=true]") && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  const ratios = texts.map((e) => { const [a, b] = [light(rgb(getComputedStyle(e).color)), light(back(e))].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05); });
  const button = document.querySelector("main button.bg-seal").getBoundingClientRect();
  const letter = document.querySelector(".letter").getBoundingClientRect();
  const sample = document.querySelector("main button[aria-label='예시 견적으로 먼저 보기']").getBoundingClientRect();
  return { over: document.documentElement.scrollWidth - innerWidth, letter: Math.round(letter.bottom), button: Math.round(button.bottom), sample: Math.round(sample.bottom), tall: Math.round(button.height), body: getComputedStyle(document.querySelector(".letter p, textarea.letter")).fontSize, contrast: Math.min(...ratios).toFixed(1) };
};
const phones = await Promise.all([[360, 740], [390, 844], [430, 932]].map(async ([width, height]) => {
  const view = await browser.newPage({ viewport: { width, height }, locale: "ko-KR" });
  await view.goto(host, { waitUntil: "networkidle" });
  await view.addStyleTag({ content: "main p[role=status].mb-3 { display: none }" });
  return { width, height, ...await view.evaluate(first) };
}));

const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: "ko-KR" });
await page.goto(host, { waitUntil: "networkidle" });
// 저장본 안내가 떠 있으면 평소 배치가 아니므로 빼고 잰다.
await page.addStyleTag({ content: "main p[role=status].mb-3 { display: none }" });
const PARTS = [
  ["제목", "main h1"], ["한 줄 설명", "main h1 + p"], ["넣는 방법 고르기", "[aria-label='견적 넣는 방법']"], ["견적 문자 입력창", "main textarea.letter"], ["빨간펜 받기", "main button.bg-seal"],
  ["예시 견적으로 먼저 보기", "main button[aria-label='예시 견적으로 먼저 보기']"], ["예시 견적의 판정(상자)", "section[aria-labelledby='example']"], ["견적 포렌식(상자)", "section[aria-labelledby='forensics']"], ["데이터 인사이트(상자)", "section[aria-labelledby='insights']"], ["출처와 근거(상자)", "section[aria-labelledby='sources']"], ["도시만 바꿔 물은 값(상자)", "section[aria-labelledby='same']"], ["이번 주 시세 변동(상자)", "section[aria-labelledby='week-change']"],
  ["비교견적함", "#box"], ["다른 할 일", "nav[aria-label='다른 할 일']"],
];
const parts = await page.evaluate((list) => list.map(([name, css]) => {
  const e = document.querySelector(css);
  const r = e.getBoundingClientRect(), s = getComputedStyle(e);
  return { name, y: Math.round(r.top + scrollY), h: Math.round(r.height), w: Math.round(r.width), font: `${s.fontFamily.split(",")[0].replaceAll('"', "")} ${parseFloat(s.fontSize)}px ${s.fontWeight}` };
}), PARTS);
await browser.close();

const all = rows.flat();
writeFileSync("docs/phone-check.md", `# 휴대폰 화면을 잰 값

\`scripts/phone-check.mjs\`가 Chromium으로 열어 잰 값입니다. 손으로 고치지 않습니다.

## 휴대폰 세 크기의 첫 화면

| 화면 | 옆으로 넘침 | 견적 문자 입력창이 끝나는 곳 | [빨간펜 받기]가 끝나는 곳 | [예시 보기]가 끝나는 곳 | 스크롤 없이 보임 | 버튼 높이 | 본문 글자 | 가장 낮은 명암비 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
${phones.map((p) => `| ${p.width}×${p.height} | ${Math.max(0, p.over)}px | ${p.letter}px | ${p.button}px | ${p.sample}px | ${p.sample <= p.height ? "예시 보기까지" : p.button <= p.height ? "입력창까지" : "일부"} | ${p.tall}px | ${p.body} | ${p.contrast}:1 |`).join("\n")}

## 첫 화면을 위에서부터 (390×844)

| 무엇 | 위에서 | 높이 | 폭 | 글자 | 스크롤 없이 |
| --- | --- | --- | --- | --- | --- |
${parts.map((p) => `| ${p.name} | ${p.y}px | ${p.h}px | ${p.w}px | ${p.font} | ${p.y + Math.min(p.h, 60) <= 844 ? "보임" : "아래"} |`).join("\n")}

## 화면 폭 여섯, 페이지 일곱

문장 속 링크는 글줄 높이를 따르므로 누르는 곳에서 뺐습니다.

| 화면 | 페이지 | 옆으로 넘침 | 누르는 곳 | 44px보다 낮은 곳 | 가장 작은 글자 |
| --- | --- | --- | --- | --- | --- |
${all.map((r) => `| ${r.width}px ${r.name} | \`${r.path}\` | ${r.over > 0 ? `${r.over}px` : "없음"} | ${r.taps}곳 | ${r.low.length}곳 | ${r.small}px |`).join("\n")}
`);
for (const r of all) if (r.over > 0 || r.low.length || r.small < 12) console.log(r.width, r.path, "넘침", r.over, "낮은 곳", r.low, "작은 글자", r.small);
console.table(parts);
