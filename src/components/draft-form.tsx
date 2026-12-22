"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { Catalog } from "@/lib/genrank/types";
import { resultPath } from "@/lib/labels";
import { genrankCategory, genrankRegion } from "@/lib/links";
import { GenrankLink } from "./genrank-link";

interface Options {
  national: { id: string; name: string; rank: number | null }[];
  regional: { id: string; name: string; aiCount: number }[];
}
type Loaded = { key: string; options: Options | null };

const TIMEOUT_MS = 15_000;

export function DraftForm({ catalog }: { catalog: Catalog }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [category, setCategory] = useState("");
  const [region, setRegion] = useState("");
  const [vendor, setVendor] = useState("");
  const [filter, setFilter] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  const regions = catalog.categories.find((c) => c.key === category)?.regions ?? [];
  const key = category && region ? `${category}|${region}|${attempt}` : "";
  const current = loaded?.key === key ? loaded : null;

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    const [c, r] = key.split("|");
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(TIMEOUT_MS)]);
    fetch(`/api/options?${new URLSearchParams({ category: c, region: r })}`, { signal })
      .then((res) => (res.ok ? (res.json() as Promise<Options>) : Promise.reject(new Error(String(res.status)))))
      .then((options) => setLoaded({ key, options }))
      .catch(() => { if (!controller.signal.aborted) setLoaded({ key, options: null }); });
    return () => controller.abort();
  }, [key]);

  function pickCategory(next: string) {
    setCategory(next);
    setVendor("");
    setFilter("");
    const has = catalog.categories.find((c) => c.key === next)?.regions.includes(region);
    if (!has) setRegion("");
  }

  const match = (name: string) => name.replace(/\s/g, "").toLowerCase().includes(filter.replace(/\s/g, "").toLowerCase());
  const national = current?.options?.national.filter((v) => match(v.name)) ?? [];
  const regional = current?.options?.regional.filter((v) => match(v.name)) ?? [];

  return (
    <form
      className="border-2 border-ink bg-paper"
      onSubmit={(e) => {
        e.preventDefault();
        if (vendor) startTransition(() => router.push(resultPath({ category, region, vendor }, { play: true })));
      }}
    >
      <h2 className="border-b-2 border-ink px-5 py-4 text-center text-xl font-bold">우리 회사 업체로 기안 올리기</h2>

      <Choices legend="어떤 업체가 필요하세요?" name="category" value={category} onChange={pickCategory}
        items={catalog.categories.map((c) => ({ value: c.key, label: c.label }))} />

      {category && (
        <Choices legend="어느 지역인가요?" name="region" value={region}
          onChange={(r) => { setRegion(r); setVendor(""); setFilter(""); }}
          items={regions.map((r) => ({ value: r, label: catalog.regions[r] }))}
          note="이 업종의 지역 답변이 측정된 곳만 보입니다." />
      )}

      {key && (
        <fieldset className="border-b border-line px-5 py-5">
          <legend className="float-left mb-3 w-full font-bold">어느 업체로 올릴까요?</legend>
          <div className="clear-both" aria-live="polite">
            {!current && <VendorSkeleton />}
            {current && !current.options && (
              <div className="rounded-lg bg-wash p-4">
                <p>업체 목록을 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.</p>
                <button type="button" onClick={() => setAttempt((n) => n + 1)} className="mt-3 min-h-11 rounded-lg bg-ink px-4 font-semibold text-white">다시 불러오기</button>
              </div>
            )}
            {current?.options && (
              <>
                <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="업체 이름으로 찾기" placeholder="업체 이름으로 찾기"
                  className="min-h-12 w-full rounded-lg border border-[#8b95a1] px-3 text-base placeholder:text-sub" />
                <div className="mt-3 max-h-80 overflow-y-auto">
                  <VendorGroup title="전국 업체" items={national.map((v) => ({ id: v.id, name: v.name, note: v.rank ? `전국 ${v.rank}위` : "" }))} value={vendor} onChange={setVendor} />
                  <VendorGroup title={`${catalog.regions[region]} 업체`} items={regional.map((v) => ({ id: v.id, name: v.name, note: `AI ${v.aiCount}곳 언급` }))} value={vendor} onChange={setVendor} />
                  {national.length + regional.length === 0 && (
                    <div className="rounded-lg bg-wash p-4">
                      <p>‘{filter}’은(는) 이번 주 AI 답변에서 자주 언급된 업체에 없습니다. AI 답변으로는 선정 근거를 대기 어렵다는 뜻입니다.</p>
                      <button type="button" onClick={() => setFilter("")} className="mt-3 min-h-11 rounded-lg bg-ink px-4 font-semibold text-white">전체 업체 보기</button>
                    </div>
                  )}
                </div>
                <p className="mt-1 flex flex-wrap gap-x-5">
                  <GenrankLink href={genrankCategory(category)}>전국 순위</GenrankLink>
                  <GenrankLink href={genrankRegion(category, region)}>{catalog.regions[region]} 순위</GenrankLink>
                </p>
              </>
            )}
          </div>
        </fieldset>
      )}

      <div className="p-5">
        <button type="submit" disabled={!vendor || pending}
          className="min-h-14 w-full rounded-lg bg-ink text-lg font-bold text-white transition-colors hover:bg-[#333d4b] disabled:bg-[#d1d6db] disabled:text-sub">
          {pending ? "부장님께 가는 중" : "부장님께 올리기"}
        </button>
        {!vendor && <p className="mt-2 text-center text-sm text-sub">{!category ? "업종부터 골라 주세요." : !region ? "지역을 골라 주세요." : "업체를 고르면 올릴 수 있습니다."}</p>}
      </div>
    </form>
  );
}

function Choices({ legend, name, items, value, onChange, note }: {
  legend: string; name: string; items: { value: string; label: string }[]; value: string; onChange: (v: string) => void; note?: string;
}) {
  return (
    <fieldset className="border-b border-line px-5 py-5">
      <legend className="float-left mb-3 w-full font-bold">{legend}</legend>
      <div className="clear-both flex flex-wrap gap-2">
        {items.map((i) => (
          <label key={i.value} className="relative flex min-h-11 cursor-pointer items-center rounded-lg bg-wash px-3.5 font-medium hover:bg-desk has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-pass">
            <input type="radio" name={name} value={i.value} checked={value === i.value} onChange={() => onChange(i.value)} className="absolute inset-0 cursor-pointer opacity-0" />
            {i.label}
          </label>
        ))}
      </div>
      {note && <p className="mt-3 text-sm text-sub">{note}</p>}
    </fieldset>
  );
}

function VendorGroup({ title, items, value, onChange }: {
  title: string; items: { id: string; name: string; note: string }[]; value: string; onChange: (v: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <div role="group" aria-label={title} className="mb-3">
      <p className="py-2 text-sm font-semibold text-sub">{title}</p>
      {items.map((v) => (
        <label key={v.id} className="relative flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 hover:bg-wash has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 has-focus-visible:outline-pass">
          <input type="radio" name="vendor" value={v.id} checked={value === v.id} onChange={() => onChange(v.id)} className="absolute inset-0 cursor-pointer opacity-0" />
          <span className="font-medium">{v.name}</span>
          <span className="shrink-0 text-sm tabular-nums opacity-80">{v.note}</span>
        </label>
      ))}
    </div>
  );
}

function VendorSkeleton() {
  return (
    <div>
      <p className="mb-3 text-sub">이번 주 AI 답변에서 업체를 찾는 중입니다.</p>
      {[0, 1, 2, 3].map((i) => <div key={i} className="mb-2 h-11 animate-pulse rounded-lg bg-wash" />)}
    </div>
  );
}
