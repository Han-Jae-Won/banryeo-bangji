import type { PriceLine } from "../answers/extract.ts";
import type { AnswerSource } from "../genrank/types.ts";
import { EXTRAS, ITEMS, type QuoteItem } from "./items.ts";

/** AI가 말한 값 하나. 금액은 단위당 원 */
export interface Quote { item: string; model: string; question: string; region: string | null; text: string; low: number; high: number;
  /** "얼마부터"로 적힌 시작 가격 */
  from: boolean;
  /** 이 값이 나온 답변. 값에서 원문까지 거슬러 갈 수 있게 함께 들고 다닌다. */
  source?: AnswerSource }

export function readQuotes(category: string, lines: PriceLine[]): Quote[] {
  const items = [...EXTRAS, ...ITEMS].filter((i) => i.category === category);
  const out: Quote[] = [];
  const seen = new Set<string>();
  for (const { amounts, ...line } of lines) {
    amounts.forEach((a, n) => {
      // 앞 금액의 설명이 뒤 금액에 붙지 않게, 바로 앞 금액 다음부터만 읽는다.
      const before = line.text.slice(n > 0 ? amounts[n - 1].end : 0, a.at);
      for (const item of items) {
        const by = item.match(before, line.text);
        if (!by) continue;
        const low = Math.round(a.low / by), high = Math.round(a.high / by);
        if (low < item.range[0] || high > item.range[1]) continue;
        const id = [item.slug, line.model, line.question, low, high].join();
        if (!seen.has(id)) { seen.add(id); out.push({ item: item.slug, ...line, low, high, from: /^\s?(?:~|부터|이상|대부터|선부터)/.test(line.text.slice(a.end)) }); }
        break;
      }
    });
  }
  return out;
}

export const mid = (q: Pick<Quote, "low" | "high">) => (q.low + q.high) / 2;
/** 이보다 적으면 판정하지 않는다. */
export const ENOUGH = 3;

export interface Market { quotes: Quote[]; scope: "region" | "all"; low: number; high: number; middle: number; ais: number; froms: number }

const at = (sorted: number[], p: number) => {
  const i = (sorted.length - 1) * p;
  const f = Math.floor(i);
  return sorted[f] + (sorted[Math.min(f + 1, sorted.length - 1)] - sorted[f]) * (i - f);
};

/** 12,537원처럼 계산에서 생긴 끝자리를 세 자리까지만 남긴다. */
const tidy = (n: number) => Number(n.toPrecision(3));

/** 그 지역에서 나온 값이 5개 이상이면 지역 값만, 아니면 전국과 다른 지역의 값까지 함께 본다. 가운데 절반을 보통 범위로 삼는다. */
export function marketOf(all: Quote[], item: string, region: string | null): Market | null {
  const mine = all.filter((q) => q.item === item);
  const local = region ? mine.filter((q) => q.region === region) : [];
  const scope = local.length >= 5 ? "region" : "all";
  const quotes = scope === "region" ? local : mine;
  if (quotes.length < ENOUGH) return null;
  const mids = quotes.map(mid).sort((a, b) => a - b);
  return { quotes, scope, low: tidy(at(mids, 0.25)), high: tidy(at(mids, 0.75)), middle: tidy(at(mids, 0.5)), ais: new Set(quotes.map((q) => q.model)).size, froms: quotes.filter((q) => q.from).length };
}

export type PriceCall = "approve" | "cheap" | "pricey";
export interface PriceVerdict { call: PriceCall; line: string; note: string; unit: number; target: number; over: number; above: number }

const round = (n: number, step: number) => Math.round(n / step) * step;

/** 받은 총액을 단가로 바꿔 보통 범위와 견준다. target은 업체에 조정을 부탁할 총액이다. */
export function judgePrice(item: QuoteItem, m: Market, total: number, qty: number): PriceVerdict {
  const unit = total / qty;
  const target = round(m.high * qty, total >= 1_000_000 ? 10_000 : total >= 200_000 ? 5_000 : 1_000);
  const above = m.quotes.filter((q) => unit > mid(q)).length;
  const base = { unit, target, above, over: Math.max(0, total - target) };
  if (unit > m.high * 1.02) return { ...base, call: "pricey", line: "왜 이렇게 비싸?", note: "AI가 말한 보통 범위보다 비쌉니다. 조정을 부탁하거나 비싼 이유를 적어야 합니다." };
  if (unit < m.low * 0.85) return { ...base, call: "cheap", line: "너무 싼데, 뭐 빠진 거 아냐?", note: `보통 범위보다 많이 쌉니다. ${item.ask} 가운데 빠진 것이 없는지 먼저 물어보세요.` };
  return { ...base, call: "approve", line: "이 값이면 됐어.", note: "AI가 말한 보통 범위 안입니다. 포함 항목만 문자로 받아 두세요." };
}

/** 625000 → "62만 5,000원" */
export function won(n: number): string {
  const v = Math.round(n);
  const man = Math.floor(v / 10_000), rest = v % 10_000;
  if (man === 0) return `${rest.toLocaleString("ko-KR")}원`;
  return `${man.toLocaleString("ko-KR")}만${rest ? ` ${rest.toLocaleString("ko-KR")}` : ""}원`.replace("만원", "만 원");
}
export const range = (low: number, high: number) => (Math.round(low) === Math.round(high) ? won(low) : `${won(low)}~${won(high)}`);

/** 주소나 입력에서 온 숫자. 말이 안 되는 값은 받지 않는다. */
export function parseMoney(raw: string): number | null {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 1_000 && n <= 10_000_000_000 ? Math.round(n) : null;
}
export function parseQty(raw: string, item: QuoteItem): number {
  const n = Number(raw);
  return item.qty && Number.isFinite(n) && n >= 1 && n <= 10_000 ? n : item.qty?.initial ?? 1;
}

/** 근거로 먼저 보여 줄 문장. 지역 답변을 앞에, 같은 AI가 이어지지 않게 놓는다. */
export function pickEvidence(quotes: Quote[], region: string | null): Quote[] {
  const rest = [...quotes].sort((a, b) => Number(b.region === region) - Number(a.region === region));
  const first: Quote[] = [];
  for (const q of rest) if (!first.some((x) => x.model === q.model)) first.push(q);
  return [...first, ...rest.filter((q) => !first.includes(q))];
}

const amountOf = (item: QuoteItem, total: number, qty: number) => `${item.label}${item.qty ? ` ${qty.toLocaleString("ko-KR")}${item.qty.unit}` : ""} ${won(total)}`;

/** 업체에 보낼 문자. 판정에 따라 부탁하는 내용이 달라진다. */
export function vendorMessage(item: QuoteItem, m: Market, v: PriceVerdict, total: number, qty: number, asks: string[] = [], requests: string[] = []): string {
  const head = `안녕하세요. 보내 주신 ${amountOf(item, total, qty)} 견적 잘 받았습니다.`;
  const market = `회사 결재 때문에 찾아보니 AI 답변에 나온 값은 ${item.per} ${range(m.low, m.high)} 정도였습니다.`;
  const more = `${asks.length ? ` 그리고 ${asks.map((a) => `‘${a}’`).join(", ")} 부분은 금액이 얼마인지 숫자로 적어 주시면 좋겠습니다.` : ""}${requests.map((r) => ` ${r}`).join("")}`;
  if (v.call === "pricey") return `${head} ${market} ${won(v.target)} 정도로 조정이 가능할까요? 어렵다면 금액이 더 나온 이유를 알려 주세요.${more} 결재 문서에 함께 적겠습니다. 감사합니다.`;
  if (v.call === "cheap") return `${head} ${market} 견적이 ${requests.length ? "" : `${item.ask}까지 `}모두 포함된 금액인지, 따로 붙는 비용이 있는지 알려 주세요.${more} 감사합니다.`;
  return `${head} 이 금액으로 결재를 올리려고 합니다.${requests.length ? "" : ` ${item.ask} 가운데 포함된 것과 따로 받는 것을 문자로 정리해 주실 수 있을까요?`}${more} 감사합니다.`;
}

/** 결재 문서에 붙일 글 */
export function quoteMemo(item: QuoteItem, m: Market, v: PriceVerdict, total: number, qty: number, week: string,
  /** 문자에서 찾은 확인할 조건과, 값이 나온 질문 페이지 */
  extra: { checks: string[]; links: string[] } = { checks: [], links: [] }): string {
  return [
    `[견적 금액 검토] ${amountOf(item, total, qty)}`,
    `1. 받은 견적: ${item.per} ${won(v.unit)}`,
    `2. AI 답변에 나온 값: ${item.per} ${range(m.low, m.high)} (AI ${m.ais}곳, 값 ${m.quotes.length}개의 가운데 절반)`,
    `3. 검토 결과: ${v.call === "pricey" ? `보통 범위보다 ${won(v.over)} 높음. 조정 요청 필요` : v.call === "cheap" ? "보통 범위보다 많이 낮음. 빠진 항목 확인 필요" : "보통 범위 안"}`,
    `4. 계약 전 확인: ${extra.checks.length ? extra.checks.join(", ") : item.ask}`,
    ...(extra.links.length ? [`5. 근거 원문: ${extra.links.join(" , ")}`] : []),
    `측정 주 ${week}, 출처: GenRank.com. 범위는 AI 답변 문장에서 반려방지가 계산한 값이며 검증된 시세가 아님`,
  ].join("\n");
}

/** 값이 적힌 문장이 부가세를 어떻게 밝혔는지. "부가세 포함 여부를 확인하세요"는 밝힌 것이 아니다. */
export function vatOf(text: string): "별도" | "포함" | null {
  const m = text.match(/(?:부가세|부가가치세|VAT)[^.]{0,14}?(별도|포함(?! ?여부))/i);
  return m ? (m[1] as "별도" | "포함") : null;
}
