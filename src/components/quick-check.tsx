"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { evidence, TONE } from "@/lib/evidence";
import type { Gap } from "@/lib/gaps";
import type { Catalog } from "@/lib/genrank/types";
import { noLast, readLast, saveLast, subscribeLast, type Choice } from "@/lib/last-choice";
import { questionPath, resultPath, shortRegion, vendorKey } from "@/lib/labels";

/** 총무 담당자가 첫 화면에서 바로 쓰는 점검. 지역과 업종만 고르면 그 자리에서 답이 나온다. */
export function QuickCheck({ catalog, gaps }: { catalog: Catalog; gaps: Gap[] }) {
  const last = useSyncExternalStore(subscribeLast, readLast, noLast);
  const [picked, setPicked] = useState<Choice | null>(null);
  const kept = last && catalog.categories.some((c) => c.key === last.category && c.regions.includes(last.region)) ? last : null;
  const { region, category } = picked ?? kept ?? { region: "busan", category: "services-professional-accounting" };
  function pick(next: Choice) { setPicked(next); saveLast(next); }
  const open = catalog.categories.filter((c) => c.regions.includes(region));
  const label = catalog.categories.find((c) => c.key === category)!.label;
  const place = shortRegion(catalog.regions[region]);
  const gap = gaps.find((g) => g.category === category)!;
  const cell = gap.regions.find((r) => r.region === region)!;

  function pickRegion(next: string) {
    const same = catalog.categories.find((c) => c.key === category)!.regions.includes(next);
    pick({ region: next, category: same ? category : catalog.categories.find((c) => c.regions.includes(next))!.key });
  }
  const select = "min-h-12 w-full appearance-none rounded-lg border-2 border-ink bg-paper bg-[right_0.75rem_center] bg-no-repeat pl-3 pr-8 text-lg font-bold bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2212%22%20height=%228%22%3E%3Cpath%20d=%22M1%201l5%205%205-5%22%20fill=%22none%22%20stroke=%22%23191f28%22%20stroke-width=%222%22/%3E%3C/svg%3E')]";

  return (
    <section aria-label="바로 점검하기">
      <div className="grid grid-cols-[1fr_1.35fr] gap-2">
        <select aria-label="지역" value={region} onChange={(e) => pickRegion(e.target.value)} className={select}>
          {Object.entries(catalog.regions).map(([slug, name]) => <option key={slug} value={slug}>{shortRegion(name)}</option>)}
        </select>
        <select aria-label="업종" value={category} onChange={(e) => pick({ region, category: e.target.value })} className={select}>
          {open.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
        </select>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2" aria-live="polite">
        <Answer aiCount={cell.aiCount} head="AI 전국 1위" name={gap.leader.name} note={`${place}에서 AI 6곳 중 ${cell.aiCount}곳`}
          href={resultPath({ category, region, vendor: vendorKey(gap.leader) }, { play: true })} />
        {cell.local && (
          <Answer aiCount={cell.local.aiCount} head={`${place}에서 가장 많이`} name={cell.local.name} note={`AI 6곳 중 ${cell.local.aiCount}곳`}
            href={resultPath({ category, region, vendor: vendorKey(cell.local) }, { play: true })} />
        )}
      </div>
      <Link href={questionPath(category, region)} className="mt-2 flex min-h-13 items-center justify-center rounded-lg bg-ink px-4 text-lg font-bold text-white hover:bg-[#333d4b]">
        {place} {label} 업체 모두 점검하기
      </Link>
    </section>
  );
}

function Answer({ aiCount, head, name, note, href }: { aiCount: number; head: string; name: string; note: string; href: string }) {
  return (
    <Link href={href} className="flex min-w-0 flex-col rounded-lg bg-paper px-3 py-2.5 hover:bg-wash">
      <span className="text-sm text-sub">{head}</span>
      <span className="truncate font-bold leading-6">{name}</span>
      <span className={`mt-1 font-serif text-lg font-extrabold leading-6 ${TONE[evidence(aiCount)]}`}>{evidence(aiCount)}</span>
      <span className="text-sm leading-5 text-sub">{note}</span>
    </Link>
  );
}
