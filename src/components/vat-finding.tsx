import type { Board } from "@/lib/board";
import { SOURCE, surfaceLabel, weekLabel } from "@/lib/labels";
import { genrankAsked } from "@/lib/links";
import { itemOf } from "@/lib/quotes/items";
import { vatOf } from "@/lib/quotes/quotes";
import { GenrankLink } from "./genrank-link";

/** 한국소비자원 발표. 비율은 소비자24 글, 건수는 같은 발표를 옮긴 기사에서 확인했다 (2026-12-23). */
const KCA = {
  url: "https://www.consumer.go.kr/user/ftc/consumer/cnsmrBBS/740/selectInfoCDMGCSLCDetail.do?infoId=A1081386&cntntsId=00000347",
  share: "24.3%", total: "1,204건", extra: "292건", span: "2023년~2026년 1분기",
};

/** AI가 말한 값이 부가세를 밝혔는지 세고, 현장 추가 비용 피해 통계와 잇는다. */
export function VatFinding({ week, vat }: Pick<Board, "week" | "vat">) {
  const { total, said } = vat;
  const apart = said.filter((q) => vatOf(q.text) === "별도").length;
  return (
    <section aria-labelledby="vat" className="mt-7 scroll-mt-4 bg-paper px-4 pb-3 pt-4 sm:px-6">
      <h2 id="vat" className="font-serif text-xl font-extrabold leading-7">AI가 알려 준 값에 부가세는 들어 있을까?</h2>
      <p className="mt-3 flex items-end gap-3">
        <span className="shrink-0 whitespace-nowrap text-[4.25rem] font-extrabold leading-[0.85] tracking-tighter text-seal tabular-nums sm:text-8xl">{said.length}</span>
        <span className="pb-0.5 text-lg font-bold leading-6">개만 부가세를 밝혔습니다<span className="block font-medium text-sub">AI가 말한 값 {total}개 중</span></span>
      </p>
      <p className="mt-4 leading-7">
        {said.length > 0 && apart === said.length && <><strong>밝힌 {said.length}개는 모두 “별도”였습니다.</strong>{" "}</>}
        나머지 {total - said.length}개는 10%가 더 붙는지 알 수 없습니다. 48만 원으로 결재받고 52만 8,000원을 내게 되는 이유입니다.
      </p>
      <p className="mt-3 border-t border-line pt-3 leading-7">
        현장에서 값이 늘기도 합니다. 한국소비자원이 받은 청소·하수도 서비스 피해구제 {KCA.total} 가운데 <strong>{KCA.share}({KCA.extra})가 추가 비용 요구</strong>였습니다({KCA.span}). 그래서 위의 빨간펜은 “별도”와 “추가될 수 있어요”부터 짚습니다.
      </p>
      {said.length > 0 && (
        <details className="group mt-3 border-y border-line">
          <summary className="flex min-h-12 cursor-pointer items-center justify-between font-bold">부가세를 밝힌 문장 {said.length}개 읽기<span aria-hidden className="text-sub group-open:rotate-180">▾</span></summary>
          <ul>{said.map((q, i) => (
            <li key={i} className="border-t border-line py-2.5">
              <p className="text-sm font-bold">{surfaceLabel({ id: q.model, name: q.model })}, {itemOf(q.item)?.label}</p>
              <p className="mt-0.5 leading-6">{q.text}</p>
              <GenrankLink href={genrankAsked(q.question)}>답변 원문</GenrankLink>
            </li>
          ))}</ul>
        </details>
      )}
      <p className="py-3 text-sm leading-6 text-sub">
        <strong className="text-ink">{weekLabel(week)} · {SOURCE}</strong><br />
        견적 12종의 값이 적힌 문장마다 부가세 별도나 포함이 함께 적혔는지 반려방지가 셌습니다. 피해 통계: <a href={KCA.url} target="_blank" rel="noopener" className="font-semibold text-pass underline underline-offset-4">한국소비자원, 소비자24<span className="sr-only"> (새 창)</span></a>
      </p>
    </section>
  );
}
