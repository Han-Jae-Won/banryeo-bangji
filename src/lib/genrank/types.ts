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

export interface CatalogCategory { key: string; label: string; regions: string[] }
export interface Catalog {
  categories: CatalogCategory[];
  regions: Record<string, string>;
}
