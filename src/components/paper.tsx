import type { ReactNode } from "react";

/** 결재판에 끼운 서류. 이 서비스에서 결재가 걸린 화면에만 쓴다. */
export function Folder({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative rounded-xl bg-folder px-2 pb-2 pt-7 sm:px-3 sm:pb-3 ${className}`}>
      <span aria-hidden className="absolute left-1/2 top-1.5 h-4 w-28 -translate-x-1/2 rounded-sm bg-linear-to-b from-[#f1f3f5] via-[#aab2bb] to-[#7d8691]" />
      <div className="relative bg-paper">{children}</div>
    </div>
  );
}

export function Paper({ children, className = "", ...rest }: { children: ReactNode; className?: string; id?: string; "aria-labelledby"?: string }) {
  return <section {...rest} className={`bg-paper ${className}`}>{children}</section>;
}

export function Loading({ text }: { text: string }) {
  return (
    <div className="mx-auto max-w-xl" role="status">
      <Folder>
        <div className="p-5"><p className="font-serif text-xl font-extrabold">{text}</p>
          <p className="mt-2 animate-late leading-6 text-sub">GenRank 응답이 늦어지고 있습니다. 8초 안에 오지 않으면 저장해 둔 자료로 보여 드립니다.</p>
          {[0, 1, 2].map((i) => <div key={i} className="mt-4 h-20 animate-pulse bg-wash" />)}</div>
      </Folder>
    </div>
  );
}
