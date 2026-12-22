import Link from "next/link";
import { brandPath, resultPath, vendorKey } from "@/lib/labels";
import type { LocalVendor } from "@/lib/local";

export function LocalList({ items, category, region, asked, tone }: {
  items: LocalVendor[]; category: string; region: string; asked: number; tone: "pass" | "fix" | "seal";
}) {
  const color = { pass: "bg-pass", fix: "bg-fix", seal: "bg-seal" }[tone];
  return (
    <ul>
      {items.map((v) => (
        <li key={v.id} className="border-b border-line last:border-b-0">
          <Link href={resultPath({ category, region, vendor: vendorKey(v) }, { play: true })} className="block px-4 py-3 hover:bg-wash sm:px-6">
            <span className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 font-bold leading-6">{v.name}{v.rank && <span className="ml-2 text-sm font-medium text-sub">전국 {v.rank}위</span>}</span>
              <span className="shrink-0 text-sm tabular-nums text-sub">{asked}번 중 <strong className="text-base text-ink">{v.said}번</strong></span>
            </span>
            <span aria-label={`AI 6곳 중 ${v.aiCount}곳이 언급`} role="img" className="mt-2 grid grid-cols-6 gap-1">
              {Array.from({ length: 6 }, (_, i) => <span key={i} className={`h-2 ${i < v.aiCount ? color : "bg-wash"}`} />)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function BrandChips({ items }: { items: { id: string; slug: string | null; name: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((v) => <li key={v.id}><Link href={brandPath(v)} className="inline-flex min-h-11 items-center rounded-lg bg-paper px-3 font-semibold hover:bg-wash">{v.name}</Link></li>)}
    </ul>
  );
}
