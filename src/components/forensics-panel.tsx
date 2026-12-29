"use client";

import { KINDS, LEVEL_LABEL } from "@/lib/forensics/rules";
import type { Finding, FindingLevel } from "@/lib/forensics/types";
import { surfaceLabel } from "@/lib/labels";
import { genrankAsked } from "@/lib/links";
import { GenrankLink } from "./genrank-link";
import { useCopy } from "./use-copy";

const TONE: Record<FindingLevel, string> = { warn: "text-seal", check: "text-fix", review: "text-pass" };

/** 견적 포렌식 결과: 문자에서 찾은 말과, 적혀 있지 않은 조건. 고른 것만 업체에 보낼 문자에 들어간다. */
export function ForensicsPanel({ findings, read, left, toggle, message, copyLabel }: {
  findings: Finding[];
  /** 문자를 읽었는지. 금액만 적었으면 빠졌다고 말할 수 없다. */
  read: boolean;
  left: string[]; toggle: (id: string) => void; message: string; copyLabel: string;
}) {
  const { notice, copy } = useCopy();
  const found = findings.filter((f) => f.words), missing = findings.filter((f) => !f.words);
  return (
    <section aria-labelledby="forensics" className="mt-6 border-t-2 border-ink pt-3">
      <h3 id="forensics" className="font-serif text-xl font-extrabold">2. 견적 포렌식</h3>
      <p className="mt-1 leading-6">{findings.length === 0
        ? "확인이 필요한 말이나 빠진 조건을 찾지 못했습니다."
        : read
          ? <>문자에 적힌 말 <strong>{found.length}개</strong>와 적혀 있지 않은 조건 <strong>{missing.length}개</strong>를 찾았습니다. 묻지 않을 것은 체크를 푸세요.</>
          : "금액만 적으셔서 이 견적에서 확인할 조건을 모두 적었습니다. 견적 문자를 붙여 넣으면 적힌 것과 빠진 것을 가려 드립니다."}</p>
      <ul className="mt-1">{found.map((f) => <Row key={f.id} f={f} on={!left.includes(f.id)} toggle={toggle} />)}</ul>
      {missing.length > 0 && <>
        {read && <h4 className="mt-4 font-bold">문자에 적혀 있지 않은 조건</h4>}
        <ul>{missing.map((f) => <Row key={f.id} f={f} on={!left.includes(f.id)} toggle={toggle} />)}</ul>
      </>}
      {findings.length > 0 && <p className="mt-2 text-sm leading-6 text-sub">잘못된 견적이라는 뜻이 아니라 계약 전에 확인할 것입니다. 정해 둔 규칙으로 찾으므로 놓친 말이 있을 수 있고, 법률 상담이 아닙니다.</p>}
      <h4 className="mt-4 font-bold">업체에 보낼 문자</h4>
      <p className="mt-1 rounded-lg bg-wash px-3 py-2.5 leading-7">{message}</p>
      <button type="button" onClick={() => copy(message, "업체에 보낼 문자를 복사했습니다.")} className="mt-2 min-h-13 w-full rounded-lg bg-ink px-3 text-lg font-bold text-white hover:bg-[#333d4b]">{copyLabel}</button>
      <a href={`sms:?&body=${encodeURIComponent(message)}`} className="mt-2 flex min-h-12 items-center justify-center rounded-lg border-2 border-ink px-2 font-bold hover:bg-wash sm:hidden">문자 앱에서 열기</a>
      <p role="status" className={notice ? "mt-2 rounded-lg bg-wash px-3 py-2 text-center font-semibold" : "sr-only"}>{notice}</p>
    </section>
  );
}

function Row({ f, on, toggle }: { f: Finding; on: boolean; toggle: (id: string) => void }) {
  const { backing: b, rule } = f;
  return (
    <li className="border-b border-line py-2.5">
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" checked={on} onChange={() => toggle(f.id)} className="mt-0.5 size-6 shrink-0 accent-seal" />
        <span className="min-w-0 flex-1 leading-6">
          <span className="flex items-baseline justify-between gap-2"><strong>{f.label}</strong><span className={`shrink-0 text-sm font-bold ${TONE[f.level]}`}>{LEVEL_LABEL[f.level]}</span></span>
          {f.words && <span className="block text-sm text-sub">{KINDS[f.kind].label}, 문자에 적힌 말: <span className="pen-line text-ink">{f.words}</span></span>}
          <span className={`block ${f.words ? "mt-2" : "mt-0.5"}`}>{f.why}</span>
        </span>
      </label>
      {(rule || b) && <div className="pl-9 leading-6">
        {rule && <p className="mt-1.5"><strong>{rule.title}.</strong> {rule.text}</p>}
        {rule && <a href={rule.url} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center text-sm font-semibold text-pass underline decoration-pass/40 underline-offset-4 hover:decoration-pass">{rule.source}<span aria-hidden>&nbsp;↗</span><span className="sr-only"> (새 창)</span></a>}
        {b && b.said.length > 0 && <p className="text-sm text-sub">AI가 이 견적의 값을 적은 문장 {b.total}개 중 {b.said.length}개에도 ‘{b.label}’ 이야기가 있습니다. <GenrankLink href={genrankAsked(b.said[0].question)}>{surfaceLabel({ id: b.said[0].model, name: b.said[0].model })} 답변의 GenRank 원문</GenrankLink></p>}
      </div>}
    </li>
  );
}
