import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { decodeStamps, gradeBoss, parseSetNo, pickSet, SET_SIZE } from "@/game/boss";
import { cardFonts } from "@/lib/card-fonts";
import { summarize } from "@/lib/gaps";
import { loadHome } from "@/lib/genrank/load";
import { DISCLAIMER, shortRegion, SOURCE, weekLabel } from "@/lib/labels";

const LABEL = { approve: "승인", reject: "반려" } as const;
const COLOR = { approve: "#1553B7", reject: "#C81E2C" } as const;

/** a가 있으면 체험 결과 카드, 없으면 첫 화면의 링크 미리보기 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const home = await loadHome();
  const stamps = decodeStamps(q.get("a") ?? "");
  const wide = q.get("size") === "og";
  const [width, height] = wide ? [1200, 630] : [1080, 1080];
  if (stamps && q.get("w") !== home.week) return new Response("측정 주가 바뀌어 이 기안은 다시 채점할 수 없습니다.", { status: 404 });

  const set = stamps ? pickSet(home.drafts, home.week, parseSetNo(q.get("s") ?? "")) : [];
  const r = stamps ? gradeBoss(set, stamps) : null;
  const { total, absent } = summarize(home.gaps);
  const foot = `${weekLabel(home.week)} · ${SOURCE}`;

  return new ImageResponse(
    (
      <div style={{ width, height, display: "flex", background: "#E9ECF0", padding: wide ? 32 : 48, fontFamily: "Pretendard", color: "#191F28" }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#fff", border: "3px solid #191F28", padding: wide ? "28px 44px" : "44px 52px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: wide ? 26 : 32 }}>
            <span style={{ fontWeight: 700 }}>반려방지</span><span>{r ? "나는 어떤 부장일까" : "부장 체험"}</span>
          </div>
          {r && stamps ? (
            <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: wide ? 14 : 40 }}>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <span style={{ fontSize: wide ? 68 : 92, fontWeight: 700, lineHeight: 1.2 }}>{r.title}</span>
                  <span style={{ fontSize: wide ? 26 : 32, marginTop: 6 }}>{r.line}</span>
                </div>
                <div style={{ display: "flex", alignItems: "baseline", color: "#C81E2C", fontWeight: 700 }}>
                  <span style={{ fontSize: wide ? 110 : 150, lineHeight: 1 }}>{r.correct}</span><span style={{ fontSize: wide ? 44 : 56 }}>{`/${SET_SIZE}`}</span>
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", borderTop: "3px solid #191F28" }}>
                {set.map((d, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", borderBottom: "1px solid #C9CED6", padding: wide ? "6px 0" : "17px 0", fontSize: wide ? 23 : 30 }}>
                    <span style={{ flex: 1 }}>{`${shortRegion(d.region.label)} ${d.category.label}, ${d.vendor.name.length > 13 ? `${d.vendor.name.slice(0, 12)}…` : d.vendor.name}`}</span>
                    <span style={{ marginRight: 24, color: "#4E5968" }}>{`${d.asked}번 중 ${d.said}번`}</span>
                    <span style={{ width: wide ? 150 : 190, display: "flex", justifyContent: "flex-end", fontWeight: 700, color: COLOR[stamps[i]] }}>{`${LABEL[stamps[i]]} ${stamps[i] === d.answer ? "○" : "×"}`}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", margin: "auto 0" }}>
              <span style={{ fontSize: wide ? 76 : 84, fontWeight: 700 }}>오늘은 당신이 부장입니다</span>
              <span style={{ fontSize: wide ? 34 : 38, marginTop: 18, lineHeight: 1.5 }}>{`AI가 전국 1위로 꼽은 업체도 지역 ${total}곳 중 ${absent}곳에서는 한 번도 안 나옵니다.`}</span>
              <span style={{ fontSize: wide ? 34 : 38, lineHeight: 1.5 }}>직원이 AI만 믿고 올린 기안, 승인할까요?</span>
            </div>
          )}
          {r && <span style={{ marginTop: wide ? 12 : 28, fontSize: wide ? 18 : 22, color: "#4E5968" }}>{DISCLAIMER}</span>}
          <span style={{ marginTop: 6, fontSize: wide ? 21 : 25, fontWeight: 700 }}>{foot}</span>
        </div>
      </div>
    ),
    { width, height, fonts: await cardFonts(), headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" } },
  );
}
