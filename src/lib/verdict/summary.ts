import { genrankBrand, genrankCategory, genrankQuestion } from "../links.ts";
import type { Check, Stamp, Verdict } from "./types.ts";

/** 도장 아래에 적는 한 문장. 막힌 질문을 이름으로 짚는다. */
export function summary(v: Verdict): string {
  const names = (s: Stamp) => v.checks.filter((c) => c.stamp === s).map((c) => `‘${c.question}’`).join(", ");
  if (v.outcome === "approved") return "네 가지 질문에 모두 답할 근거가 있습니다.";
  const parts = [
    names("reject") && `${names("reject")}에서 막힙니다.`,
    names("fix") && `${names("fix")}에는 근거를 더 챙겨야 합니다.`,
    names("none") && `${names("none")}에는 확인할 자료가 없습니다.`,
  ];
  return parts.filter(Boolean).join(" ");
}

/** 질문마다 그 숫자가 나온 GenRank 페이지 */
export function sourceOf(c: Check, v: Verdict): { href: string; label: string } {
  const question = genrankQuestion(v.category.key, v.region.slug);
  const national = v.vendor.scope === "national";
  if (c.id === "region" || !national) return { href: question, label: `${v.region.label} 질문과 AI 답변 보기` };
  if (c.id === "sources") return { href: genrankBrand(v.vendor.slug, genrankCategory(v.category.key)), label: `${v.vendor.name} 인용 출처 보기` };
  return { href: genrankCategory(v.category.key), label: `${v.category.label} 전국 순위 보기` };
}
