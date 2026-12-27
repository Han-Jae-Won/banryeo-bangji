import type { NextConfig } from "next";

/** 주소에 붙은 값에 따라 달라지는 화면은 따로 그린다. 값이 없는 주소는 완성된 HTML을 바로 보낸다. */
const withQuery = (source: string, keys: string[]) =>
  keys.map((key) => ({ source, has: [{ type: "query" as const, key }], destination: `/shared${source}` }));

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
        ...withQuery("/boss", ["a", "s"]),
        ...withQuery("/q/:item", ["p"]),
        ...withQuery("/q/:item/:region", ["p"]),
        ...withQuery("/c/:category/:region/:vendor", ["play", "ask", "sign", "w"]),
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  // 부장 체험이 첫 화면에 있을 때 보낸 도전장 링크. 붙은 값은 그대로 따라간다.
  async redirects() {
    return ["a", "s"].map((key) => ({ source: "/", has: [{ type: "query" as const, key }], destination: "/boss", permanent: false }));
  },
};

export default nextConfig;
