import type { Backing } from "../forensics/types.ts";

export interface Bin { low: number; high: number; count: number }
export interface RegionPrice { region: string; median: number; count: number; /** 전국과 지역 답변 전체의 가운데 값과 견준 차이(%) */ rate: number }

/** AI 답변에서 뽑은 값의 성질. 실제 거래 가격이 아니다. */
export interface MarketInsight {
  sampleCount: number;
  q25: number;
  median: number;
  q75: number;
  /** (q75 - q25) / 가운데 값, % */
  spreadRate: number;
  spread: "낮음" | "보통" | "높음";
  bins: Bin[];
  /** 값이 3개 이상 나온 지역만. 차이가 큰 순서 */
  regions: RegionPrice[];
  /** 같은 질문에 AI 두 곳 이상이 값을 말한 수와, 그 값들이 20% 안에서 맞은 수 */
  agreement: { compared: number; agreed: number };
  /** 견적에서 확인할 조건을 값과 함께 적은 문장 */
  conditions: ({ id: string } & Backing)[];
}
