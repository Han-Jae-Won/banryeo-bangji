import "server-only";
import { cacheLife } from "next/cache";
import catalogJson from "@/data/catalog.json";
import linksJson from "@/data/links.json";
import snapshotJson from "@/data/snapshot.json";
import { genrank, GenRankError, type FailureReason } from "./client";
import {
  compactCategory, compactRegion, EditionMismatch,
  type RawGraph, type RawHistory, type RawMatrix, type RawQuestionResult,
} from "./compact";
import type { Catalog, CategoryEdition, RegionEdition } from "./types";

export const catalog: Catalog = catalogJson;
const snapshot = snapshotJson as unknown as { week: string; categories: CategoryEdition[]; regions: RegionEdition[] };

type Result<T> = { ok: true; data: T } | { ok: false; reason: FailureReason };

/** 캐시 함수 밖으로 나간 오류는 종류를 잃으므로 값으로 바꿔 돌려준다. */
async function attempt<T>(run: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await run() };
  } catch (e) {
    const reason = e instanceof GenRankError ? e.reason : e instanceof EditionMismatch ? "edition_mismatch" : "upstream";
    console.error(`[genrank] ${reason}: ${e instanceof Error ? e.message : e}`);
    return { ok: false, reason };
  }
}

const HOUR = 3600;
const DAY = 24 * HOUR;
/** 끝난 측정 주의 숫자는 바뀌지 않으므로 주가 넘어갈 때까지 다시 부르지 않는다. */
const EDITION = { stale: 300, revalidate: 30 * DAY, expire: 60 * DAY };
/** 실패도 잠깐 저장해, 장애나 한도 초과 중에 방문자 수만큼 다시 부르지 않게 한다. */
const FAILURE = { stale: 30, revalidate: 120, expire: 300 };

type Runs = { runs: { week_start: string; status: string }[] };

async function currentWeek(): Promise<Result<string>> {
  "use cache: remote";
  const result = await attempt(async () => {
    const [national, regional] = await Promise.all([
      genrank<Runs>("/runs", { scope: "national" }),
      genrank<Runs>("/runs", { scope: "regional" }),
    ]);
    const done = (r: Runs) => r.runs.filter((x) => x.status === "completed").map((x) => x.week_start);
    const both = new Set(done(regional));
    const week = done(national).filter((w) => both.has(w)).sort().at(-1);
    if (!week) throw new GenRankError("upstream", "전국과 지역 측정이 모두 끝난 주가 없습니다.");
    return week;
  });
  if (result.ok) cacheLife({ stale: 300, revalidate: 12 * HOUR, expire: 2 * DAY });
  else cacheLife(FAILURE);
  return result;
}

async function liveCategory(key: string, week: string): Promise<Result<CategoryEdition>> {
  "use cache: remote";
  const result = await attempt(async () => {
    const [history, matrix, graph] = await Promise.all([
      genrank<RawHistory>(`/categories/${key}/history`, { weeks: 4, top: 20 }),
      genrank<RawMatrix>(`/categories/${key}/matrix`, { limit: 20 }),
      genrank<RawGraph>(`/categories/${key}/graph`, { nodes: 20, domains: 30 }),
    ]);
    return compactCategory(key, week, history, matrix, graph);
  });
  if (result.ok) cacheLife(EDITION);
  else cacheLife(FAILURE);
  return result;
}

async function liveRegion(key: string, region: string, week: string): Promise<Result<RegionEdition>> {
  "use cache: remote";
  const category = await liveCategory(key, week);
  const result = category.ok
    ? await attempt(async () => {
        const raw = await genrank<RawQuestionResult>(`/questions/${key}--${region}/results`, { week });
        return compactRegion(key, region, week, raw, linksJson, category.data.vendors);
      })
    : category;
  if (result.ok) cacheLife(EDITION);
  else cacheLife(FAILURE);
  return result;
}

export type DataStatus =
  | { source: "live"; week: string }
  | { source: "snapshot"; week: string; reason: FailureReason };

export interface CaseData { category: CategoryEdition; region: RegionEdition; status: DataStatus }

export function isKnownCase(category: string, region: string): boolean {
  return catalog.categories.some((c) => c.key === category && c.regions.includes(region));
}

/**
 * 한 기안에 필요한 자료를 모은다. 실시간과 스냅샷을 섞지 않고 한쪽만 쓴다.
 * catalog에 있는 조합만 받으므로 방문자가 만들 수 있는 API 호출 수는 정해져 있다.
 */
export async function loadCase(category: string, region: string): Promise<CaseData> {
  if (!isKnownCase(category, region)) throw new Error(`목록에 없는 업종·지역입니다: ${category}, ${region}`);

  const week = await currentWeek();
  let reason: FailureReason;
  if (week.ok) {
    const [c, r] = await Promise.all([liveCategory(category, week.data), liveRegion(category, region, week.data)]);
    if (c.ok && r.ok) return { category: c.data, region: r.data, status: { source: "live", week: week.data } };
    reason = !c.ok ? c.reason : !r.ok ? r.reason : "upstream";
  } else {
    reason = week.reason;
  }

  const c = snapshot.categories.find((x) => x.category === category);
  const r = snapshot.regions.find((x) => x.category === category && x.region === region);
  if (!c || !r) throw new Error(`스냅샷에 없는 조합입니다: ${category}, ${region}`);
  return { category: c, region: r, status: { source: "snapshot", week: snapshot.week, reason } };
}

export function snapshotVendorId(category: string, name: string): string | undefined {
  return snapshot.categories.find((c) => c.category === category)?.vendors.find((v) => v.name === name)?.id;
}
