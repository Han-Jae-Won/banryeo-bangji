import type { MetadataRoute } from "next";
import { snapshotHome } from "@/lib/genrank/load";
import { resultPath } from "@/lib/labels";
import { SITE_URL } from "@/lib/site";

/** 첫 화면과, 업종별 전국 1위를 지역마다 점검한 결과 */
export default function sitemap(): MetadataRoute.Sitemap {
  const { gaps } = snapshotHome();
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/check`, changeFrequency: "monthly", priority: 0.8 },
    ...gaps.flatMap((g) => g.regions.map((r) => ({
      url: `${SITE_URL}${resultPath({ category: g.category, region: r.region, vendor: g.leader.id })}`.replaceAll("&", "&amp;"),
      changeFrequency: "weekly" as const,
    }))),
  ];
}
