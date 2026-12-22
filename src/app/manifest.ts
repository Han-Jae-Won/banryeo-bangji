import type { MetadataRoute } from "next";

/** 안드로이드에서 홈 화면에 설치하면 문자 앱의 공유 목록에 반려방지가 생긴다. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: "반려방지", short_name: "반려방지", lang: "ko",
    description: "업체가 보낸 견적 문자에 빨간펜을 긋고 도장을 찍습니다.",
    start_url: "/", display: "standalone", background_color: "#ffffff", theme_color: "#ffffff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    share_target: { action: "/share", method: "POST", enctype: "multipart/form-data", params: { title: "title", text: "text", url: "url" } },
  };
}
