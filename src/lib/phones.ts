import type { PhoneLine } from "./answers/extract.ts";

/** AI가 어떤 업체의 것이라고 말한 번호 하나 */
export interface AiPhone { phone: string; models: string[]; question: string; region: string | null }

export const digits = (phone: string) => phone.replace(/\D/g, "");
const plain = (name: string) => name.replace(/\(.*?\)|주식회사|㈜|\s/g, "").toLowerCase();

/** 같은 번호끼리 모아, 더 많은 AI가 말한 번호부터 돌려준다. */
export function phonesOf(lines: PhoneLine[], vendor: { id: string; name: string }): AiPhone[] {
  const found = new Map<string, AiPhone>();
  for (const l of lines) {
    if (l.vendor.id !== vendor.id && plain(l.vendor.name) !== plain(vendor.name)) continue;
    const had = found.get(digits(l.phone));
    if (!had) found.set(digits(l.phone), { phone: l.phone, models: [l.model], question: l.question, region: l.region });
    else if (!had.models.includes(l.model)) had.models.push(l.model);
  }
  return [...found.values()].sort((a, b) => b.models.length - a.models.length);
}

export type PhoneCall = "agree" | "split" | "single";
export const PHONE_NOTE: Record<PhoneCall, string> = {
  agree: "서로 다른 AI가 같은 번호를 말했습니다.",
  split: "AI가 말한 번호가 여러 개입니다. 걸기 전에 확인하세요.",
  single: "AI 한 곳만 말한 번호입니다. 걸기 전에 확인하세요.",
};
export function judgePhones(phones: AiPhone[]): PhoneCall {
  if (phones[0].models.length >= 2) return "agree";
  return phones.length > 1 ? "split" : "single";
}

/** 업체별로 모은다. AI 여러 곳이 같은 번호를 말한 업체가 몇 곳인지 셀 때 쓴다. */
export function byVendor(lines: PhoneLine[]): { id: string; name: string; phones: AiPhone[] }[] {
  const seen = new Map<string, { id: string; name: string }>();
  for (const l of lines) if (!seen.has(plain(l.vendor.name))) seen.set(plain(l.vendor.name), l.vendor);
  return [...seen.values()].map((v) => ({ ...v, phones: phonesOf(lines, v) }));
}

export interface Place { name: string; phone: string; address: string; url: string }
export const samePlace = (place: string, vendor: string) => {
  const a = plain(place), b = plain(vendor);
  return a.length > 1 && b.length > 1 && (a.includes(b) || b.includes(a));
};
