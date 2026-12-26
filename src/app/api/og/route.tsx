import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { REGION_PASS } from "@/lib/verdict/questions";
import { findBrand } from "@/lib/brands";
import { cardFonts } from "@/lib/card-fonts";
import { findGap } from "@/lib/gaps";
import { catalog, categoryLabel, isKnownCase, loadEdition, loadEditions } from "@/lib/genrank/load";
import { loadItem } from "@/lib/quotes/load";
import { itemOf } from "@/lib/quotes/items";
import { judgePrice, marketOf, parseMoney, parseQty, range, won } from "@/lib/quotes/quotes";
import { shortRegion, SOURCE, weekLabel } from "@/lib/labels";
import { sortLocal } from "@/lib/local";

/** 견적 페이지: 금액이 있으면 판정을, 없으면 보통 범위를 크게 쓴다. */
async function quoteCard(q: URLSearchParams): Promise<Card | null> {
  const item = itemOf(q.get("q") ?? "");
  const region = q.get("r") ?? "";
  if (!item || (region && !isKnownCase(item.category, region))) return null;
  const data = (await loadItem(item.slug))!;
  const m = marketOf(data.quotes, item.slug, region || null);
  const place = region ? `${shortRegion(catalog.regions[region])} ` : "";
  if (!m) return { title: `${place}${item.label}`, big: "?", unit: "", line: "이번 주 AI 답변에는 값이 너무 적습니다", week: data.week };
  const usual = `AI가 말한 보통 범위 ${item.per} ${range(m.low, m.high)}`;
  const total = parseMoney(q.get("p") ?? "");
  if (!total) return { title: `${place}${item.label} 견적, 얼마면 통과될까`, big: won(m.middle), unit: item.per, line: usual, week: data.week };
  const qty = parseQty(q.get("n") ?? "", item);
  const v = judgePrice(item, m, total, qty);
  return { title: `${place}${item.label}${item.qty ? ` ${qty}${item.qty.unit}` : ""} ${won(total)}`, big: q.has("ask") ? "결재 요청" : { approve: "승인", pricey: "반려", cheap: "보류" }[v.call], unit: q.has("ask") ? "" : `“${v.line}”`, line: usual, week: data.week };
}

interface Card { title: string; big: string; unit: string; line: string; week?: string }

const CHECK: Card = { title: "이 업체로 올려도 될까", big: "4", unit: "가지 질문", line: "지난주에도 그랬어? 다른 AI도 그래? 우리 지역에서도 알아줘?" };

async function find(c: string, r: string, b: string): Promise<Card | null> {
  if (b) {
    const data = await loadEditions();
    const brand = findBrand(data, b);
    if (!brand) return null;
    const enough = brand.rows.filter((x) => x.aiCount >= REGION_PASS).length;
    return { title: brand.name, big: `${enough}`, unit: `/ ${brand.rows.length}곳`, line: "지역 질문에서 AI 절반 이상이 이 이름을 말한 곳", week: data.week };
  }
  if (!catalog.categories.some((x) => x.key === c)) return null;
  const { week, category, regions } = await loadEdition(c);
  if (r) {
    if (!isKnownCase(c, r)) return null;
    const { ready } = sortLocal(category, regions.find((x) => x.region === r)!);
    const names = ready.slice(0, 3).map((v) => v.name).join(", ");
    return { title: `${shortRegion(catalog.regions[r])} ${categoryLabel(c)} 업체`, big: `${ready.length}`, unit: "곳", line: names ? `AI 절반 이상이 말한 곳: ${names}` : "AI 절반 이상이 말한 업체가 없습니다", week };
  }
  const gap = findGap(c, category.vendors, regions);
  const absent = gap.regions.filter((x) => x.said === 0).length;
  return { title: `${categoryLabel(c)} 업체 선정`, big: `${absent}`, unit: `/ ${gap.regions.length}곳`, line: `전국 1위 ${gap.leader.name}, 지역 이름을 넣으면 한 번도 안 나온 곳`, week };
}

/** 업종, 질문, 브랜드 페이지의 링크 미리보기. 페이지마다 그 페이지의 숫자를 그린다. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const card = q.has("check") ? CHECK : q.has("q") ? await quoteCard(q) : await find(q.get("c") ?? "", q.get("r") ?? "", q.get("b") ?? "");
  if (!card) return new Response("이번 측정 주 자료에 없는 페이지입니다.", { status: 404 });
  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: "flex", background: "#1F4A3D", padding: 36, fontFamily: "Pretendard", color: "#191F28" }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#fff", padding: "40px 56px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28 }}>
            <span style={{ fontWeight: 700 }}>반려방지</span><span>결재 올리기 전 사전 점검</span>
          </div>
          <span style={{ marginTop: 44, fontSize: card.title.length > 16 ? 56 : 72, fontWeight: 700, lineHeight: 1.2 }}>{card.title}</span>
          <div style={{ display: "flex", alignItems: "baseline", marginTop: "auto", color: "#C81E2C", fontWeight: 700 }}>
            <span style={{ fontSize: card.big.length > 6 ? 116 : 180, lineHeight: 1 }}>{card.big}</span><span style={{ fontSize: 48, marginLeft: 24 }}>{card.unit}</span>
          </div>
          <span style={{ marginTop: 12, fontSize: 32, lineHeight: 1.4 }}>{card.line}</span>
          <span style={{ marginTop: 22, fontSize: 22, color: "#4E5968" }}>{[card.week && weekLabel(card.week), SOURCE].filter(Boolean).join(" · ")}</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: await cardFonts(), headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" } },
  );
}
