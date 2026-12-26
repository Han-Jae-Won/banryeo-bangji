import type { Evidence } from "@/lib/verdict/types";

/** 판정에 쓴 원자료를 그림으로 보여 준다. */
export function EvidenceView({ evidence: e }: { evidence: Evidence }) {
  if (e.kind === "ranks") {
    return (
      <ol className="mt-3 grid grid-cols-4 gap-px bg-line text-center">
        {e.ranks.map((r, i) => (
          <li key={e.weeks[i] ?? i} className="bg-wash py-2">
            <span className="block text-sm tabular-nums text-sub">{e.weeks[i]?.slice(5).replace("-", "/")}</span>
            <span className="font-bold tabular-nums">{r ? `${r}위` : "순위 밖"}</span>
          </li>
        ))}
      </ol>
    );
  }
  if (e.kind === "ais") {
    return (
      <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-3">
        {e.items.map((s) => (
          <li key={s.id} className={`flex items-center gap-2 text-sm ${s.on ? "font-semibold" : "text-sub"}`}>
            <span aria-hidden className={`size-3 shrink-0 rounded-full border-2 ${s.on ? "border-ink bg-ink" : "border-[#8b95a1]"}`} />
            {s.name}<span className="sr-only">{s.on ? "해당" : "해당 없음"}</span>
          </li>
        ))}
      </ul>
    );
  }
  if (e.kind === "sources") {
    return (
      <ul className="mt-3 grid gap-1.5 text-sm">
        {e.top.map((s) => (
          <li key={s.domain} className="grid grid-cols-[minmax(0,9rem)_1fr_2.5rem] items-center gap-2">
            <span className="truncate">{s.domain}</span>
            <span aria-hidden className="h-2.5 bg-wash"><span className="block h-full bg-ink" style={{ width: `${s.share * 100}%` }} /></span>
            <span className="text-right tabular-nums">{Math.round(s.share * 100)}%</span>
          </li>
        ))}
        {e.rest > 0 && <li className="text-sub">그 밖에 {e.rest}곳</li>}
      </ul>
    );
  }
  if (e.kind === "repeat") {
    return <span aria-hidden className="mt-3 block h-2.5 bg-wash"><span className="block h-full bg-ink" style={{ width: `${(e.said / e.asked) * 100}%` }} /></span>;
  }
  return null;
}
