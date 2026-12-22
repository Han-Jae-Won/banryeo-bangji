import type { CategoryEdition, RegionEdition, RegionalVendor } from "./genrank/types.ts";
import { surfaceLabel } from "./labels.ts";
import { regionalMentions } from "./verdict/rules.ts";

export type Stamp = "approve" | "reject";
/**
 * star: 전국 상위인데 지역에서 0번 / solid: 전국 상위이고 지역에서도 나옴
 * hidden: 전국 상위에 없지만 지역에서는 AI 대부분이 언급 / fan: AI 한두 곳만 되풀이해 언급
 */
export type Kind = "star" | "solid" | "hidden" | "fan";

export interface Draft {
  kind: Kind;
  category: { key: string; label: string };
  region: { slug: string; label: string };
  vendor: { id: string; slug: string | null; name: string };
  /** 전국 순위. 상위 목록에 없으면 null */
  rank: number | null;
  /** 직원이 적은 선정 사유. 모두 실제 숫자다. */
  pitch: string;
  /** 도장을 찍기 전에 하나만 물어볼 수 있는 질문의 답 */
  clues: { trend: string; agreement: string };
  question: string;
  ais: { name: string; said: number }[];
  asked: number;
  said: number;
  /** 지역 질문에서 이 업체를 언급한 AI 수 */
  aiCount: number;
  answer: Stamp;
  /** 지역에서 가장 많은 AI가 언급한 다른 업체 */
  local: { id: string; slug: string | null; name: string; aiCount: number } | null;
}

export const SET_SIZE = 5;
/** 지역 질문에서 AI 절반 이상이 언급하면 승인. 결과 화면의 지역 질문 통과 기준과 같다. */
export const APPROVE_AT = 3;

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const count = (xs: number[]) => xs.filter((x) => x > 0).length;

export function buildDrafts(
  c: CategoryEdition, editions: RegionEdition[],
  labels: { category: string; region: (slug: string) => string },
): Draft[] {
  return editions.flatMap((e) => {
    const make = (
      kind: Kind, vendor: Draft["vendor"], rank: number | null, mentions: number[], pitch: string, clues: Draft["clues"],
    ): Draft => {
      const aiCount = count(mentions);
      const other = e.vendors.find((v) => v.id !== vendor.id && v.nationalId !== vendor.id);
      return {
        kind, vendor, rank, pitch, clues, aiCount,
        category: { key: c.category, label: labels.category },
        region: { slug: e.region, label: labels.region(e.region) },
        question: e.question,
        ais: e.surfaces.map((s, i) => ({ name: surfaceLabel(s), said: mentions[i] })),
        asked: sum(e.trials), said: sum(mentions),
        answer: aiCount >= APPROVE_AT ? "approve" : "reject",
        local: other ? { id: other.id, slug: other.slug, name: other.name, aiCount: count(other.mentions) } : null,
      };
    };

    const drafts: Draft[] = [];
    for (const v of c.vendors) {
      const rank = v.ranks.at(-1);
      if (!rank || rank > 5) continue;
      const local = regionalMentions(e, v.id) ?? e.surfaces.map(() => 0);
      const n = count(local);
      const kind = n === 0 && rank <= 3 ? "star" : n >= APPROVE_AT ? "solid" : null;
      if (!kind) continue;
      drafts.push(make(kind, { id: v.id, slug: v.slug, name: v.name }, rank, local, `AI가 꼽은 ${labels.category} 전국 ${rank}위입니다.`, {
        trend: `최근 4주 전국 순위는 ${v.ranks.map((r) => (r ? `${r}위` : "순위 밖")).join(", ")}입니다.`,
        agreement: `전국 질문에서는 AI ${c.surfaces.length}곳 중 ${count(v.mentions)}곳이 언급했습니다.`,
      }));
    }

    const known = new Set(c.vendors.map((v) => v.id));
    const locals = e.vendors.filter((v) => v.nationalId === null || !known.has(v.nationalId));
    const unranked = {
      trend: `전국 상위 ${c.vendors.length}위 안에 없어 견줄 순위가 없습니다.`,
      agreement: "전국 질문에서는 상위에 나오지 않아 셀 수 없습니다.",
    };
    const pick = (v: RegionalVendor) => ({ id: v.id, slug: v.slug, name: v.name });
    const hidden = locals.find((v) => count(v.mentions) >= 5);
    if (hidden) drafts.push(make("hidden", pick(hidden), null, hidden.mentions, `전국 상위 ${c.vendors.length}위 안에는 없는 업체입니다.`, unranked));

    // 물을 때마다 나왔지만 다른 AI 대부분은 말하지 않은 업체. 개인 이름으로 된 사무소는 반려 문제로 내지 않는다.
    const fan = locals.find((v) => !/세무사|노무사/.test(v.name.replace(/사무소/g, "")) && count(v.mentions) < APPROVE_AT && v.mentions.some((m, i) => m >= 4 && m === e.trials[i]));
    if (fan) {
      const i = fan.mentions.findIndex((m, k) => m >= 4 && m === e.trials[k]);
      drafts.push(make("fan", pick(fan), null, fan.mentions,
        `${surfaceLabel(e.surfaces[i])}에 ${e.trials[i]}번 물었더니 ${fan.mentions[i]}번 다 나온 업체입니다.`, unranked));
    }
    return drafts;
  });
}

/** 문자열을 씨앗으로 쓰는 작은 난수. 같은 주, 같은 번호면 누구에게나 같은 기안이 나온다. */
function random(seed: string): () => number {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const caseKey = (d: Draft) => `${d.category.key}|${d.region.slug}|${d.vendor.id}`;

export function pickSet(pool: Draft[], week: string, no: number): Draft[] {
  const next = random(`${week}#${no}`);
  const shuffle = <T,>(xs: T[]) => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  // API 응답 순서가 달라져도 같은 세트가 나오도록 먼저 줄을 세운다.
  const left = shuffle([...pool].sort((a, b) => (caseKey(a) < caseKey(b) ? -1 : 1)));
  const set: Draft[] = [];
  const take = (ok: (d: Draft) => boolean) => {
    const rest = left.filter((d) => ok(d) && !set.some((s) => s.vendor.id === d.vendor.id));
    const found = rest.find((d) => !set.some((s) => s.category.key === d.category.key)) ?? rest[0];
    if (found) set.push(found);
  };
  const kinds: Kind[] = ["star", "hidden", "solid", "fan", next() < 0.5 ? "star" : "solid"];
  // 첫 세트의 첫 기안은 첫 화면의 발견과 이어지도록 전국 1위 가운데서 고른다.
  if (no === 1) take((d) => d.kind === "star" && d.rank === 1);
  for (const k of set.length ? kinds.slice(1) : kinds) take((d) => d.kind === k);
  while (set.length < SET_SIZE && set.length < pool.length) {
    const before = set.length;
    take(() => true);
    if (set.length === before) break;
  }
  // 첫 세트는 가장 의외인 기안부터 보여 주고, 나머지만 섞는다.
  return no === 1 ? [set[0], ...shuffle(set.slice(1))] : shuffle(set);
}

/** 주소에 담는 도장 기록. 예: "ARRAA" */
export const encodeStamps = (s: Stamp[]) => s.map((x) => (x === "approve" ? "A" : "R")).join("");
export function decodeStamps(raw: string): Stamp[] | null {
  return raw.length === SET_SIZE && /^[AR]+$/.test(raw) ? [...raw].map((x) => (x === "A" ? "approve" : "reject")) : null;
}
export const parseSetNo = (raw: string) => (/^[1-9]\d?$/.test(raw) ? Number(raw) : 1);

export interface BossResult { correct: number; fooled: number; harsh: number; title: string; line: string }

export function gradeBoss(set: Draft[], stamps: Stamp[]): BossResult {
  const correct = set.filter((d, i) => d.answer === stamps[i]).length;
  /** 반려했어야 할 기안을 승인 / 승인해도 될 기안을 반려 */
  const fooled = set.filter((d, i) => d.answer === "reject" && stamps[i] === "approve").length;
  const harsh = set.filter((d, i) => d.answer === "approve" && stamps[i] === "reject").length;
  const [title, line] =
    correct === set.length ? ["결재의 달인", "전국 순위에도, 한 AI의 말에도 속지 않았습니다."]
    : fooled > harsh ? ["프리패스 부장", "그럴듯한 사유에 도장이 먼저 나갔습니다."]
    : harsh > fooled ? ["일단 반려 부장", "동네에서 통하는 업체까지 돌려보냈습니다."]
    : ["기분파 부장", "승인도 반려도 똑같이 엇나갔습니다."];
  return { correct, fooled, harsh, title, line };
}
