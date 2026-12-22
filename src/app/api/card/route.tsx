import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { getVerdict } from "@/lib/cases";
import { DISCLAIMER, OUTCOME_LABEL, OUTCOME_LINE, SOURCE, STAMP_LABEL, weekLabel } from "@/lib/labels";
import type { Stamp } from "@/lib/verdict/types";

const font = (name: string) => readFile(join(process.cwd(), "assets/fonts", name));
const fonts = Promise.all([font("Pretendard-Medium.otf"), font("Pretendard-Bold.otf")]);

const COLOR: Record<Stamp, string> = { pass: "#1553B7", fix: "#8A5200", reject: "#C81E2C", none: "#5B6470" };

/** size=og는 링크 미리보기(가로), 그 외에는 저장·공유용 세로 카드 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const result = await getVerdict({ category: q.get("c") ?? "", region: q.get("r") ?? "", vendor: q.get("v") ?? "" });
  if (result.kind !== "ok") return new Response("이번 측정 주 자료에 없는 기안입니다.", { status: 404 });
  const { verdict: v } = result;
  const wide = q.get("size") === "og";
  const [medium, bold] = await fonts;
  const [width, height] = wide ? [1200, 630] : [1080, 1080];
  const nameSize = v.vendor.name.length > 14 ? (wide ? 48 : 60) : wide ? 68 : 88;

  return new ImageResponse(
    (
      <div style={{ width, height, display: "flex", background: "#E9ECF0", padding: wide ? 36 : 56, fontFamily: "Pretendard", color: "#191F28" }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#fff", border: "3px solid #191F28", padding: wide ? "32px 44px" : "48px 56px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: wide ? 26 : 34 }}>
            <span style={{ fontWeight: 700 }}>반려방지</span>
            <span>{`${v.region.label} ${v.category.label}`}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: wide ? 22 : 56, gap: 32 }}>
            <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
              <span style={{ fontSize: nameSize, fontWeight: 700, lineHeight: 1.2 }}>{v.vendor.name}</span>
              <span style={{ fontSize: wide ? 30 : 40, marginTop: 14 }}>{`“${OUTCOME_LINE[v.outcome]}”`}</span>
            </div>
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center",
              width: wide ? 176 : 240, height: wide ? 176 : 240, borderRadius: 999, border: "9px solid #C81E2C", color: "#C81E2C",
              fontWeight: 700, fontSize: v.outcome === "conditional" ? (wide ? 44 : 60) : wide ? 62 : 84, lineHeight: 1.15, transform: "rotate(-8deg)",
            }}>
              {v.outcome === "conditional" ? (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}><span>조건부</span><span>승인</span></div>
              ) : OUTCOME_LABEL[v.outcome]}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", borderTop: "3px solid #191F28" }}>
            {v.checks.map((c) => (
              <div key={c.id} style={{ display: "flex", alignItems: "center", borderBottom: "1px solid #C9CED6", padding: wide ? "9px 0" : "24px 0", fontSize: wide ? 25 : 34 }}>
                <span style={{ flex: 1 }}>{c.question}</span>
                <span style={{ marginRight: 28, fontSize: wide ? 23 : 30, color: "#4E5968" }}>{c.value}</span>
                <span style={{ width: wide ? 104 : 138, justifyContent: "flex-end", display: "flex", fontWeight: 700, color: COLOR[c.stamp] }}>{STAMP_LABEL[c.stamp]}</span>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: wide ? 16 : 40, fontSize: wide ? 19 : 23, color: "#4E5968" }}>
            <span>{DISCLAIMER}</span>
            <span style={{ marginTop: 8, fontWeight: 700, color: "#191F28" }}>{`${weekLabel(v.week)} · ${SOURCE}`}</span>
          </div>
        </div>
      </div>
    ),
    {
      width, height,
      fonts: [
        { name: "Pretendard", data: medium, weight: 500 },
        { name: "Pretendard", data: bold, weight: 700 },
      ],
      headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" },
    },
  );
}
