import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  // 카드 이미지는 링크 미리보기가 읽어야 하므로 열어 둔다.
  return { rules: { userAgent: "*", allow: ["/", "/api/card", "/api/boss", "/api/og"], disallow: "/api/" }, sitemap: `${SITE_URL}/sitemap.xml` };
}
