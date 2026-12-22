import type { NextRequest } from "next/server";
import { getVerdict } from "@/lib/cases";
import { nextCheck, resultPath, vendorKey } from "@/lib/labels";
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

/** 다음 측정 결과가 나온 월요일 오전 9시에 같은 기안을 다시 열라는 달력 일정 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const ref = { category: q.get("c") ?? "", region: q.get("r") ?? "", vendor: q.get("v") ?? "" };
  const result = await getVerdict(ref);
  if (result.kind !== "ok") return new Response("이번 측정 주 자료에 없는 기안입니다.", { status: 404 });
  const { verdict: v } = result;
  const { date } = nextCheck(v.week);
  const url = SITE_URL + resultPath({ ...ref, vendor: vendorKey(v.vendor) }, { week: v.week });
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//banryeo-bangji//KO", "BEGIN:VEVENT",
    `UID:${v.category.key}-${v.region.slug}-${v.vendor.id}-${date}@banryeo-bangji`,
    `DTSTAMP:${v.week.replaceAll("-", "")}T000000Z`,
    `DTSTART:${date}T000000Z`, `DTEND:${date}T001000Z`,
    `SUMMARY:${escape(`${v.vendor.name} 기안 다시 확인`)}`,
    `DESCRIPTION:${escape(`새 측정 주 자료로 판정이 바뀌었는지 확인하세요.\n${url}`)}`,
    `URL:${url}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escape(`${v.vendor.name} 기안 다시 확인`)}`, "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ];
  return new Response(`${lines.map(fold).join("\r\n")}\r\n`, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="banryeo-bangji.ics"' },
  });
}
