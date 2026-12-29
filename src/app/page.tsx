import type { Metadata } from "next";
import { EXAMPLE, HomeView } from "@/components/home-view";
import { pickSet } from "@/game/boss";
import { BossGame } from "@/game/boss-game";
import { loadHome } from "@/lib/genrank/load";

/** 완성된 HTML만 보낸다. 자료가 바뀌면 서버가 뒤에서 다시 그린다. */
export const ensureStatic = "navigation";

const title = "반려방지, 이 견적 통과될까?";
const description = "업체가 보낸 견적 문자를 붙여 넣으면 부장님이 빨간펜으로 비싼 금액과 숨은 비용을 짚고 도장을 찍습니다. AI 6곳의 답변에 나온 값과 견줍니다.";
/** 첫 화면의 공유 그림에는 첫 화면에 놓인 예시 견적의 판정이 그려진다. */
const image = `/api/og?${new URLSearchParams({ q: EXAMPLE.item, r: EXAMPLE.region, p: String(EXAMPLE.total), n: String(EXAMPLE.qty) })}`;
const images = [{ url: image, width: 1200, height: 630, alt: title }];
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", images, siteName: "반려방지", locale: "ko_KR", type: "website" },
  twitter: { card: "summary_large_image", title, description, images },
};

export default async function Home() {
  const home = await loadHome();
  return <HomeView game={<BossGame key={`${home.week}#1`} set={pickSet(home.drafts, home.week, 1)} no={1} week={home.week} challenge={null} />} />;
}
