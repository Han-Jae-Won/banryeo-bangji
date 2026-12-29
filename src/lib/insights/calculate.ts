import { backingOf } from "../forensics/analyze.ts";
import { conditionsOf } from "../forensics/rules.ts";
import { ENOUGH, marketOf, mid, type Quote } from "../quotes/quotes.ts";
import type { Bin, MarketInsight, RegionPrice } from "./types.ts";

const middle = (list: number[]) => {
  const s = [...list].sort((a, b) => a - b), n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
};
const by = <T>(list: T[], key: (x: T) => string) => {
  const out = new Map<string, T[]>();
  for (const x of list) out.set(key(x), [...(out.get(key(x)) ?? []), x]);
  return out;
};

/** 값의 처음과 끝을 읽기 쉬운 폭으로 나눈다. 칸은 여섯 개를 넘지 않는다. */
export function binsOf(values: number[], most = 6): Bin[] {
  const min = Math.min(...values), max = Math.max(...values);
  const raw = (max - min) / most || max * 0.1;
  const unit = 10 ** Math.floor(Math.log10(raw));
  for (const step of [1, 2, 2.5, 5, 10, 20].map((n) => n * unit)) {
    const start = Math.floor(min / step) * step;
    const count = Math.floor((max - start) / step) + 1;
    if (step < raw || count > most) continue;
    return Array.from({ length: count }, (_, i) => {
      const low = start + i * step;
      return { low, high: low + step, count: values.filter((v) => v >= low && v < low + step).length };
    });
  }
  return [{ low: min, high: max * 1.01, count: values.length }];
}

/** 보통 범위 계산(marketOf)을 그대로 쓰고, 그 값이 얼마나 믿을 만한지를 더한다. quotes는 견적 한 종류의 값이다. */
export function insightOf(all: Quote[], item: string): MarketInsight | null {
  const m = marketOf(all, item, null);
  if (!m) return null;
  const quotes = m.quotes;
  const spreadRate = m.middle > 0 ? ((m.high - m.low) / m.middle) * 100 : 0;
  const regions = [...by(quotes.filter((q) => q.region), (q) => q.region!)].flatMap(([region, list]): RegionPrice[] => {
    if (list.length < ENOUGH) return [];
    const median = Number(middle(list.map(mid)).toPrecision(3));
    return [{ region, median, count: list.length, rate: m.middle > 0 ? ((median - m.middle) / m.middle) * 100 : 0 }];
  }).sort((a, b) => Math.abs(b.rate) - Math.abs(a.rate));
  const agreement = { compared: 0, agreed: 0 };
  for (const list of by(quotes, (q) => q.question).values()) {
    const said = [...by(list, (q) => q.model).values()].map((l) => middle(l.map(mid)));
    if (said.length < 2) continue;
    agreement.compared++;
    if (Math.max(...said) <= Math.min(...said) * 1.2) agreement.agreed++;
  }
  return {
    sampleCount: quotes.length, q25: m.low, median: m.middle, q75: m.high,
    spreadRate, spread: spreadRate < 20 ? "낮음" : spreadRate < 50 ? "보통" : "높음",
    bins: binsOf(quotes.map(mid)), regions, agreement,
    conditions: conditionsOf(item).map((c) => ({ id: c.id, ...backingOf(c, quotes) })).sort((a, b) => b.said.length - a.said.length),
  };
}
