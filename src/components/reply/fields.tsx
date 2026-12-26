"use client";

import { useId, type ReactNode } from "react";
import { insertFrame } from "@/lib/reply/sheet";
import { findVague } from "@/lib/reply/vague";

const BOX = "w-full rounded-lg border border-[#8b95a1] bg-paper px-3 text-base placeholder:text-sub";

/** 단계마다 같은 자리에 오는 제목. 단계를 옮기면 초점이 여기로 온다. */
export function StepTitle({ note, children }: { note: string; children: ReactNode }) {
  return <><p className="text-sm font-semibold text-sub">{note}</p><h1 tabIndex={-1} className="mt-1 font-serif text-[1.75rem] font-extrabold leading-tight outline-none sm:text-4xl">{children}</h1></>;
}

/** 답을 쓰는 칸. 여러 줄이나 한 줄로 쓰고, 분명하지 않은 말을 바로 아래에서 짚는다. */
export function AnswerField({ label, value, onChange, frame, hint, lines = 1 }: {
  label: string; value: string; onChange: (v: string) => void; frame?: string; hint?: string; lines?: number;
}) {
  const id = useId();
  return (
    <div className="mt-5">
      <label htmlFor={id} className="block font-bold leading-7">{label}</label>
      {frame && (
        <button type="button" onClick={() => onChange(insertFrame(value, frame))} className="mt-2 block min-h-11 w-full rounded-lg bg-wash px-3 py-2.5 text-left leading-6 hover:bg-desk">
          <span className="block text-sm font-bold text-pass">이 문장 틀 넣고 고쳐 쓰기</span>{frame}
        </button>
      )}
      {lines > 1
        ? <textarea id={id} rows={lines} value={value} onChange={(e) => onChange(e.target.value)} placeholder={hint} className={`${BOX} mt-2 block py-3 leading-7`} />
        : <input id={id} type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={hint} autoComplete="off" className={`${BOX} mt-2 block min-h-12`} />}
      <VagueNotes text={value} />
    </div>
  );
}

/** 쓴 답 위에 분명하지 않은 말을 물결 밑줄로 긋고, 무엇으로 고칠지 적는다. */
function VagueNotes({ text }: { text: string }) {
  const found = findVague(text);
  if (found.length === 0) return null;
  const tips = [...new Set(found.map((v) => v.advice))];
  return (
    <div className="mt-2 rounded-lg bg-wash px-3 py-3">
      <p className="text-sm font-bold text-seal">부장님이 되물을 만한 말 {found.length}곳</p>
      <p className="mt-1 whitespace-pre-wrap leading-8">
        {found.map((v, i) => <span key={v.start}>{text.slice(i ? found[i - 1].end : 0, v.start)}<mark className="pen-line bg-transparent font-bold text-ink">{v.text}</mark></span>)}
        {text.slice(found.at(-1)!.end)}
      </p>
      <ul className="mt-2 grid gap-1 text-sm leading-6">
        {tips.map((tip) => <li key={tip}><strong>{[...new Set(found.filter((v) => v.advice === tip).map((v) => `‘${v.text}’`))].join(", ")}</strong> {tip}</li>)}
      </ul>
    </div>
  );
}

export function KeyHint() {
  return <p className="mt-3 text-sm text-sub pointer-coarse:hidden"><kbd className="font-sans font-bold text-ink">Ctrl+Enter</kbd>(맥은 <kbd className="font-sans font-bold text-ink">⌘+Enter</kbd>)를 누르면 다음으로 넘어갑니다. 줄바꿈은 Enter입니다.</p>;
}
