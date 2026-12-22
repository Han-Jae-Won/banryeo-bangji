import type { ReactNode } from "react";

/** 자료 바로 옆에 두는 원문 링크 */
export function GenrankLink({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" className={`inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-pass underline decoration-pass/40 underline-offset-4 hover:decoration-pass ${className}`}>
      {children}<span aria-hidden>↗</span><span className="sr-only">(GenRank.com, 새 창)</span>
    </a>
  );
}
