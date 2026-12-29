import type { NextConfig } from "next";

/** 주소에 붙은 값에 따라 달라지는 화면은 따로 그린다. 값이 없는 주소는 완성된 HTML을 바로 보낸다. */
const withQuery = (source: string, keys: string[], destination = `/shared${source}`) =>
  keys.map((key) => ({ source, has: [{ type: "query" as const, key }], destination }));

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // 카드 이미지는 요청 때 글꼴 파일을 읽으므로 배포 묶음에 넣어야 한다.
  outputFileTracingIncludes: { "/api/card": ["./assets/fonts/*.otf"], "/api/boss": ["./assets/fonts/*.otf"] },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  async rewrites() {
    return {
      beforeFiles: [
        ...withQuery("/", ["a", "s"], "/shared/home"),
        ...withQuery("/q/:item", ["p"]),
        ...withQuery("/q/:item/:region", ["p"]),
        ...withQuery("/c/:category/:region/:vendor", ["play", "ask", "sign", "w"]),
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
