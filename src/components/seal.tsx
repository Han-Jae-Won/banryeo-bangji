const LABEL = { approve: "승인", reject: "반려" } as const;

export function Stamp({ kind, className = "", animate = false }: { kind: keyof typeof LABEL; className?: string; animate?: boolean }) {
  return (
    <span className={`inline-flex size-24 items-center justify-center rounded-full border-[5px] text-3xl font-extrabold tracking-tight ${kind === "approve" ? "-rotate-6 border-pass text-pass" : "-rotate-12 border-seal text-seal"} ${animate ? "animate-stamp" : ""} ${className}`}>
      {LABEL[kind]}
    </span>
  );
}
