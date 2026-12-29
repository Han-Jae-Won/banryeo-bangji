import type { NextConfig } from "next";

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
};

export default nextConfig;
