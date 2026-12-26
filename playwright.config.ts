import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

const PORT = 3100;
/** 브라우저가 미리 깔린 작업 환경에서는 그것을 쓰고, 없으면 `npx playwright install chromium`으로 받은 것을 쓴다. */
const installed = "/opt/pw-browsers/chromium";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: `http://localhost:${PORT}`, locale: "ko-KR", viewport: { width: 390, height: 844 },
    launchOptions: existsSync(installed) ? { executablePath: installed } : {},
  },
  webServer: {
    command: `npm start -- -p ${PORT}`, url: `http://localhost:${PORT}/check`, reuseExistingServer: !process.env.CI,
    // 키를 비우면 저장해 둔 실제 응답으로 돌아, 시험이 GenRank 호출량을 쓰지 않고 늘 같은 자료를 본다.
    env: { GENRANK_API_KEY: "" },
  },
});
