import { cache } from "react";
import "server-only";
import { cacheLife } from "next/cache";
import answersJson from "@/data/answers.json";
import catalogJson from "@/data/catalog.json";
import linksJson from "@/data/links.json";
import questionsJson from "@/data/questions.json";
import snapshotJson from "@/data/snapshot.json";
import { genrank, GenRankError, type FailureReason } from "./client";
import {
  compactCategory, compactRegion, compactSources, EditionMismatch,
  type RawGraph, type RawHistory, type RawMatrix, type RawQuestionResult,
} from "./compact";
import { buildDrafts, type Draft } from "@/game/boss";
import { findGap, type Gap } from "../gaps";
import { readAnswers, type PhoneLine, type Paper, type PriceLine } from "../answers/extract";
import { leafOf } from "../labels";
import { readQuotes, type Quote } from "../quotes/quotes";
import { findMoves, type Move } from "../moves";
import type { Catalog, CategoryEdition, RegionEdition, SourceCount } from "./types";

export const catalog: Catalog = catalogJson;
const snapshot = snapshotJson as unknown as { week: string; facts: { vendors: number; agreed: number }; categories: CategoryEdition[]; regions: RegionEdition[] };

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
const FAILURE = { stale: 30, revalidate: 120, expire: DAY };

/**
 * 배포할 때는 GenRank를 부르지 않고 저장해 둔 자료로 모든 페이지의 완성된 HTML을 만든다.
 * 배포한 뒤 첫 방문이 오면 그 HTML을 바로 보여 주고, 뒤에서 이번 주 자료로 다시 그린다.
 */
const building = process.env.NEXT_PHASE === "phase-production-build";
async function builtFromSnapshot(): Promise<Result<string>> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 60, expire: 60 * DAY });
  return { ok: false, reason: "build" };
}
const thisWeek = () => (building ? builtFromSnapshot() : currentWeek());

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
  if (result.ok) cacheLife({ stale: 300, revalidate: 3 * HOUR, expire: 30 * DAY });
  else cacheLife(FAILURE);
  return result;
}

/** 한 업종의 한 측정 주: 전국 순위와 모든 지역 답변. 모든 화면이 이 묶음을 함께 쓴다. */
export interface Edition {
  category: CategoryEdition;
  regions: RegionEdition[];
  /** 지역 답변 원문에서 찾은 가격과 전화번호. 저장해 둔 자료는 answers.json에 따로 있다 */
  said?: Said;
}
interface Said { prices: PriceLine[]; phones: PhoneLine[]; papers: Paper[] }

/** 지역 질문은 한 번에 묶어 받아 업종당 3회만 부른다. */
async function liveEdition(key: string, week: string): Promise<Result<Edition>> {
  "use cache: remote";
  const result = await attempt(async () => {
    const slugs = catalog.categories.find((c) => c.key === key)!.regions;
    const [history, matrix, { results }] = await Promise.all([
      genrank<RawHistory>(`/categories/${key}/history`, { weeks: 4, top: 20 }),
      genrank<RawMatrix>(`/categories/${key}/matrix`, { limit: 20 }),
      genrank<{ results: RawQuestionResult[] }>("/questions/results", { slugs: slugs.map((r) => `${key}--${r}`).join(",") }),
    ]);
    const category = compactCategory(key, week, history, matrix);
    const regions = slugs.map((region) => {
      const raw = results.find((r) => r.question.slug === `${key}--${region}`);
      if (!raw) throw new GenRankError("upstream", `지역 결과 없음: ${key}--${region}`);
      return compactRegion(key, region, week, raw, linksJson, category.vendors);
    });
    return { category, regions, said: readAnswers(results, (slug) => slug.slice(key.length + 2)) };
  });
  if (result.ok) cacheLife(EDITION);
  else cacheLife(FAILURE);
  return result;
}

const questionsOf = (key: string) => Object.keys(questionsJson[key as keyof typeof questionsJson]);
/** 전국 질문은 한 번에 50개까지 받을 수 있어, 여러 업종을 묶어 호출 수를 줄인다. */
const NATIONAL_GROUPS = catalog.categories.reduce<string[][]>((groups, { key }) => {
  const now = groups.at(-1);
  if (now && [...now, key].flatMap(questionsOf).length <= 50) now.push(key);
  else groups.push([key]);
  return groups;
}, []);

/** 전국 질문에 AI가 쓴 답변에서 가격과 전화번호만 남긴다. 원문은 저장하지 않는다. 지역 답변은 liveEdition이 이미 받았다. */
async function liveNational(group: number, week: string): Promise<Result<Record<string, Said>>> {
  "use cache: remote";
  const result = await attempt(async () => {
    const keys = NATIONAL_GROUPS[group];
    const { results } = await genrank<{ results: RawQuestionResult[] }>("/questions/results", { slugs: keys.flatMap(questionsOf).join(",") });
    const now = results.filter((r) => r.week_start === week);
    if (now.length === 0) throw new EditionMismatch(`answers: ${results[0]?.week_start ?? "없음"} != ${week}`);
    return Object.fromEntries(keys.map((key) => {
      const slugs = new Set(questionsOf(key));
      return [key, readAnswers(now.filter((r) => slugs.has(r.question.slug)), () => null)];
    }));
  });
  if (result.ok) cacheLife(EDITION);
  else cacheLife(FAILURE);
  return result;
}

/** 업종의 이번 주 AI 답변에 나온 값과 전화번호. 하나라도 받지 못하면 저장해 둔 주의 자료로 통째로 바꾼다. */
export interface Answers { week: string; quotes: Quote[]; phones: PhoneLine[]; papers: Paper[]; status: DataStatus }

export async function loadAnswers(key: string): Promise<Answers> {
  const week = await thisWeek();
  let reason: FailureReason = "upstream";
  if (week.ok) {
    const [edition, national] = await Promise.all([liveEdition(key, week.data), liveNational(NATIONAL_GROUPS.findIndex((g) => g.includes(key)), week.data)]);
    if (edition.ok && national.ok && edition.data.said) {
      const { prices, phones, papers } = edition.data.said;
      return {
        week: week.data, status: { source: "live", week: week.data },
        quotes: readQuotes(key, [...prices, ...national.data[key].prices]), phones: [...phones, ...national.data[key].phones], papers,
      };
    }
    reason = !edition.ok ? edition.reason : !national.ok ? national.reason : "upstream";
  } else {
    reason = week.reason;
  }
  return snapshotAnswers(key, reason);
}

const answers = answersJson as unknown as { week: string; facts: { vendors: number; agreed: number }; categories: Record<string, { quotes: Quote[]; phones: PhoneLine[]; papers: Paper[] }> };
export const snapshotFacts = answers.facts;
/** 저장본에는 측정 시각과 인용 주소가 없어, AI에게 물은 말만 이어 준다. */
const askedText = (key: string, slug: string) => (questionsJson[key as keyof typeof questionsJson] as Record<string, string>)[slug]
  ?? snapshot.regions.find((r) => `${r.category}--${r.region}` === slug)?.question ?? "";
export const snapshotAnswers = (key: string, reason: FailureReason = "no_key"): Answers => ({
  week: answers.week, ...answers.categories[key],
  quotes: answers.categories[key].quotes.map((q) => ({ ...q, source: { asked: askedText(key, q.question) } })), status: { source: "snapshot", week: answers.week, reason },
});

/** 전국 업체의 인용 출처. 기안 판정에만 필요해 따로 받는다. */
async function liveSources(key: string, week: string): Promise<Result<Record<string, SourceCount[]>>> {
  "use cache: remote";
  const result = await attempt(async () =>
    compactSources(week, await genrank<RawGraph>(`/categories/${key}/graph`, { nodes: 20, domains: 30 })));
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

  const week = await thisWeek();
  let reason: FailureReason;
  if (week.ok) {
    const [edition, sources] = await Promise.all([liveEdition(category, week.data), liveSources(category, week.data)]);
    if (edition.ok && sources.ok) {
      const { category: c, regions } = edition.data;
      return {
        category: { ...c, vendors: c.vendors.map((v) => ({ ...v, sources: sources.data[v.id] ?? [] })) },
        region: regions.find((r) => r.region === region)!,
        status: { source: "live", week: week.data },
      };
    }
    reason = !edition.ok ? edition.reason : !sources.ok ? sources.reason : "upstream";
  } else {
    reason = week.reason;
  }

  const { category: c, regions } = snapshotEdition(category);
  return { category: c, region: regions.find((r) => r.region === region)!, status: saved(reason) };
}

const snapshotEdition = (key: string): Edition => ({
  category: snapshot.categories.find((c) => c.category === key)!,
  regions: snapshot.regions.filter((r) => r.category === key),
});

/** 업종 하나의 전국 순위와 지역 답변. 업종·질문 페이지에서 쓴다. */
export async function loadEdition(key: string): Promise<Edition & { week: string; status: DataStatus }> {
  const week = await thisWeek();
  const live = week.ok ? await liveEdition(key, week.data) : week;
  return week.ok && live.ok
    ? { ...(live.data as Edition), week: week.data, status: { source: "live", week: week.data } }
    : { ...snapshotEdition(key), week: snapshot.week, status: saved(live.ok ? "upstream" : live.reason) };
}

const saved = (reason: FailureReason): DataStatus => ({ source: "snapshot", week: snapshot.week, reason });

export interface Editions { week: string; editions: Edition[]; status: DataStatus }

export const snapshotEditions = (reason: FailureReason = "no_key"): Editions => ({
  week: snapshot.week, editions: catalog.categories.map((c) => snapshotEdition(c.key)), status: saved(reason),
});

/** 여덟 업종이 모두 같은 측정 주일 때만 실시간 값을 쓴다. 하나라도 빠지면 스냅샷 전체로 돌아간다. */
export async function loadEditions(): Promise<Editions> {
  const week = await thisWeek();
  if (!week.ok) return snapshotEditions(week.reason);
  const all = await Promise.all(catalog.categories.map((c) => liveEdition(c.key, week.data)));
  const editions = all.flatMap((r) => (r.ok ? [r.data] : []));
  const failed = all.find((r) => !r.ok);
  return failed && !failed.ok ? snapshotEditions(failed.reason) : { week: week.data, editions, status: { source: "live", week: week.data } };
}

/** 첫 화면: 전국 1위와 지역의 차이, 부장 체험 기안 후보, 지난주와 달라진 순위 */
export interface HomeData { week: string; gaps: Gap[]; drafts: Draft[]; moves: Move[]; status: DataStatus }

function toHome({ week, editions, status }: Editions): HomeData {
  return {
    week, status,
    gaps: editions.map((e) => findGap(e.category.category, e.category.vendors, e.regions)),
    drafts: editions.flatMap((e) => buildDrafts(e.category, e.regions, {
      category: categoryLabel(e.category.category), region: (slug) => catalog.regions[slug],
    })),
    moves: findMoves(editions.map((e) => e.category)),
  };
}
export const snapshotHome = () => toHome(snapshotEditions());
/** 한 요청 안에서는 한 번만 계산한다. */
export const loadHome = cache(async () => toHome(await loadEditions()));

export const categoryLabel = (key: string) => catalog.categories.find((c) => c.key === key)!.label;
/** 주소의 "pest-control"을 GenRank 업종 key로 되돌린다. */
export const categoryFromLeaf = (leaf: string) => catalog.categories.find((c) => leafOf(c.key) === leaf);
