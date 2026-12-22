/**
 * 실제 GenRank 응답으로 src/data/*.json을 다시 만든다.
 *   GENRANK_API_KEY=... npm run snapshot
 * 업종·지역 구성과 지역 업체 ↔ 전국 업체 연결도 여기서 정한다.
 */
import { readFileSync, writeFileSync } from "node:fs";
import {
  compactCategory, compactRegion, compactSources, normalizeName,
  isBranchName, type RawGraph, type RawHistory, type RawMatrix, type RawQuestionResult,
} from "../src/lib/genrank/compact.ts";
import type { Catalog, CategoryEdition, RegionEdition } from "../src/lib/genrank/types.ts";

const CATEGORIES: [key: string, label: string][] = [
  ["services-home-cleaning", "청소"],
  ["services-logistics-moving", "이사"],
  ["services-home-pest-control", "방역·해충방제"],
  ["services-home-hvac", "에어컨 설치"],
  ["services-home-remodeling", "인테리어"],
  ["services-events-catering", "케이터링"],
  ["services-professional-accounting", "세무회계"],
  ["services-professional-labor", "노무"],
];
/** 업종마다 앞에서부터 측정된 지역을 7곳 고른다. 8업종 × 7지역이면 무료 키의 하루 한도 안에서 갱신된다. */
const REGIONS_PER_CATEGORY = 7;
const REGION_PRIORITY = [
  "seoul-gangnam", "seoul-songpa", "seoul-mapo", "busan", "incheon", "daegu", "daejeon", "gwangju",
  "gg-suwon", "ulsan", "cheonan", "cheongju", "jeonju",
];

const key = process.env.GENRANK_API_KEY;
if (!key) throw new Error("GENRANK_API_KEY가 필요합니다.");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function get<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const url = new URL("https://www.genrank.com/api/v2" + path);
  url.searchParams.set("language", "ko");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${key}` } });
    if (res.ok) {
      const perMinute = Number(res.headers.get("x-ratelimit-limit")) || 10;
      await sleep(60_000 / perMinute);
      return res.json() as Promise<T>;
    }
    if (res.status !== 429 || attempt >= 2) throw new Error(`${res.status} ${path}: ${await res.text()}`);
    const wait = Number(res.headers.get("retry-after")) || 60;
    if (wait > 90) throw new Error(`호출 한도를 다 썼습니다. ${wait}초 뒤에 다시 실행하세요.`);
    await sleep(wait * 1000);
  }
}

const write = (name: string, data: unknown, indent?: number) =>
  writeFileSync(new URL(`../src/data/${name}.json`, import.meta.url), JSON.stringify(data, null, indent) + "\n");
const readLinks = (): Record<string, string> => {
  try { return JSON.parse(readFileSync(new URL("../src/data/links.json", import.meta.url), "utf8")); } catch { return {}; }
};

type Runs = { runs: { week_start: string; status: string }[] };
type Regions = { regions: { slug: string; name_ko: string; parent_id: string | null; id: string; leaves: { key: string; published: boolean }[] }[] };

const completed = async (scope: string) =>
  (await get<Runs>("/runs", { scope })).runs.filter((r) => r.status === "completed").map((r) => r.week_start);
const national = await completed("national");
const regional = new Set(await completed("regional"));
const week = national.filter((w) => regional.has(w)).sort().at(-1);
if (!week) throw new Error("전국과 지역 측정이 모두 끝난 주가 없습니다.");
console.log("측정 주", week);

const { regions } = await get<Regions>("/regions");
const byId = new Map(regions.map((r) => [r.id, r]));
const label = (slug: string) => {
  const r = regions.find((x) => x.slug === slug)!;
  const parent = r.parent_id ? byId.get(r.parent_id) : undefined;
  return parent ? `${parent.name_ko} ${r.name_ko}` : r.name_ko;
};
const catalog: Catalog = { categories: [], regions: {} };
for (const [k, name] of CATEGORIES) {
  const has = new Set(regions.filter((r) => r.leaves.some((l) => l.key === k && l.published)).map((r) => r.slug));
  const picked = REGION_PRIORITY.filter((r) => has.has(r)).slice(0, REGIONS_PER_CATEGORY);
  catalog.categories.push({ key: k, label: name, regions: picked });
  for (const r of picked) catalog.regions[r] = label(r);
}

const categories: CategoryEdition[] = [];
const regionEditions: RegionEdition[] = [];
const links = readLinks();
const checked = new Set<string>();

for (const c of catalog.categories) {
  const history = await get<RawHistory>(`/categories/${c.key}/history`, { weeks: 4, top: 20 });
  const matrix = await get<RawMatrix>(`/categories/${c.key}/matrix`, { limit: 20 });
  const graph = await get<RawGraph>(`/categories/${c.key}/graph`, { nodes: 20, domains: 30 });
  const edition = compactCategory(c.key, week, history, matrix, compactSources(week, graph));
  categories.push(edition);

  const { results } = await get<{ results: RawQuestionResult[] }>("/questions/results", {
    slugs: c.regions.map((r) => `${c.key}--${r}`).join(","),
  });
  for (const region of c.regions) {
    const raw = results.find((r) => r.question.slug === `${c.key}--${region}`);
    if (!raw) throw new Error(`지역 결과 없음: ${c.key}--${region}`);
    // 이름이 전국 업체로 시작하는 지역 업체만 API에서 연결을 확인한다.
    const active = new Set(raw.cells_4w.cells.filter((x) => x.mentions > 0).map((x) => x.entity_id));
    for (const e of raw.entities) {
      if (!active.has(e.id) || links[e.id] || checked.has(e.id)) continue;
      const n = normalizeName(e.name);
      // 이름이 똑같으면 compactRegion이 잇는다. 여기서는 "세스코 부산지사"처럼 뒤에 말이 붙은 곳만 묻는다.
      if (!edition.vendors.some((v) => {
        const base = normalizeName(v.name);
        return base.length >= 3 && n !== base && n.startsWith(base) && !isBranchName(e.name, v.name);
      })) continue;
      checked.add(e.id);
      const { entity } = await get<{ entity: { parent: { id: string } | null } }>(`/entities/${e.id}`);
      if (entity.parent) links[e.id] = entity.parent.id;
    }
    regionEditions.push(compactRegion(c.key, region, week, raw, links, edition.vendors));
  }
  console.log(c.label, edition.vendors.length, "개 업체,", c.regions.length, "개 지역");
}

write("catalog", catalog, 1);
write("links", links, 1);
write("snapshot", { week, categories, regions: regionEditions });
console.log("연결 확인", checked.size, "건, 연결됨", Object.keys(links).length, "건");
