import type { Metadata } from "next";

/**
 * 페이지마다 다는 제목, 설명, 대표 주소, 공유 그림. 모든 page.tsx가 이 함수로 자기 내용을 넣는다.
 * image는 그 페이지의 숫자를 그리는 1200×630 그림의 주소다.
 */
export function pageHead({ title, description, path, image, index = true, full = false }: {
  title: string; description: string; path: string; image: string;
  /** 검색에 싣지 않는 화면은 false */
  index?: boolean;
  /** 제목 뒤에 "| 반려방지"를 붙이지 않는다 */
  full?: boolean;
}): Metadata {
  const images = [{ url: image, width: 1200, height: 630, alt: title }];
  return {
    title: full ? { absolute: title } : title, description, alternates: { canonical: path },
    ...(!index && { robots: { index: false } }),
    openGraph: { title, description, url: path, images, siteName: "반려방지", locale: "ko_KR", type: "website" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
