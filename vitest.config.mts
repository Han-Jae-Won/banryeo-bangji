import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // e2e는 브라우저로 도는 Playwright 시험이다.
  test: { include: ["tests/**/*.test.ts"] },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // 서버 전용 표시는 번들러가 쓰는 것이라 테스트에서는 빈 모듈로 둔다.
      "server-only": fileURLToPath(new URL("./tests/empty.ts", import.meta.url)),
    },
  },
});
