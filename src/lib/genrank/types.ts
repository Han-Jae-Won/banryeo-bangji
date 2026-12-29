/** 출처 유형은 GenRank API가 주는 9개 값을 그대로 쓴다. */
export type SourceType =
  | "portal" | "social" | "community" | "directory" | "shopping"
  | "media" | "reference" | "public" | "other";

export interface Surface { id: string; name: string }
export interface SourceCount { domain: string; type: SourceType; answers: number }

export interface NationalVendor {
  id: string;
  /** GenRank.com 브랜드 페이지 주소에 쓰인다. 모르면 null */
  slug: string | null;
  name: string;
  /** weeks와 같은 순서. 순위에 없던 주는 null */
  ranks: (number | null)[];
  /** surfaces와 같은 순서 */
  mentions: number[];
  /** 업종 상위 출처 가운데 이 업체를 언급한 답변이 인용한 곳 */
  sources: SourceCount[];
}

/** 한 업종의 한 측정 주. 숫자는 모두 API 응답 그대로다. */
export interface CategoryEdition {
  category: string;
  week: string;
  weeks: string[];
  surfaces: Surface[];
  trials: number[];
  vendors: NationalVendor[];
}

export interface RegionalVendor {
  id: string;
  slug: string | null;
  name: string;
  nationalId: string | null;
  mentions: number[];
  /** 이번 주 답변 중 이 업체를 언급한 답변이 인용한 곳 */
  sources: SourceCount[];
}

/** 한 업종의 지역 질문 하나, 한 측정 주. */
export interface RegionEdition {
  category: string;
  region: string;
  week: string;
  question: string;
  surfaces: Surface[];
  trials: number[];
  vendors: RegionalVendor[];
}

/** AI가 답변에서 인용한 페이지. API가 준 주소 그대로다. */
export interface Cite { domain: string; url: string }
/**
 * 값 하나가 나온 답변. GenRank API와 사이트에는 답변마다의 주소가 없어, 원문은 그 답변이 실린 질문 페이지로 잇는다.
 * measuredAt과 cites는 저장해 둔 2026-12-20 주 자료에는 없다.
 */
export interface AnswerSource {
  /** AI에게 실제로 물은 말 */
  asked: string;
  /** API가 준 측정 시각(ISO 8601) */
  measuredAt?: string;
  cites?: Cite[];
  /** 사라진 질문이라 원문 주소를 확인할 수 없으면 true */
  gone?: true;
}

export interface CatalogCategory { key: string; label: string; regions: string[] }
export interface Catalog {
  categories: CatalogCategory[];
  regions: Record<string, string>;
}
