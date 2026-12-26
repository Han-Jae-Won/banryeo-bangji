import answersJson from "@/data/answers.json";
import type { Paper, PhoneLine } from "./answers/extract.ts";
import { SOURCE, weekLabel } from "./labels.ts";
import { digits } from "./phones.ts";
import { EXTRAS, ITEMS } from "./quotes/items.ts";
import { won, type Quote } from "./quotes/quotes.ts";

/** 저장해 둔 이번 주 AI 답변. 새 주 answers.json이 들어오면 숫자가 따라 바뀐다. */
export interface RawAnswers {
  week: string;
  facts: { vendors: number; agreed: number };
  categories: Record<string, { quotes: Quote[]; phones: PhoneLine[]; papers: Paper[] }>;
}
export const savedAnswers = answersJson as unknown as RawAnswers;

export const QUOTE_ITEMS = [...ITEMS, ...EXTRAS];

export interface GapSide {
  model: string;
  low: number;
  high: number;
  text: string;
  /** "~부터"처럼 시작 가격으로 적힌 값 */
  from: boolean;
  /** 이 답변이 답한 GenRank 질문 */
  question: string;
}

/** 같은 항목·지역(전국 포함) 질문에서 가장 싼 값과 가장 비싼 값의 차이 */
export interface Gap {
  item: string;
  label: string;
  /** 값의 단위. "1인", "1회", "월", "평당" */
  per: string;
  /** null이면 전국 질문 */
  region: string | null;
  /** 가장 비싼 값 ÷ 가장 싼 값. 소수 첫째 자리까지 */
  ratio: number;
  lo: GapSide;
  hi: GapSide;
  /** 두 답에 똑같이 적힌 조건. 비어 있으면 조건이 따로 적히지 않은 것 */
  when: string[];
}

/** 격차가 커 보이지만 조건이 서로 달라 세지 않은 후보 */
export interface Dropped {
  label: string;
  per: string;
  region: string | null;
  ratio: number;
  lo: GapSide;
  hi: GapSide;
  /** 서로 다르다고 확인된 조건 이름. 예: ["메뉴"] */
  differs: string[];
}

/** 한 AI가 같은 업체에 준 서로 다른 번호 */
export interface AiNumbers {
  model: string;
  /** 보여 줄 번호. 010 개인 번호는 절대 싣지 않는다 */
  phones: string[];
  /** 싣지 않은 010 번호 수 */
  hidden: number;
}

export interface Mismatch {
  vendor: string;
  ais: AiNumbers[];
  /** 한 AI가 준 가장 많은 번호 수 */
  count: number;
  /** 이 업체에 나온 서로 다른 번호 수 (010 포함) */
  total: number;
  regions: string[];
}

export interface Split {
  total: number;
  both: number;
  onlyPrice: number;
  onlyPhone: number;
  neither: number;
}

export interface From {
  total: number;
  from: number;
}

export interface Expose {
  week: string;
  /** 값을 말한 AI 수 */
  ais: number;
  /** 격차가 큰 순서 */
  gaps: Gap[];
  /** 조건이 달라 뺀 후보. 격차가 큰 순서 */
  dropped: Dropped[];
  /** AI 두 곳 이상이 답한 항목·지역 질문 수 */
  compared: number;
  /** 같은 AI가 같은 업체에 다른 번호를 준 업체 */
  mismatches: Mismatch[];
  from: From;
  split: Split;
  /** 지역 답변 수. 번호·금액 제공 분포의 전체 */
  answers: number;
}

/**
 * 값이 가리키는 대상이 달라지는 말들. 두 답이 서로 다른 쪽을 말하면
 * 같은 조건끼리의 격차가 아니므로 격차 순위에서 뺀다.
 */
const CONDITIONS: { name: string; a: RegExp; b: RegExp; say: readonly [string, string] }[] = [
  { name: "메뉴", a: /다과|핑거푸드|커피|샌드위치|디저트/, b: /식사|식대|코스|뷔페|박스|도시락|풀세팅|배달/, say: ["다과·핑거푸드", "식사·코스"] },
  { name: "면적", a: /원룸|오피스텔|투룸|10평/, b: /아파트|20평|30평|34평|24평|가정집/, say: ["원룸", "아파트"] },
  { name: "요금제", a: /일회성|1회성|단발성|1회 기본|1회 방문/, b: /초기 집중|집중 퇴치|정기|보장형|약정/, say: ["한 번", "정기·초기 집중"] },
  { name: "사업자", a: /개인사업자|간편장부/, b: /법인|직원\s?\d+인/, say: ["개인사업자", "법인"] },
  { name: "방식", a: /비대면|온라인/, b: /대면|오프라인/, say: ["비대면·온라인", "대면"] },
  { name: "등급", a: /가성비|실속|기본형|저가|중소/, b: /하이엔드|고급|프리미엄|턴키|브랜드/, say: ["가성비·기본형", "하이엔드·브랜드"] },
];

type Side = "a" | "b" | null;

/** 두 쪽을 다 말하거나(비교 문장) 어느 쪽도 말하지 않으면 null — 조건을 가릴 수 없다. */
function sideOf(text: string, c: { a: RegExp; b: RegExp }): Side {
  const [a, b] = [c.a.test(text), c.b.test(text)];
  return a === b ? null : a ? "a" : "b";
}

export function compareConditions(lo: string, hi: string): { differs: string[]; when: string[] } {
  const differs: string[] = [];
  const when = new Set<string>();
  for (const c of CONDITIONS) {
    const [a, b] = [sideOf(lo, c), sideOf(hi, c)];
    // 한쪽 문장에만 조건이 적혀 있어도 다른 조건끼리의 비교일 수 있어 격차로 세지 않는다.
    if (a === b) {
      if (a) when.add(c.say[a === "a" ? 0 : 1]);
    } else differs.push(c.name);
  }
  return { differs, when: [...when] };
}

/** "1만 원대 후반"은 1만 원이 아니고, "A vs B" 문장은 어느 쪽 값인지 가릴 수 없다. */
const unclear = (q: Quote) => /후반|(?:^|\s)vs\.?(?:\s|$)/.test(q.text);

const toSide = (q: Quote): GapSide => ({ model: q.model, low: q.low, high: q.high, text: q.text, from: q.from, question: q.question });

interface Pair { lo: Quote; hi: Quote; ratio: number }

function better(now: Pair | null, next: Pair): Pair {
  if (!now) return next;
  if (next.ratio !== now.ratio) return next.ratio > now.ratio ? next : now;
  // 비율이 같으면 문장이 짧고 조건이 또렷한 쪽을 고른다.
  const [a, b] = [next.lo.text.length + next.hi.text.length, now.lo.text.length + now.hi.text.length];
  if (a !== b) return a < b ? next : now;
  return `${next.lo.model}${next.hi.model}` < `${now.lo.model}${now.hi.model}` ? next : now;
}

function bestPair(group: Quote[], ok: (lo: Quote, hi: Quote) => boolean): Pair | null {
  let best: Pair | null = null;
  for (const lo of group) {
    if (lo.low <= 0) continue;
    for (const hi of group) {
      if (lo === hi || lo.model === hi.model || !ok(lo, hi)) continue;
      best = better(best, { lo, hi, ratio: Math.round((hi.high / lo.low) * 10) / 10 });
    }
  }
  return best;
}

/** 같은 항목·지역 질문 묶음마다 AI가 다른 두 답을 견준다. */
export function findGaps(quotes: Quote[]): { gaps: Gap[]; dropped: Dropped[]; compared: number } {
  const byKey = new Map<string, Quote[]>();
  for (const q of quotes) {
    if (unclear(q) || !QUOTE_ITEMS.some((i) => i.slug === q.item)) continue;
    const key = `${q.item}|${q.region ?? ""}`;
    const list = byKey.get(key);
    if (list) list.push(q); else byKey.set(key, [q]);
  }
  const gaps: Gap[] = [];
  const dropped: Dropped[] = [];
  let compared = 0;
  for (const group of byKey.values()) {
    if (new Set(group.map((q) => q.model)).size < 2) continue;
    compared++;
    const item = QUOTE_ITEMS.find((i) => i.slug === group[0].item)!;
    const base = { item: item.slug, label: item.label, per: item.per, region: group[0].region };
    const best = bestPair(group, (lo, hi) => compareConditions(lo.text, hi.text).differs.length === 0);
    if (best) gaps.push({ ...base, ratio: best.ratio, lo: toSide(best.lo), hi: toSide(best.hi), when: compareConditions(best.lo.text, best.hi.text).when });
    const raw = bestPair(group, () => true);
    if (raw) {
      const { differs } = compareConditions(raw.lo.text, raw.hi.text);
      if (differs.length > 0) dropped.push({ label: item.label, per: item.per, region: group[0].region, ratio: raw.ratio, lo: toSide(raw.lo), hi: toSide(raw.hi), differs });
    }
  }
  gaps.sort((a, b) => b.ratio - a.ratio || a.lo.text.length + a.hi.text.length - (b.lo.text.length + b.hi.text.length));
  dropped.sort((a, b) => b.ratio - a.ratio);
  return { gaps, dropped, compared };
}

const plain = (name: string) => name.replace(/\(.*?\)|주식회사|㈜|\s/g, "").toLowerCase();

/** 010으로 시작하는 휴대폰 번호는 개인 번호이므로 화면과 글에 싣지 않는다. */
export const isMobile = (phone: string) => digits(phone).startsWith("010");

/** 같은 AI가 같은 업체에 서로 다른 번호를 준 업체를 찾는다. */
export function findNumberMismatches(lines: PhoneLine[]): Mismatch[] {
  const vendors = new Map<string, PhoneLine[]>();
  for (const l of lines) {
    const key = plain(l.vendor.name);
    const list = vendors.get(key);
    if (list) list.push(l); else vendors.set(key, [l]);
  }
  const out: Mismatch[] = [];
  for (const list of vendors.values()) {
    const byModel = new Map<string, Map<string, string>>();
    for (const l of list) {
      const nums = byModel.get(l.model) ?? new Map<string, string>();
      if (!nums.has(digits(l.phone))) nums.set(digits(l.phone), l.phone);
      byModel.set(l.model, nums);
    }
    const ais: AiNumbers[] = [...byModel]
      .filter(([, nums]) => nums.size > 1)
      .map(([model, nums]) => {
        const all = [...nums.values()];
        return { model, phones: all.filter((p) => !isMobile(p)), hidden: all.filter(isMobile).length };
      })
      .sort((a, b) => b.phones.length + b.hidden - (a.phones.length + a.hidden) || a.model.localeCompare(b.model));
    if (ais.length === 0) continue;
    const allNums = new Set(list.map((l) => digits(l.phone)));
    out.push({
      vendor: list[0].vendor.name,
      ais,
      count: Math.max(...ais.map((a) => a.phones.length + a.hidden)),
      total: allNums.size,
      regions: [...new Set(list.flatMap((l) => (l.region ? [l.region] : [])))].sort(),
    });
  }
  return out.sort((a, b) => b.count - a.count || a.vendor.localeCompare(b.vendor));
}

const ITEM_SLUGS = new Set(ITEMS.map((i) => i.slug));

/** 견적 12종의 값 문장 가운데 "~부터" 같은 하한가로 적힌 몫 */
export function countFrom(quotes: Quote[]): From {
  const priced = quotes.filter((q) => ITEM_SLUGS.has(q.item));
  return { total: priced.length, from: priced.filter((q) => q.from).length };
}

/** 지역 답변마다 업체 전화번호와 금액을 적었는지 */
export function countSplit(papers: Paper[]): Split {
  const both = papers.filter((p) => p.phone && p.price).length;
  const onlyPrice = papers.filter((p) => !p.phone && p.price).length;
  const onlyPhone = papers.filter((p) => p.phone && !p.price).length;
  return { total: papers.length, both, onlyPrice, onlyPhone, neither: papers.length - both - onlyPrice - onlyPhone };
}

export const pct = (n: number, total: number) => (total === 0 ? 0 : Math.round((n / total) * 1000) / 10);

export function buildExpose(raw: RawAnswers = savedAnswers): Expose {
  const cats = Object.values(raw.categories);
  const quotes = cats.flatMap((c) => c.quotes);
  const phones = cats.flatMap((c) => c.phones);
  const papers = cats.flatMap((c) => c.papers);
  const { gaps, dropped, compared } = findGaps(quotes);
  return {
    week: raw.week,
    ais: new Set(quotes.map((q) => q.model)).size,
    gaps, dropped, compared,
    mismatches: findNumberMismatches(phones),
    from: countFrom(quotes),
    split: countSplit(papers),
    answers: papers.length,
  };
}

let saved: Expose | null = null;
/** 화면과 공유 그림이 같은 계산을 쓴다. */
export const snapshotExpose = () => (saved ??= buildExpose(savedAnswers));

/** 카톡·슬랙에 바로 붙여 넣을 한 줄 요약. url은 보통 /expose 주소 */
export function shareText(ex: Expose, url: string): string {
  const top = ex.gaps[0];
  const head = top
    ? `AI ${ex.ais}곳이 같은 질문에 답한 ‘${top.label}’ ${top.per} 값이 ${won(top.lo.low)}↔${won(top.hi.high)}, ${top.ratio.toFixed(1)}배 차이났습니다.`
    : `AI ${ex.ais}곳이 같은 질문에 답한 값입니다.`;
  return [
    head,
    `같은 AI가 같은 업체에 다른 번호를 준 곳 ${ex.mismatches.length}곳 · 값 ${ex.from.total}개 중 ${ex.from.from}개(${pct(ex.from.from, ex.from.total)}%)는 ‘~부터’ 하한가 · 번호와 금액을 둘 다 적은 답변 ${ex.split.total}건 중 ${ex.split.both}건(${pct(ex.split.both, ex.split.total)}%).`,
    `${weekLabel(ex.week)} · ${SOURCE}`,
    url,
  ].join("\n");
}
