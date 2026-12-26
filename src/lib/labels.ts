import type { Surface } from "./genrank/types.ts";
import type { Outcome, QuestionId, Stamp } from "./verdict/types.ts";

const SURFACES: Record<string, string> = {
  "serpapi/naver-ai-overview": "네이버 AI 브리핑",
  "serpapi/naver-ai-mode": "네이버 AI 탭",
  "serpapi/google-ai-overview": "구글 AI 개요",
};
const PROVIDERS: Record<string, string> = { openai: "ChatGPT 계열", anthropic: "Claude", google: "Gemini" };

/** 측정 모델은 바뀔 수 있어, 모르는 AI는 API가 준 이름을 그대로 쓴다. */
export function surfaceLabel(s: Surface): string {
  return SURFACES[s.id] ?? PROVIDERS[s.id.split("/")[0]] ?? s.name;
}

export const STAMP_LABEL: Record<Stamp, string> = { pass: "통과", fix: "보완", reject: "반려", none: "자료 없음" };
export const OUTCOME_LABEL: Record<Outcome, string> = { approved: "승인", conditional: "조건부 승인", rejected: "반려" };
export const OUTCOME_LINE: Record<Outcome, string> = {
  approved: "이대로 올려도 되겠어.",
  conditional: "막힌 질문만 보완해서 올려.",
  rejected: "근거 다시 챙겨 와.",
};

export const DISCLAIMER = "AI 답변에 언급된 근거를 점검한 결과이며, 업체의 품질을 평가하거나 시세를 검증한 것이 아닙니다.";
export const SOURCE = "출처: GenRank.com";

export function weekLabel(week: string): string {
  return `측정 주: ${week} 시작`;
}

/** "서울특별시 강남구"는 강남, "부산광역시"는 부산 */
export function shortRegion(label: string): string {
  return label.split(" ").at(-1)!.replace(/(특별자치시|특별시|광역시|시|구)$/, "");
}

/** 문장 속에서 쓰는 주 이름. "12월 20일 주" */
export function weekName(week: string): string {
  const [, m, d] = week.split("-").map(Number);
  return `${m}월 ${d}일 주`;
}

/** 다음 측정이 시작되는 일요일. "12월 27일 일요일" */
export function nextMeasure(week: string): string {
  const d = new Date(`${week}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 7);
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 일요일`;
}

/** 새 자료가 나온 뒤 첫 월요일. 달력 알림을 이날 오전 9시에 건다. */
export function nextCheck(week: string): { date: string; label: string } {
  const d = new Date(`${week}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 8);
  return { date: d.toISOString().slice(0, 10).replaceAll("-", ""), label: `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 월요일` };
}

/** 주소에 쓰는 짧은 업종 이름. "services-home-pest-control" → "pest-control" */
export const leafOf = (key: string) => key.split("-").slice(2).join("-");

/** vendor는 GenRank slug 또는 id */
export interface CaseRef { category: string; region: string; vendor: string }
export const vendorKey = (v: { id: string; slug: string | null }) => v.slug ?? v.id;

/** 업종, 질문, 기안, 브랜드마다 고유한 주소를 갖는다. */
export const categoryPath = (category: string) => `/c/${leafOf(category)}`;
export const questionPath = (category: string, region: string) => `${categoryPath(category)}/${region}`;
export const brandPath = (v: { id: string; slug: string | null }) => `/b/${encodeURIComponent(vendorKey(v))}`;

export type Sign = "approve" | `reject-${QuestionId}`;
export function parseSign(raw: string): Sign | null {
  return /^(approve|reject-(trend|agreement|region|sources))$/.test(raw) ? (raw as Sign) : null;
}

/** play: 질문을 하나씩 보여 준다. ask: 부장님께 결재를 요청한다. sign: 부장님이 찍은 결과. */
export function resultPath(c: CaseRef, extra: { week?: string; play?: boolean; ask?: boolean; sign?: Sign } = {}): string {
  const q = new URLSearchParams();
  if (extra.week) q.set("w", extra.week);
  if (extra.play) q.set("play", "1");
  if (extra.ask) q.set("ask", "1");
  if (extra.sign) q.set("sign", extra.sign);
  const path = `${questionPath(c.category, c.region)}/${encodeURIComponent(c.vendor)}`;
  return q.size ? `${path}?${q}` : path;
}

/** 부장님께 드릴 답을 쓰는 주소 */
export const replyPath = (c: CaseRef) => `${resultPath(c)}/reply`;

/** 견적 결재 주소. sign은 부장님이 찍은 결과 */
export type QuoteSign = "approve" | "reject-price" | "reject-scope" | "reject-compare";
export const QUOTE_REASONS: Record<Exclude<QuoteSign, "approve">, string> = {
  "reject-price": "조금 더 깎아 와.",
  "reject-scope": "뭐가 포함된 값이야?",
  "reject-compare": "다른 데 견적도 받아 봤어?",
};
export const parseQuoteSign = (raw: string): QuoteSign | null => (raw === "approve" || Object.hasOwn(QUOTE_REASONS, raw) ? (raw as QuoteSign) : null);
export function quotePath(item: string, region: string, extra: { total?: number; qty?: number; ask?: boolean; sign?: QuoteSign } = {}): string {
  const q = new URLSearchParams();
  if (extra.total) q.set("p", String(extra.total));
  if (extra.total && extra.qty) q.set("n", String(extra.qty));
  if (extra.ask) q.set("ask", "1");
  if (extra.sign) q.set("sign", extra.sign);
  const path = `/q/${item}${region ? `/${region}` : ""}`;
  return q.size ? `${path}?${q}` : path;
}
