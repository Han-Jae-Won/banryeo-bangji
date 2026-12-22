import type { NextRequest } from "next/server";
import { catalog, isKnownCase, loadAnswers } from "@/lib/genrank/load";
import { byVendor, digits, samePlace, type Place } from "@/lib/phones";

interface KakaoPlace { place_name: string; phone: string; road_address_name: string; address_name: string; place_url: string }

/**
 * AI가 말한 업체 이름을 카카오맵에서 찾아 등록된 번호를 돌려준다.
 * 카카오 응답은 저장하지 않는다. 이번 주 AI 답변에 번호가 나온 업체만 찾으므로 아무 이름이나 조회할 수 없다.
 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const [c, r, v] = ["c", "r", "v"].map((k) => q.get(k) ?? "");
  if (!isKnownCase(c, r)) return Response.json({ code: "UNKNOWN_CASE" }, { status: 400 });
  const vendor = byVendor((await loadAnswers(c)).phones).find((x) => x.id === v);
  if (!vendor) return Response.json({ code: "UNKNOWN_VENDOR" }, { status: 404 });
  const key = process.env.KAKAO_REST_API_KEY;
  if (!key) return Response.json({ code: "NO_KEY" }, { status: 503 });

  const url = new URL("https://dapi.kakao.com/v2/local/search/keyword.json");
  url.search = new URLSearchParams({ query: `${catalog.regions[r]} ${vendor.name}`, size: "5" }).toString();
  try {
    const res = await fetch(url, { headers: { Authorization: `KakaoAK ${key}` }, cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`kakao ${res.status}`);
    const { documents } = (await res.json()) as { documents: KakaoPlace[] };
    const said = new Set(vendor.phones.map((p) => digits(p.phone)));
    const places = documents
      .filter((d) => said.has(digits(d.phone)) || samePlace(d.place_name, vendor.name))
      .map((d): Place & { same: boolean } => ({
        name: d.place_name, phone: d.phone, address: d.road_address_name || d.address_name, url: d.place_url, same: said.has(digits(d.phone)),
      }));
    return Response.json({ places }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error(`[kakao] ${e instanceof Error ? e.message : e}`);
    return Response.json({ code: "UNAVAILABLE" }, { status: 502 });
  }
}
