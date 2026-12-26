"use client";

import { Notice, useCopy } from "@/components/use-copy";
import type { ReplySheet } from "@/lib/reply/sheet";
import { buildRuling, RULING_NOTE, rulingText } from "./ruling";

/** 시험 중: 네 가지 답을 판결문처럼 한 장으로 정리한다. */
export function RulingPage({ sheet }: { sheet: ReplySheet }) {
  const { notice, copy } = useCopy();
  const r = buildRuling(sheet);
  return (
    <details className="mt-4 bg-paper">
      <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-3 px-4 font-bold sm:px-6">
        판결문 한 장으로 정리해 보기<span className="shrink-0 rounded border border-fix px-1.5 text-sm font-semibold text-fix">시험 중</span>
      </summary>
      <article aria-label="판결문" className="border-t border-line px-4 py-6 sm:px-6">
        <h3 className="text-center font-serif text-3xl font-extrabold tracking-[0.4em] [text-indent:0.4em]">판결문</h3>
        <p className="mt-5 border-y border-ink py-3 leading-7"><strong className="mr-2">사건</strong>{r.name}</p>
        <h4 className="mt-6 text-center font-serif text-xl font-extrabold">청하는 주문</h4>
        <p className="mt-2 text-lg font-bold leading-8">{r.order}</p>
        <h4 className="mt-6 text-center font-serif text-xl font-extrabold">이유</h4>
        <ol className="mt-2 grid gap-4">
          {r.reasons.map((x, i) => (
            <li key={x.title}>
              <p className="font-bold leading-7">{i + 1}. {x.title}</p>
              <p className="whitespace-pre-wrap leading-7">{x.text}</p>
              {x.reply && <p className="mt-1 leading-7 text-sub">이어 “{x.reply.ask}”라고 묻는다면, {x.reply.text}</p>}
            </li>
          ))}
        </ol>
        <p className="mt-6 text-sm leading-6 text-sub">{RULING_NOTE}</p>
        <button type="button" onClick={() => copy(rulingText(r), "판결문을 복사했습니다.")} className="mt-4 min-h-12 w-full rounded-lg bg-wash font-bold hover:bg-desk">판결문 복사</button>
      </article>
      <Notice text={notice} />
    </details>
  );
}
