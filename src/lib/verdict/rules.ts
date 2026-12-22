/**
 * 반려방지 자체 계산 규칙. GenRank가 발표하는 지표가 아니다.
 * 기준값은 2026-12-20 측정 주 실제 응답의 분포를 보고 정했다.
 */
import { domainToUnicode } from "node:url";
import type { CategoryEdition, NationalVendor, RegionEdition, RegionalVendor, SourceCount, Surface } from "../genrank/types.ts";
import { surfaceLabel } from "../labels.ts";
import type { Alternative, Check, Evidence, Outcome, Stamp, Verdict } from "./types.ts";

export const QUESTIONS = {
  trend: "지난주에도 그랬어?",
  agreement: "다른 AI도 그래?",
  region: "우리 지역에서도 알아줘?",
  sources: "한쪽 글만 보고 하는 말 아냐?",
} as const;

const TOP = 5;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const namedBy = (mentions: number[]) => mentions.filter((m) => m > 0).length;
const pct = (x: number) => `${Math.round(x * 100)}%`;

/** 한글 도메인은 xn-- 대신 한글로 보여 준다. */
const siteName = (domain: string) => domainToUnicode(domain) || domain;
const EMPTY: Evidence = { kind: "empty" };
const ais = (surfaces: Surface[], on: (i: number) => boolean): Evidence => ({
  kind: "ais", items: surfaces.map((s, i) => ({ id: s.id, name: surfaceLabel(s), on: on(i) }))
    .sort((a, b) => a.id.localeCompare(b.id)),
});

export function decide(stamps: Stamp[]): Outcome {
  if (stamps.filter((s) => s === "reject").length >= 2) return "rejected";
  return stamps.every((s) => s === "pass") ? "approved" : "conditional";
}

/** 순위 안정성: 최근 4주 순위의 최댓값과 최솟값 차이 */
export function trendCheck(ranks: (number | null)[], weeks: string[] = []): Check {
  const base = { id: "trend", question: QUESTIONS.trend } as const;
  const seen = ranks.filter((r): r is number => r !== null);
  if (ranks.length < 4 || seen.length === 0) {
    return { ...base, stamp: "none", value: "자료 없음", answer: "최근 4주 전국 순위 자료가 없습니다.", evidence: EMPTY };
  }
  const spread = Math.max(...seen) - Math.min(...seen);
  const stamp: Stamp = seen.length === 4 && spread <= 2 ? "pass" : seen.length >= 3 && spread <= 5 ? "fix" : "reject";
  const path = ranks.map((r) => (r === null ? "순위 밖" : `${r}위`)).join(" → ");
  const answer = seen.length < 4
    ? `최근 4주 중 ${seen.length}주만 전국 순위에 있었습니다(${path}).`
    : spread === 0
      ? `최근 4주 동안 전국 ${seen[0]}위를 유지했습니다.`
      : `최근 4주 전국 순위는 ${path}이며, 변동 폭은 ${spread}계단입니다.`;
  const last = ranks.at(-1);
  return {
    ...base, stamp, answer, evidence: { kind: "ranks", weeks, ranks },
    value: last ? `이번 주 ${last}위, ${spread === 0 ? "변동 없음" : `변동 ${spread}계단`}` : "이번 주 순위 밖",
  };
}

/** AI 합의도: 언급 횟수 상위 5곳 안에 후보를 넣은 AI 수 */
export function agreementCheck(edition: CategoryEdition, vendor: NationalVendor): Check {
  const total = edition.surfaces.length;
  const agreeing = edition.surfaces.filter((_, i) => {
    const mine = vendor.mentions[i];
    // 동률은 같은 순위로 본다. 배열 순서에 따라 결과가 달라지지 않게 하기 위해서다.
    return mine > 0 && edition.vendors.filter((v) => v.mentions[i] > mine).length < TOP;
  });
  const n = agreeing.length;
  const names = agreeing.map(surfaceLabel).join(", ");
  return {
    id: "agreement", question: QUESTIONS.agreement,
    stamp: n >= 4 ? "pass" : n >= 2 ? "fix" : "reject",
    value: `AI ${total}곳 중 ${n}곳`,
    answer: n === 0
      ? `전국 질문에서 이 업체를 자주 언급한 상위 5곳에 넣은 AI가 없습니다.`
      : `전국 질문에서 AI ${total}곳 중 ${n}곳(${names})이 이 업체를 가장 자주 언급한 5곳 안에 넣었습니다.`,
    evidence: ais(edition.surfaces, (i) => agreeing.includes(edition.surfaces[i])),
  };
}

/** 지역 일치도: 최근 4주 지역 질문 답변에서 후보를 언급한 AI 수 */
export function regionCheck(edition: RegionEdition, regionLabel: string, mentions: number[] | null): Check {
  const total = edition.surfaces.length;
  const n = mentions ? namedBy(mentions) : 0;
  const names = edition.surfaces.filter((_, i) => mentions && mentions[i] > 0).map(surfaceLabel).join(", ");
  return {
    id: "region", question: QUESTIONS.region,
    stamp: n >= 3 ? "pass" : n >= 1 ? "fix" : "reject",
    value: `AI ${total}곳 중 ${n}곳`,
    answer: n === 0
      ? `"${edition.question}"라는 질문에 최근 4주 동안 이 업체를 언급한 AI가 없습니다.`
      : `최근 4주 ${regionLabel} 질문에서 AI ${total}곳 중 ${n}곳(${names})이 이 업체를 언급했습니다.`,
    evidence: ais(edition.surfaces, (i) => !!mentions && mentions[i] > 0),
  };
}

/** 출처 분산도: 인용 도메인 수와 가장 많이 인용된 도메인의 비중 */
export function sourcesCheck(sources: SourceCount[], limits: { pass: number; reject: number }): Check {
  const base = { id: "sources", question: QUESTIONS.sources } as const;
  const total = sum(sources.map((s) => s.answers));
  if (total === 0) {
    return { ...base, stamp: "none", value: "자료 없음", answer: "이 업체를 언급한 답변에서 확인할 수 있는 인용 출처가 없습니다.", evidence: EMPTY };
  }
  const top = sources.reduce((a, b) => (b.answers > a.answers ? b : a));
  const share = top.answers / total;
  const n = sources.length;
  const stamp: Stamp = n >= limits.pass && share < 0.25 ? "pass" : n < limits.reject || share >= 0.35 ? "reject" : "fix";
  return {
    ...base, stamp, value: `출처 ${n}곳`,
    answer: `이 업체를 언급한 답변은 서로 다른 사이트 ${n}곳을 인용했고, 가장 많이 인용된 ${siteName(top.domain)}의 비중은 ${pct(share)}입니다.`,
    evidence: {
      kind: "sources",
      top: sources.slice(0, 3).map((s) => ({ domain: siteName(s.domain), share: s.answers / total })),
      rest: Math.max(0, n - 3),
    },
  };
}

/** 지역 업체는 전국 순위가 없어, 같은 지역 질문을 4주 동안 되풀이했을 때 얼마나 꾸준히 나왔는지로 본다. */
export function repeatCheck(edition: RegionEdition, vendor: RegionalVendor): Check {
  const asked = sum(edition.trials);
  const base = { id: "trend", question: QUESTIONS.trend } as const;
  if (asked === 0) return { ...base, stamp: "none", value: "자료 없음", answer: "최근 4주 지역 답변 자료가 없습니다.", evidence: EMPTY };
  const said = sum(vendor.mentions);
  const rate = said / asked;
  return {
    ...base,
    stamp: rate >= 0.4 ? "pass" : rate >= 0.2 ? "fix" : "reject",
    value: `${asked}번 중 ${said}번`,
    answer: `최근 4주 동안 AI에게 받은 지역 답변 ${asked}번 가운데 ${said}번 언급됐습니다.`,
    evidence: { kind: "repeat", said, asked },
  };
}

/** 두 번 이상 언급한 AI만 세어, 한 번 스친 이름과 구분한다. */
export function regionalAgreementCheck(edition: RegionEdition, vendor: RegionalVendor): Check {
  const total = edition.surfaces.length;
  const n = vendor.mentions.filter((m) => m >= 2).length;
  return {
    id: "agreement", question: QUESTIONS.agreement,
    stamp: n >= 4 ? "pass" : n >= 2 ? "fix" : "reject",
    value: `AI ${total}곳 중 ${n}곳`,
    answer: n === 0
      ? "최근 4주 동안 두 번 이상 이 업체를 언급한 AI가 없습니다."
      : `최근 4주 동안 AI ${total}곳 중 ${n}곳이 두 번 이상 이 업체를 언급했습니다.`,
    evidence: ais(edition.surfaces, (i) => vendor.mentions[i] >= 2),
  };
}

/** 한 전국 업체에 지역 지점이 여럿이면 AI마다 가장 많이 언급된 지점의 횟수를 쓴다. */
export function regionalMentions(edition: RegionEdition, nationalId: string): number[] | null {
  const found = edition.vendors.filter((v) => v.nationalId === nationalId);
  if (found.length === 0) return null;
  return edition.surfaces.map((_, i) => Math.max(...found.map((v) => v.mentions[i])));
}

export function judge(
  category: CategoryEdition, region: RegionEdition, vendorKey: string,
  labels: { category: string; region: string },
): Verdict | null {
  if (category.week !== region.week || category.category !== region.category) {
    throw new Error("측정 주나 업종이 다른 자료를 함께 판정할 수 없습니다.");
  }
  const regional = region.vendors.find((v) => v.id === vendorKey || v.slug === vendorKey);
  const national = category.vendors.find((v) => (regional?.nationalId ? v.id === regional.nationalId : v.id === vendorKey || v.slug === vendorKey));

  let checks: Check[];
  let vendor: Verdict["vendor"];
  let mine: number;
  if (national) {
    const local = regionalMentions(region, national.id);
    mine = local ? namedBy(local) : 0;
    vendor = { id: national.id, slug: national.slug, name: national.name, scope: "national", rank: national.ranks.at(-1) ?? null };
    checks = [
      trendCheck(national.ranks, category.weeks),
      agreementCheck(category, national),
      regionCheck(region, labels.region, local),
      sourcesCheck(national.sources, { pass: 20, reject: 10 }),
    ];
  } else if (regional) {
    mine = namedBy(regional.mentions);
    vendor = { id: regional.id, slug: regional.slug, name: regional.name, scope: "regional", rank: null };
    checks = [
      repeatCheck(region, regional),
      regionalAgreementCheck(region, regional),
      regionCheck(region, labels.region, regional.mentions),
      sourcesCheck(regional.sources, { pass: 10, reject: 4 }),
    ];
  } else {
    return null;
  }

  const alternatives: Alternative[] = region.vendors
    .filter((v) => v.id !== vendor.id && (v.nationalId === null || v.nationalId !== vendor.id))
    .map((v) => ({ id: v.id, slug: v.slug, name: v.name, aiCount: namedBy(v.mentions) }))
    .filter((v) => v.aiCount > mine)
    .slice(0, 3);

  return {
    vendor, checks, alternatives,
    category: { key: category.category, label: labels.category },
    region: { slug: region.region, label: labels.region },
    week: category.week,
    surfaces: category.surfaces,
    outcome: decide(checks.map((c) => c.stamp)),
  };
}
