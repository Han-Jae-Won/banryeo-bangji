import type { Board } from "@/lib/board";
import { SOURCE, surfaceLabel, weekLabel } from "@/lib/labels";
import { genrankAsked, genrankCategory } from "@/lib/links";
import { itemOf } from "@/lib/quotes/items";
import { KCA } from "@/lib/quotes/rules";
import { CopyAsk } from "./copy-ask";
import { GenrankLink } from "./genrank-link";

const WHY: Record<string, string> = {
  deposit: "선금 30%를 부르는 문자가 와도, AI가 값을 말한 문장에는 견줄 기준이 없습니다.",
  receipt: "‘현금가’라고 적힌 문자를 회사 비용으로 올리면 증빙에서 막힙니다. 이사, 인테리어, 출장 뷔페, 세무, 노무는 의무 발행 업종입니다.",
  vat: "밝히지 않은 값은 48만 원으로 결재받고 52만 8,000원을 낼 수 있습니다.",
  extra: `소비자원이 받은 청소·하수도 피해구제 ${KCA.total} 중 ${KCA.extra}이 추가 비용 요구였습니다.`,
};

/** 한 번도 나오지 않은 말은 답변 한 건을 가리킬 수 없어, 그 말이 가장 필요한 업종의 GenRank 페이지를 붙인다. */
const NONE: Record<string, [category: string, label: string]> = { deposit: ["services-logistics-moving", "이사"], receipt: ["services-home-remodeling", "인테리어"] };

/** 이 서비스의 발견: 견적 문자에 흔한 말 네 가지를, AI가 말한 값과 공식 기준 양쪽에서 찾아 나란히 놓는다. */
export function TermFinding({ week, terms }: Pick<Board, "week" | "terms">) {
  const never = terms.filter((t) => t.said.length === 0).length;
  const total = terms[0].total;
  return (
    <section aria-labelledby="terms" className="scroll-mt-4 bg-paper px-4 pb-3 pt-4 sm:px-6">
      <h2 id="terms" className="font-serif text-xl font-extrabold leading-7">AI가 말한 값 {total}개, 결재에서 막히는 말은 몇 번 적혔을까?</h2>
      <p className="mt-2 leading-7">{never > 0
        ? <>네 가지 중 <strong className="text-seal">{never}가지는 한 번도 없었습니다.</strong> 그래서 값은 AI 답변과, 말은 약관과 법령과 견줍니다.</>
        : "값은 AI 답변과, 말은 약관과 법령과 견줍니다."}</p>
      <ul className="mt-2">{terms.map((t) => (
        <li key={t.id} className="border-t border-line py-2.5">
          <p className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 font-bold leading-6">{t.label}</span>
            <span className="shrink-0 text-sm tabular-nums text-sub">{total}개 중 <strong className="text-xl text-seal">{t.said.length}개</strong></span>
          </p>
          <p className="leading-6">{WHY[t.id]}</p>
          <CopyAsk text={t.rule.ask} />
          <p className="flex flex-wrap items-center gap-x-4 text-sm">
            <a href={t.rule.url} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center font-semibold text-pass underline decoration-pass/40 underline-offset-4 hover:decoration-pass">{t.rule.title}<span aria-hidden>&nbsp;↗</span><span className="sr-only"> ({t.rule.source}, 새 창)</span></a>
            {!t.said[0] && NONE[t.id] && <GenrankLink href={genrankCategory(NONE[t.id][0])}>세어 본 {NONE[t.id][1]} 질문의 GenRank 원문</GenrankLink>}
            {t.said[0] && <GenrankLink href={genrankAsked(t.said[0].question)}>{itemOf(t.said[0].item)?.label} {surfaceLabel({ id: t.said[0].model, name: t.said[0].model })} 답변의 GenRank 원문</GenrankLink>}
          </p>
        </li>
      ))}</ul>
      <p className="border-t border-line py-3 text-sm leading-6 text-sub">
        <strong className="text-ink">{weekLabel(week)} · {SOURCE}</strong><br />
        견적 12종의 값이 적힌 문장에서 반려방지가 셌습니다. 같은 답변의 다른 문장은 세지 않았습니다. 기준: {[...new Set(terms.map((t) => t.rule.source))].join(" / ")}
      </p>
    </section>
  );
}
