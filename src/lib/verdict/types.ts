import type { Surface } from "../genrank/types.ts";

export type Stamp = "pass" | "fix" | "reject" | "none";
export type Outcome = "approved" | "conditional" | "rejected";
export type QuestionId = "trend" | "agreement" | "region" | "sources";

/** 화면에 그림으로 보여 줄 원자료 */
export type Evidence =
  | { kind: "ranks"; weeks: string[]; ranks: (number | null)[] }
  | { kind: "repeat"; said: number; asked: number }
  | { kind: "ais"; items: { id: string; name: string; on: boolean }[] }
  | { kind: "sources"; top: { domain: string; share: number }[]; rest: number }
  | { kind: "empty" };

export interface Check {
  id: QuestionId;
  /** 부장님 질문 */
  question: string;
  stamp: Stamp;
  /** 판정 근거가 된 핵심 숫자 */
  value: string;
  /** 사유서에 그대로 들어가는 문장 */
  answer: string;
  evidence: Evidence;
}

export interface Alternative { id: string; slug: string | null; name: string; aiCount: number }

export interface Verdict {
  vendor: { id: string; slug: string | null; name: string; scope: "national" | "regional"; rank: number | null };
  category: { key: string; label: string };
  region: { slug: string; label: string };
  week: string;
  surfaces: Surface[];
  outcome: Outcome;
  checks: Check[];
  /** 같은 지역에서 후보보다 더 많은 AI가 언급한 업체 */
  alternatives: Alternative[];
}
