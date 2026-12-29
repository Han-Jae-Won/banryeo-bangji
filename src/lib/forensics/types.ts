import type { Quote } from "../quotes/quotes.ts";
import type { Rule } from "../quotes/rules.ts";

/** 견적에서 확인할 것의 갈래 */
export type FindingKind = "hidden" | "vat" | "scope" | "extra" | "duplicate" | "warranty" | "payment";
/** warn 주의, check 확인 필요, review 검토. 어느 것도 잘못된 견적이라는 뜻이 아니다. */
export type FindingLevel = "warn" | "check" | "review";

/** 같은 조건을 AI 답변이 값과 함께 적었는지 센 결과 */
export interface Backing { label: string; total: number; said: Quote[] }

export interface Finding {
  id: string;
  kind: FindingKind;
  level: FindingLevel;
  /** 결과의 이름. 저장과 결재 문서에도 이 말만 쓴다. */
  label: string;
  /** 문자에서 찾은 말과 그 자리. 적혀 있지 않은 조건이면 둘 다 null */
  words: string | null;
  at: [start: number, end: number] | null;
  why: string;
  /** 업체에 물어볼 한 문장 */
  ask: string;
  rule?: Rule;
  backing?: Backing;
}
