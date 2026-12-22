import type { NextRequest } from "next/server";
import { getVerdict } from "@/lib/cases";
import { dayName, nextMonday, renewDay, todayKst } from "@/lib/contracts";
import { isKnownCase } from "@/lib/genrank/load";
import { nextCheck, quotePath, resultPath, vendorKey } from "@/lib/labels";
import { itemOf } from "@/lib/quotes/items";
import { parseMoney, parseQty, won } from "@/lib/quotes/quotes";
import { SITE_URL } from "@/lib/site";

const escape = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");

/** RFC 5545: 한 줄은 75바이트까지. 한글이 중간에 잘리지 않게 글자 단위로 접는다. */
function fold(line: string): string {
  const out: string[] = [];
  let now = "";
  for (const ch of line) {
    if (Buffer.byteLength(now + ch) > 73) { out.push(now); now = ""; }
    now += ch;
  }
  return [...out, now].join("\r\n ");
}

interface Event { uid: string; stamp: string; date: string; title: string; note: string; url: string }

/** 그날 오전 9시(한국 시간)에 10분짜리 일정 하나 */
function ics({ uid, stamp, date, title, note, url }: Event): Response {
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//banryeo-bangji//KO", "BEGIN:VEVENT",
    `UID:${uid}@banryeo-bangji`, `DTSTAMP:${stamp}T000000Z`,
    `DTSTART:${date}T000000Z`, `DTEND:${date}T001000Z`,
    `SUMMARY:${escape(title)}`, `DESCRIPTION:${escape(`${note}\n${url}`)}`, `URL:${url}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escape(title)}`, "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ];
  return new Response(`${lines.map(fold).join("\r\n")}\r\n`, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="banryeo-bangji.ics"' },
  });
}
const compact = (date: string) => date.replaceAll("-", "");

/** 계약이 끝나기 30일 전. 업체 이름은 서버로 보내지 않는다. */
function renewal(q: URLSearchParams): Response {
  const item = itemOf(q.get("q") ?? "");
  const total = parseMoney(q.get("p") ?? "");
  const end = q.get("d") ?? "";
  const region = q.get("r") ?? "";
  const today = todayKst();
  if (!item || !total || !/^\d{4}-\d{2}-\d{2}$/.test(end) || Number.isNaN(Date.parse(end)) || end <= today || (region && !isKnownCase(item.category, region))) {
    return new Response("달력에 넣을 수 없는 계약입니다.", { status: 400 });
  }
  const qty = parseQty(q.get("n") ?? "", item);
  return ics({
    uid: `${item.slug}-${region}-${compact(end)}-${total}`, stamp: compact(today), date: compact(renewDay(end, today)),
    title: `${item.label} 견적 다시 받기`,
    note: `${dayName(end)}에 끝나거나 다시 맡길 일입니다. 지난 금액은 ${won(total)}입니다. 그 주의 AI 답변에 나온 값과 견줘 보세요.`,
    url: SITE_URL + quotePath(item.slug, region, { total, qty }),
  });
}

/** 새 값이 나온 뒤 첫 월요일에 같은 견적을 다시 견주라는 일정 */
function recheck(q: URLSearchParams): Response {
  const item = itemOf(q.get("q") ?? "");
  const total = parseMoney(q.get("p") ?? "");
  const region = q.get("r") ?? "";
  if (!item || !total || (region && !isKnownCase(item.category, region))) return new Response("달력에 넣을 수 없는 견적입니다.", { status: 400 });
  const qty = parseQty(q.get("n") ?? "", item);
  const today = todayKst();
  const date = nextMonday(today);
  return ics({
    uid: `${item.slug}-${region}-${compact(date)}-${total}-again`, stamp: compact(today), date: compact(date),
    title: `${item.label} 견적, 달라진 값 확인`,
    note: `이번 주 AI 답변의 값으로 ${won(total)} 견적의 도장을 다시 찍어 보세요.`,
    url: SITE_URL + quotePath(item.slug, region, { total, qty }),
  });
}

/** 다음 측정 결과가 나온 월요일 오전 9시에 같은 기안을 다시 열라는 일정. q를 주면 견적을 다시 받을 날의 일정 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  if (q.has("q")) return q.has("d") ? renewal(q) : recheck(q);
  const ref = { category: q.get("c") ?? "", region: q.get("r") ?? "", vendor: q.get("v") ?? "" };
  const result = await getVerdict(ref);
  if (result.kind !== "ok") return new Response("이번 측정 주 자료에 없는 기안입니다.", { status: 404 });
  const { verdict: v } = result;
  const { date } = nextCheck(v.week);
  return ics({
    uid: `${v.category.key}-${v.region.slug}-${v.vendor.id}-${date}`, stamp: compact(v.week), date,
    title: `${v.vendor.name} 기안 다시 확인`, note: "새 측정 주 자료로 판정이 바뀌었는지 확인하세요.",
    url: SITE_URL + resultPath({ ...ref, vendor: vendorKey(v.vendor) }, { week: v.week }),
  });
}
