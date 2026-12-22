import { mid, won, type Market } from "@/lib/quotes/quotes";

/** AI가 말한 값 하나하나를 눈금으로 찍은 자. 색칠한 칸이 가운데 절반이고, 빨간 표시가 받은 견적이다. */
export function PriceRuler({ market: m, unit, per }: { market: Market; unit: number; per: string }) {
  const mids = m.quotes.map(mid);
  const min = Math.min(unit, ...mids), max = Math.max(unit, ...mids);
  const pad = (max - min || max) * 0.06;
  const at = (n: number) => ((n - min + pad) / (max - min + pad * 2)) * 100;
  const mine = at(unit);
  const pin = mine < 22 ? "left-0" : mine > 78 ? "right-0" : "left-1/2 -translate-x-1/2";
  return (
    <figure className="mt-3" aria-label={`받은 견적은 ${per} ${won(unit)}, AI가 말한 보통 범위는 ${won(m.low)}에서 ${won(m.high)}`}>
      <div className="relative h-7" aria-hidden>
        <div className="absolute bottom-0" style={{ left: `${mine}%` }}>
          <span className={`absolute bottom-1.5 whitespace-nowrap text-sm font-bold text-seal ${pin}`}>{per} {won(unit)}</span>
        </div>
      </div>
      <div className="relative h-12 border-2 border-ink bg-wash" aria-hidden>
        <div className="absolute inset-y-0 bg-[#c5d7f5]" style={{ left: `${at(m.low)}%`, width: `${Math.max(at(m.high) - at(m.low), 1)}%` }} />
        {mids.map((n, i) => <span key={i} className="absolute top-0 h-5 w-0.5 -translate-x-1/2 bg-ink/55" style={{ left: `${at(n)}%` }} />)}
        <span className="absolute -inset-y-1.5 w-1.5 -translate-x-1/2 rounded-full bg-seal transition-[left] duration-300" style={{ left: `${mine}%` }} />
      </div>
      <figcaption className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-sm leading-6">
        <span><span aria-hidden className="mr-1.5 inline-block size-3 bg-[#c5d7f5] align-[-1px] outline outline-ink/30" />보통 {per} <strong>{won(m.low)}~{won(m.high)}</strong></span>
        <span className="text-sub">눈금 하나가 AI가 말한 값 하나</span>
      </figcaption>
    </figure>
  );
}
