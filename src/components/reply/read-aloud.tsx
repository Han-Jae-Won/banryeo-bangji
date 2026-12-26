"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { ReplySheet } from "@/lib/reply/sheet";
import { koreanVoices, LONG_SECONDS, readSeconds, sentences } from "@/lib/reply/voice";
import { QUESTIONS } from "@/lib/verdict/questions";

const NONE: SpeechSynthesisVoice[] = [];
let voices = NONE;
/** 음성 목록은 늦게 오는 브라우저가 많아, 바뀔 때마다 다시 읽는다. */
function subscribeVoices(onChange: () => void) {
  if (!("speechSynthesis" in window)) return () => {};
  const load = () => { voices = koreanVoices(speechSynthesis.getVoices()); onChange(); };
  load();
  speechSynthesis.addEventListener("voiceschanged", load);
  return () => speechSynthesis.removeEventListener("voiceschanged", load);
}

/** 네 답을 차례로 소리 내어 읽는다. 한 문장을 먼저 들어 보고 음성을 고를 수 있다. */
export function ReadAloud({ sheet }: { sheet: ReplySheet }) {
  const list = useSyncExternalStore(subscribeVoices, () => voices, () => NONE);
  const [picked, setPicked] = useState("");
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); }, []);

  const voice = list.find((v) => v.voiceURI === picked) ?? list[0];
  const parts = QUESTIONS.map((q) => ({ id: q.id as string, title: q.question, text: sheet.replies[q.id].answer.trim() })).filter((p) => p.text);

  function read(items: { id: string; texts: string[] }[]) {
    speechSynthesis.cancel();
    const queue = items.flatMap((p) => p.texts.map((text) => ({ id: p.id, text })));
    queue.forEach(({ id, text }, i) => {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = voice.lang;
      u.onstart = () => setNow(id);
      // 멈춤을 누르면 오류로 끝나므로, 마지막 문장이 끝날 때만 표시를 지운다.
      if (i === queue.length - 1) u.onend = () => setNow(null);
      u.onerror = (e) => { if (e.error !== "interrupted" && e.error !== "canceled") setNow(null); };
      speechSynthesis.speak(u);
    });
  }
  const stop = () => { speechSynthesis.cancel(); setNow(null); };

  return (
    <section className="mt-6">
      <h2 className="font-serif text-xl font-extrabold">소리 내어 읽기</h2>
      <p className="mt-1 leading-7 text-sub">귀로 들으면 어색한 문장과 긴 답이 드러납니다.</p>
      {parts.length === 0 ? <p className="mt-2 leading-7">답을 하나라도 쓰면 읽어 드립니다.</p> : (
        <>
          <ul className="mt-3 border-t border-line">
            {parts.map((p) => {
              const s = readSeconds(p.text);
              return (
                <li key={p.id} aria-current={now === p.id || undefined} className={`flex min-h-11 items-center justify-between gap-3 border-b border-line px-2 ${now === p.id ? "bg-ink text-white" : ""}`}>
                  <span>“{p.title}”</span>
                  <span className={`shrink-0 text-sm tabular-nums ${s > LONG_SECONDS ? "font-bold text-seal" : ""}`}>약 {Math.max(1, s)}초{s > LONG_SECONDS && ", 줄여 보세요"}</span>
                </li>
              );
            })}
          </ul>
          {!voice ? <p role="status" className="mt-3 leading-7">이 브라우저에는 한국어 음성이 없습니다. 휴대폰이나 다른 브라우저에서 열면 들을 수 있습니다.</p> : (
            <>
              {list.length > 1 && (
                <label className="mt-3 block text-sm font-semibold">음성
                  <select value={voice.voiceURI} onChange={(e) => { stop(); setPicked(e.target.value); }} className="mt-1 block min-h-12 w-full rounded-lg border border-[#8b95a1] bg-paper px-3 text-base font-normal">
                    {list.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}
                  </select>
                </label>
              )}
              {!voice.localService && <p className="mt-2 text-sm leading-6 text-sub">이 음성은 읽을 글을 브라우저 회사의 서버로 보내 소리로 바꿉니다.</p>}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => read([{ id: "sample", texts: ["부장님, 12월 30일까지 결정해 주시면 바로 계약하겠습니다."] }])} className="min-h-12 rounded-lg bg-wash px-2 font-bold hover:bg-desk">음성 먼저 들어 보기</button>
                <button type="button" onClick={() => (now ? stop() : read(parts.map((p) => ({ id: p.id, texts: [p.title, ...sentences(p.text)] }))))} className="min-h-12 rounded-lg bg-ink px-2 font-bold text-white hover:bg-[#333d4b]">{now ? "멈추기" : "내 답 차례로 읽기"}</button>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
