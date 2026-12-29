/**
 * GenRank 응답을 화면에 필요한 만큼만 남긴다. 값은 바꾸지 않는다.
 * 앱과 스냅샷 스크립트가 함께 쓰므로 외부 의존이 없어야 한다.
 */
import type {
  CategoryEdition, RegionEdition, RegionalVendor, SourceCount, SourceType, Surface,
} from "./types.ts";

export const VENDOR_LIMIT = 15;
export const WEEKS = 4;
const REGIONAL_LIMIT = 10;

export interface RawHistory {
  weeks: { week_start: string }[];
  entities: { id: string; name: string; current_rank: number | null }[];
  points: { week_start: string; entity_id: string; rank: number }[];
}
export interface RawMatrix {
  window: { to_week: string };
  surfaces: { model_id: string; name: string; role: string }[];
  rows: { id: string; slug: string; name: string; rank: number | null; cells: { model_id: string; trials: number; mentions: number }[] }[];
}
export interface RawGraph {
  window: { to_week: string };
  sources: {
    domains: { domain: string; type: string }[];
    links: { domain: string; entity_id: string; answers: number }[];
  };
}
export interface RawQuestionResult {
  question: { slug: string; text: string; status?: string };
  week_start: string;
  models: { model_id: string; name: string }[];
  responses: {
    model_id: string;
    status: string;
    measured_at?: string;
    response_text?: string | null;
    entities: { id: string; name?: string }[];
    citations: { domain: string; type: string | null; url?: string }[];
  }[];
  cells_4w: { to_week: string; cells: { model_id: string; entity_id: string; trials: number; mentions: number }[] };
  entities: { id: string; slug: string; name: string }[];
}

/** 응답끼리 측정 주가 다르면 한 화면에 섞지 않는다. */
export class EditionMismatch extends Error {}

function assertWeek(what: string, got: string | undefined, want: string) {
  if (got !== want) throw new EditionMismatch(`${what}: ${got ?? "없음"} != ${want}`);
}

const bySize = (a: SourceCount, b: SourceCount) =>
  b.answers - a.answers || a.domain.localeCompare(b.domain);

/** 업체 id → 인용 출처 */
export function compactSources(week: string, graph: RawGraph): Record<string, SourceCount[]> {
  assertWeek("graph", graph.window.to_week, week);
  const types = new Map(graph.sources.domains.map((d) => [d.domain, d.type as SourceType]));
  const found: Record<string, SourceCount[]> = {};
  for (const l of graph.sources.links) {
    (found[l.entity_id] ??= []).push({ domain: l.domain, type: types.get(l.domain) ?? "other", answers: l.answers });
  }
  for (const list of Object.values(found)) list.sort(bySize);
  return found;
}

export function compactCategory(
  category: string, week: string, history: RawHistory, matrix: RawMatrix, sources: Record<string, SourceCount[]> = {},
): CategoryEdition {
  const weeks = history.weeks.map((w) => w.week_start).sort().slice(-WEEKS);
  assertWeek("history", weeks.at(-1), week);
  assertWeek("matrix", matrix.window.to_week, week);

  const scored = matrix.surfaces.filter((s) => s.role === "scored");
  const surfaces: Surface[] = scored.map((s) => ({ id: s.model_id, name: s.name }));

  const ranks = new Map<string, Map<string, number>>();
  for (const p of history.points) {
    if (!ranks.has(p.entity_id)) ranks.set(p.entity_id, new Map());
    ranks.get(p.entity_id)!.set(p.week_start, p.rank);
  }
  const cell = (row: RawMatrix["rows"][number], id: string) => row.cells.find((c) => c.model_id === id);

  const vendors = matrix.rows
    .filter((r) => r.rank !== null)
    .sort((a, b) => a.rank! - b.rank!)
    .slice(0, VENDOR_LIMIT)
    .map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      ranks: weeks.map((w) => ranks.get(row.id)?.get(w) ?? null),
      mentions: surfaces.map((s) => cell(row, s.id)?.mentions ?? 0),
      sources: sources[row.id] ?? [],
    }));

  const first = matrix.rows[0];
  return {
    category, week, weeks, surfaces, vendors,
    trials: surfaces.map((s) => (first ? cell(first, s.id)?.trials ?? 0 : 0)),
  };
}

/** "(주)", 괄호 설명, 띄어쓰기 차이만 없앤다. 비슷한 이름까지 같은 업체로 보지 않는다. */
export function normalizeName(name: string): string {
  return name.replace(/\(.*?\)|\s/g, "").toLowerCase();
}

/** "세스코 부산지사"처럼 전국 업체 이름 뒤에 지점 표시만 붙은 이름인지 본다. */
export function isBranchName(name: string, nationalName: string): boolean {
  const n = normalizeName(name);
  const base = normalizeName(nationalName);
  return base.length >= 2 && n.startsWith(base) && /^[가-힣a-z0-9]{0,10}(지사|지점|본점|점)$/.test(n.slice(base.length));
}

export function compactRegion(
  category: string, region: string, week: string, raw: RawQuestionResult,
  /** API에서 확인한 지역 업체 id → 전국 업체 id */
  links: Record<string, string>,
  national: { id: string; name: string }[],
): RegionEdition {
  assertWeek("question", raw.week_start, week);
  assertWeek("cells_4w", raw.cells_4w.to_week, week);

  // models는 지금 측정하는 AI만 담는다. cells_4w에는 측정을 끝낸 AI가 섞여 있어 여기서 걸러진다.
  const surfaces: Surface[] = raw.models.map((m) => ({ id: m.model_id, name: m.name }));
  const index = new Map(surfaces.map((s, i) => [s.id, i]));
  const entities = new Map(raw.entities.map((e) => [e.id, e]));
  const byName = new Map(national.map((n) => [normalizeName(n.name), n.id]));
  const trials = surfaces.map(() => 0);
  const mentions = new Map<string, number[]>();

  for (const c of raw.cells_4w.cells) {
    const i = index.get(c.model_id);
    if (i === undefined) continue;
    trials[i] = Math.max(trials[i], c.trials);
    if (!mentions.has(c.entity_id)) mentions.set(c.entity_id, surfaces.map(() => 0));
    mentions.get(c.entity_id)![i] = c.mentions;
  }

  const sourcesOf = (id: string): SourceCount[] => {
    const found = new Map<string, SourceCount>();
    for (const r of raw.responses) {
      if (r.status !== "ok" || !index.has(r.model_id) || !r.entities.some((e) => e.id === id)) continue;
      // 한 답변이 같은 도메인을 여러 번 인용해도 한 번으로 센다.
      for (const [domain, type] of new Map(r.citations.map((c) => [c.domain, c.type]))) {
        const s = found.get(domain) ?? { domain, type: (type ?? "other") as SourceType, answers: 0 };
        s.answers += 1;
        found.set(domain, s);
      }
    }
    return [...found.values()].sort(bySize);
  };

  const nationalIdOf = (id: string, name: string) =>
    links[id] ?? byName.get(normalizeName(name)) ?? national.find((n) => isBranchName(name, n.name))?.id ?? null;

  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  const all = [...mentions]
    .filter(([, m]) => sum(m) > 0)
    .map(([id, m]): RegionalVendor => {
      const { name, slug } = entities.get(id) ?? { name: id, slug: null };
      return { id, slug, name, mentions: m, nationalId: nationalIdOf(id, name), sources: [] };
    })
    .sort((a, b) =>
      b.mentions.filter(Boolean).length - a.mentions.filter(Boolean).length
      || sum(b.mentions) - sum(a.mentions)
      || a.name.localeCompare(b.name, "ko"));

  const nationalIds = new Set(national.map((n) => n.id));
  const vendors = all
    .filter((v, i) => i < REGIONAL_LIMIT || (v.nationalId !== null && nationalIds.has(v.nationalId)))
    .map((v) => ({ ...v, sources: sourcesOf(v.id) }));

  return { category, region, week, question: raw.question.text, surfaces, trials, vendors };
}
