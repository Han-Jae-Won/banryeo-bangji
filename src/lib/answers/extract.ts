import type { AnswerSource, Cite } from "../genrank/types.ts";

/** AI 답변 원문에서 가격 문장과 전화번호를 찾는다. 문장은 고치지 않고 마크다운 기호만 걷어 낸다. */

export interface PriceLine {
  model: string;
  question: string;
  /** 지역 질문이면 지역 slug, 전국 질문이면 null */
  region: string | null;
  text: string;
  /** 문장 속 금액. 하나만 적혀 있으면 low와 high가 같다. at은 text에서 시작하는 자리 */
  amounts: Amount[];
  /** 이 문장이 나온 답변 */
  source?: AnswerSource;
}
export interface Amount { low: number; high: number; at: number; end: number }
export interface PhoneLine { model: string; question: string; region: string | null; phone: string; vendor: { id: string; name: string } }
/** 답변 한 건에 결재 서류에 적을 것이 들어 있는지. 번호는 업체 이름과 이어진 것만, 금액은 무엇의 값이든 센다. */
export interface Paper { model: string; question: string; region: string; phone: boolean; price: boolean }

const NUM = String.raw`\d[\d,]*(?:\.\d+)?`;
const UNIT = String.raw`(?:억|천만|백만|십만|만|천)`;
/** "4만 5천", "1만 3,500", "1억 2,250만", "50,000", "12만" */
const VALUE = String.raw`${NUM}\s?(?:${UNIT}(?:\s?\d[\d,]*\s?(?:만|천)?)?)?`;
const AMOUNT = new RegExp(String.raw`(${VALUE})\s?(?:원)?\s?(?:[~∼～\-–—]|에서|부터)\s?(${VALUE})\s?원|(${VALUE})\s?원`, "g");
const SCALE: Record<string, number> = { 억: 1e8, 천만: 1e7, 백만: 1e6, 십만: 1e5, 만: 1e4, 천: 1e3 };

/** unit은 "3~5만 원"처럼 앞 숫자에 단위가 빠졌을 때 뒤에서 빌려 온다. */
function won(raw: string, unit?: string): { value: number; unit?: string } {
  let value = 0;
  let found: string | undefined;
  for (const m of raw.matchAll(new RegExp(String.raw`(${NUM})\s?(${UNIT})?`, "g"))) {
    const n = Number(m[1].replaceAll(",", ""));
    const u = m[2] ?? (found ? undefined : n < 1000 ? unit : undefined);
    if (m[2]) found ??= m[2];
    value += n * (u ? SCALE[u] : 1);
  }
  return { value, unit: found };
}

export function findAmounts(text: string): Amount[] {
  const out: Amount[] = [];
  for (const m of text.matchAll(AMOUNT)) {
    const last = won(m[2] ?? m[3]);
    const first = m[1] ? won(m[1], last.unit) : last;
    const [low, high] = [first.value, last.value].sort((a, b) => a - b);
    if (low >= 500 && high > 0) out.push({ low, high, at: m.index, end: m.index + m[0].length });
  }
  return out;
}

export function plainLines(answer: string): string[] {
  return answer
    .replace(/\\~/g, "~")
    .replace(/\[강조 표시 (?:시작|끝)\]/g, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .split("\n")
    .map((l) => l.replace(/\[\d+\]/g, "").replace(/\s?\S*[A-Za-z0-9_-]{20,}\S*/g, "").replace(/[*_`#>]+/g, "").replace(/^\s*(?:[-•]|\d+\.)\s+/, "").replace(/\s+/g, " ").trim())
    .filter(Boolean);
}
const sentences = (line: string) => line.split(/(?<=[다요음임]\.)\s+/);

/** 업체가 아니라 업체를 소개하는 곳의 이름. 옆에 적힌 번호는 다른 업체의 것이다. */
const PLATFORM = /^(?:숨고|당근|크몽|네이버|카카오|미소|짐싸|구글|한국공인노무사회)/;

interface Answer { model_id: string; status: string; measured_at?: string; citations?: { domain: string; url?: string }[]; response_text?: string | null; entities: { id: string; name?: string }[] }
interface Asked { question: { slug: string; text: string; status?: string }; responses: Answer[] }

/** 인용한 곳은 사이트마다 하나씩, 세 곳까지만 남긴다. */
function citesOf(all: Answer["citations"] = []): Cite[] {
  const out: Cite[] = [];
  for (const { domain, url } of all) {
    if (out.length < 3 && url?.startsWith("https://") && url.length <= 300 && !out.some((c) => c.domain === domain)) out.push({ domain, url });
  }
  return out;
}

export function readAnswers(asked: Asked[], regionOf: (slug: string) => string | null) {
  const prices: PriceLine[] = [];
  const phones: PhoneLine[] = [];
  const papers: Paper[] = [];
  for (const { question, responses } of asked) {
    for (const r of responses) {
      if (r.status !== "ok" || !r.response_text) continue;
      const base = { model: r.model_id, question: question.slug, region: regionOf(question.slug) };
      const source: AnswerSource = {
        asked: question.text, ...(r.measured_at && { measuredAt: r.measured_at }), cites: citesOf(r.citations),
        ...(question.status && question.status !== "active" && { gone: true as const }),
      };
      const lines = plainLines(r.response_text);
      const [priced, called] = [prices.length, phones.length];
      for (const text of lines.flatMap(sentences)) {
        const amounts = findAmounts(text);
        if (amounts.length > 0) prices.push({ ...base, text, amounts, source });
      }
      lines.forEach((line, i) => {
        for (const m of line.matchAll(/(?<![\d-])(0\d{1,2}[-.) ]\s?\d{3,4}[-. ]\d{4}|1[5-8]\d{2}[-. ]\d{4}|050\d[-. ]\d{3,4}[-. ]\d{4})(?![\d-])/g)) {
          const vendor = ownerOf(lines, i, m.index, r.entities);
          if (vendor) phones.push({ ...base, phone: m[1].replace(/\D+/g, "-"), vendor });
        }
      });
      if (base.region) papers.push({ ...base, region: base.region, phone: phones.length > called, price: prices.length > priced });
    }
  }
  return { prices, phones, papers };
}

/** 번호 바로 앞에 가장 가까이 적힌 업체. 같은 줄을 먼저 보고 없으면 앞의 두 줄까지 거슬러 간다. */
function ownerOf(lines: string[], row: number, col: number, entities: Answer["entities"]) {
  for (let i = row; i >= Math.max(0, row - 2); i--) {
    const text = i === row ? lines[i].slice(0, col) : lines[i];
    let best: { id: string; name: string; at: number } | null = null;
    for (const e of entities) {
      const at = e.name && !PLATFORM.test(e.name) ? text.lastIndexOf(e.name) : -1;
      if (at >= 0 && (!best || at > best.at || (at === best.at && e.name!.length > best.name.length))) best = { id: e.id, name: e.name!, at };
    }
    if (best) return { id: best.id, name: best.name };
  }
  return null;
}
