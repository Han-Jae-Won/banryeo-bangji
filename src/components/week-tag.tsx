import { SOURCE, weekLabel } from "@/lib/labels";

/** 자료마다 제목이나 그래프 바로 옆에 붙이는 측정 주와 출처 */
export function WeekTag({ week, className = "mt-2" }: { week: string; className?: string }) {
  return <p className={`${className} text-sm font-bold leading-5`}><span className="inline-block border border-ink bg-white px-1.5 py-0.5">{weekLabel(week)}</span> <span className="ml-0.5 inline-block">{SOURCE}</span></p>;
}
