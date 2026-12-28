import { vatOf, type Quote } from "./quotes.ts";
import { ruleOf, type Rule } from "./rules.ts";

/** 업체 문자에 흔히 적히고, 공식 기준이 따로 있는 말 */
export interface TermCount { id: string; label: string; total: number; said: Quote[]; rule: Pick<Rule, "title" | "source" | "url" | "ask"> }

/** "부가세 별도"의 별도까지 추가 비용으로 세지 않도록 뺀다. */
const VAT = /(?:부가세|부가가치세|VAT)[^\n.,]{0,8}?(?:별도|미포함|제외|포함)/gi;
const TERMS: { id: string; label: string; rule: string; found: (text: string) => boolean }[] = [
  { id: "deposit", label: "계약금, 선금", rule: "moving-deposit", found: (t) => /계약금|선금|선불|예약금/.test(t) },
  { id: "receipt", label: "현금영수증, 세금계산서", rule: "cash", found: (t) => /현금영수증|세금계산서/.test(t) },
  { id: "vat", label: "부가세 별도, 포함", rule: "vat", found: (t) => vatOf(t) !== null },
  { id: "extra", label: "추가 비용, 별도 비용", rule: "cleaning-extra", found: (t) => /추가|별도|초과|사다리차/.test(t.replace(VAT, "")) },
];

/** AI가 값을 말한 문장마다, 결재를 막는 말이 함께 적혔는지 센다. */
export const countTerms = (quotes: Quote[]): TermCount[] =>
  TERMS.map(({ id, label, rule, found }) => ({ id, label, total: quotes.length, said: quotes.filter((q) => found(q.text)), rule: ruleOf(rule) }));
