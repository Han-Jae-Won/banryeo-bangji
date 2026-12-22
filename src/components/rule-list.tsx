import type { Rule } from "@/lib/quotes/rules";

/** 문자에 적힌 말 옆에 부장님이 꺼내 놓은 공식 기준 */
export function RuleList({ rules }: { rules: Rule[] }) {
  if (rules.length === 0) return null;
  return (
    <section aria-labelledby="rules" className="mt-5 border-t-2 border-ink pt-3">
      <h2 id="rules" className="font-serif text-xl font-extrabold">부장님이 꺼낸 규정 {rules.length}개</h2>
      <ul>{rules.map((r) => (
        <li key={r.id} className="border-b border-line py-3 last:border-b-0">
          <p className="text-sm leading-6 text-sub">문자에 적힌 말: <span className="pen-line text-ink">{r.words}</span></p>
          <p className="mt-1 font-bold leading-6">{r.title}</p>
          <p className="mt-0.5 leading-6">{r.text}</p>
          <a href={r.url} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center text-sm font-semibold text-pass underline decoration-pass/40 underline-offset-4 hover:decoration-pass">{r.source}<span aria-hidden>&nbsp;↗</span><span className="sr-only"> (새 창)</span></a>
        </li>
      ))}</ul>
      <p className="text-sm leading-6 text-sub">업체에 보낼 문자에도 이 내용을 묻는 말이 들어갑니다. 표준약관은 권장 기준이라 계약서가 다르면 달라질 수 있고, 법률 상담이 아닙니다.</p>
    </section>
  );
}
