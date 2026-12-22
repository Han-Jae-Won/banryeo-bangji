import type { MetadataRoute } from "next";
import { catalog, snapshotEditions } from "@/lib/genrank/load";
import { brandPath, categoryPath, questionPath, resultPath, vendorKey } from "@/lib/labels";
import { SITE_URL } from "@/lib/site";

/** 업종, 질문, 브랜드, 그리고 업종별 전국 상위 업체의 지역 기안 */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = new Set(["/", "/check"]);
  for (const c of catalog.categories) {
    paths.add(categoryPath(c.key));
    for (const r of c.regions) paths.add(questionPath(c.key, r));
  }
  for (const { category, regions } of snapshotEditions().editions) {
    for (const v of category.vendors) {
      if (!v.slug) continue;
      paths.add(brandPath(v));
      if ((v.ranks.at(-1) ?? 99) <= 3) for (const r of regions) paths.add(resultPath({ category: category.category, region: r.region, vendor: vendorKey(v) }));
    }
  }
  return [...paths].map((p) => ({ url: SITE_URL + p, changeFrequency: "weekly" }));
}
