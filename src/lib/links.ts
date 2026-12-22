/** 숫자가 나온 GenRank.com 페이지. 경로에 쓰는 key와 slug는 API가 준 값 그대로다. */
const SITE = "https://www.genrank.com/ko-kr";

export const genrankCategory = (key: string) => `${SITE}/c/${key}`;
export const genrankRegion = (key: string, region: string) => `${SITE}/c/${key}/r/${region}`;
export const genrankQuestion = (key: string, region: string) => `${SITE}/q/${key}--${region}`;
/** 브랜드 주소를 모르면 그 업체가 나온 페이지로 보낸다. */
export const genrankBrand = (slug: string | null, fallback: string) => (slug ? `${SITE}/e/${encodeURIComponent(slug)}` : fallback);
export const genrankAsked = (slug: string) => `${SITE}/q/${slug}`;
