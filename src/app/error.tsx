"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="mx-auto max-w-xl border-2 border-ink bg-paper p-6">
      <h1 className="text-2xl font-bold">화면을 불러오지 못했습니다</h1>
      <p className="mt-3 leading-7 text-sub">잠시 뒤 다시 시도해 주세요. 고른 기안 내용은 주소에 남아 있습니다.</p>
      <button type="button" onClick={reset} className="mt-5 min-h-12 rounded-lg bg-ink px-5 font-bold text-white">다시 시도</button>
    </section>
  );
}
