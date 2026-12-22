const LABEL = { approve: "승인", reject: "반려", hold: "보류" } as const;

export function Stamp({ kind, className = "", animate = false }: { kind: keyof typeof LABEL; className?: string; animate?: boolean }) {
  return (
    <span className={`inline-flex size-24 items-center justify-center rounded-full border-[5px] seal-ink font-serif text-3xl font-extrabold border-seal text-seal ${kind === "approve" ? "-rotate-6" : "-rotate-12"} ${animate ? "animate-stamp" : ""} ${className}`}>
      {LABEL[kind]}
    </span>
  );
}
