"use client";

import { useEffect, useState } from "react";

interface InstallPrompt extends Event { prompt(): Promise<unknown> }

/** 설치할 수 있는 브라우저에서만 보인다. 설치하면 문자 앱의 공유 목록에 반려방지가 생긴다. */
export function InstallShare() {
  const [ask, setAsk] = useState<InstallPrompt | null>(null);
  useEffect(() => {
    navigator.serviceWorker?.register("/sw.js").catch(() => {});
    const ready = (e: Event) => { e.preventDefault(); setAsk(e as InstallPrompt); };
    const done = () => setAsk(null);
    window.addEventListener("beforeinstallprompt", ready);
    window.addEventListener("appinstalled", done);
    return () => { window.removeEventListener("beforeinstallprompt", ready); window.removeEventListener("appinstalled", done); };
  }, []);
  if (!ask) return null;
  return (
    <button type="button" onClick={() => { void ask.prompt(); setAsk(null); }} className="mt-2 flex min-h-12 w-full items-center justify-between gap-2 rounded-lg bg-wash px-3 text-left text-sm leading-5 hover:bg-desk">
      <span>복사하지 않고 문자 앱에서 바로 보내기<span className="block text-sub">설치하면 휴대폰의 공유 목록에 반려방지가 생깁니다</span></span>
      <span className="shrink-0 font-bold text-pass">설치</span>
    </button>
  );
}
