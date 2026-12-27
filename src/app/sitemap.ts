import type { MetadataRoute } from "next";
import { catalog, snapshotAnswers, snapshotEditions } from "@/lib/genrank/load";
import { brandPath, categoryPath, questionPath, quotePath, resultPath, vendorKey } from "@/lib/labels";
import { ITEMS } from "@/lib/quotes/items";
import { SITE_URL } from "@/lib/site";

/** 견적, 업종, 질문, 브랜드, 그리고 업종별 전국 상위 업체의 지역 기안 */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = new Set(["/", "/check", "/expose", "/week", "/facts", "/boss"]);
  for (const c of catalog.categories) {
    paths.add(categoryPath(c.key));
    for (const r of c.regions) paths.add(questionPath(c.key, r));
  }
  // 지역 페이지는 그 지역 답변에 값이 있을 때만 싣는다.
  for (const i of ITEMS) {
    paths.add(quotePath(i.slug, ""));
    for (const q of snapshotAnswers(i.category).quotes) if (q.item === i.slug && q.region) paths.add(quotePath(i.slug, q.region));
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
