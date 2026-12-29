"use client";

import { useState } from "react";
import { digits, judgePhones, PHONE_NOTE, type AiPhone, type Place } from "@/lib/phones";
import { failureOf, fetchJson, type LoadFailure } from "@/lib/fetch-json";
import { surfaceLabel } from "@/lib/labels";
import { genrankAsked } from "@/lib/links";
import { GenrankLink } from "./genrank-link";
import { StateNotice } from "./state-notice";

export interface PhoneVendor { id: string; name: string; phones: AiPhone[] }
type Found = { places: (Place & { same: boolean })[] } | LoadFailure | "loading" | null;

/** AI가 알려 준 번호. 지도 번호와의 대조는 누를 때만 하고 결과를 남기지 않는다. */
export function PhoneRow({ vendor: v, category, region, regionLabel, map }: { vendor: PhoneVendor; category: string; region: string; regionLabel: string; map: boolean }) {
  const [found, setFound] = useState<Found>(null);
  const call = judgePhones(v.phones);
  async function check() {
    setFound("loading");
    try {
      setFound(await fetchJson(`/api/phone?${new URLSearchParams({ c: category, r: region, v: v.id })}`));
    } catch (e) { setFound(failureOf(e)); }
  }
  return (
    <li className="border-b border-line px-4 py-3 last:border-b-0 sm:px-6">
      <p className="font-bold leading-6">{v.name}</p>
      <p className={`text-sm leading-6 ${call === "agree" ? "text-pass" : call === "split" ? "text-seal" : "text-sub"}`}>{PHONE_NOTE[call]}</p>
      <ul>{v.phones.map((p) => (
        <li key={digits(p.phone)} className="flex flex-wrap items-center gap-x-3">
          <a href={`tel:${digits(p.phone)}`} className="inline-flex min-h-11 items-center text-lg font-bold tabular-nums underline underline-offset-4">{p.phone}</a>
          <span className="text-sm text-sub">{p.models.map((m) => surfaceLabel({ id: m, name: m })).join(", ")}</span>
          <GenrankLink href={genrankAsked(p.question)} className="ml-auto">답변 원문</GenrankLink>
        </li>
      ))}</ul>
      {map && found === null && <button type="button" onClick={check} className="mt-1 min-h-11 w-full rounded-lg bg-wash font-semibold hover:bg-desk">카카오맵에 등록된 번호와 대조하기</button>}
      {!map && <a href={`https://map.kakao.com/?q=${encodeURIComponent(`${regionLabel} ${v.name}`)}`} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center text-sm font-semibold text-pass underline underline-offset-4">카카오맵에서 번호 직접 확인<span aria-hidden> ↗</span></a>}
      <div aria-live="polite">{found && <Result found={found} name={v.name} onRetry={check} />}</div>
    </li>
  );
}

function Result({ found, name, onRetry }: { found: NonNullable<Found>; name: string; onRetry: () => void }) {
  if (found === "loading") return <p className="py-2 text-sub">카카오맵에서 찾는 중입니다.</p>;
  if (typeof found === "string") return <StateNotice state={found} onRetry={onRetry} />;
  if (found.places.length === 0) return <p className="py-2 font-semibold leading-6 text-seal">카카오맵에서 이 지역의 ‘{name}’을(를) 찾지 못했습니다. 사업자등록증을 먼저 받아 보세요.</p>;
  const same = found.places.some((p) => p.same);
  return (
    <div className="mt-1 rounded-lg bg-wash px-3 py-2">
      <p className={`font-bold ${same ? "text-pass" : "text-seal"}`}>{same ? "AI가 말한 번호와 카카오맵 번호가 같습니다." : "카카오맵에 등록된 번호와 다릅니다."}</p>
      <ul>{found.places.map((p) => (
        <li key={p.url} className="py-1.5 text-sm leading-6">
          <a href={p.url} target="_blank" rel="noopener" className="font-semibold underline underline-offset-4">{p.name}</a> <span className="tabular-nums">{p.phone || "등록된 번호 없음"}</span><br /><span className="text-sub">{p.address}</span>
        </li>
      ))}</ul>
      <p className="text-sm text-sub">장소 검색: 카카오맵 오픈 API</p>
    </div>
  );
}
