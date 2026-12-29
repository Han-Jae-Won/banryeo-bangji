import type { Mark } from "../quotes/letter.ts";
import type { PriceVerdict, Quote } from "../quotes/quotes.ts";
import { won } from "../quotes/quotes.ts";
import type { Rule } from "../quotes/rules.ts";
import { conditionsOf, KINDS, OVERLAPS, PHRASES, type Condition } from "./rules.ts";
import type { Backing, Finding } from "./types.ts";

/** 값이 적힌 문장을 한 번씩만 남긴다. 한 문장에 값이 둘이어도 조건은 한 번 센다. */
export function sentencesOf(quotes: Quote[]): Quote[] {
  const seen = new Set<string>();
  return quotes.filter((q) => { const id = [q.question, q.model, q.text].join("|"); return !seen.has(id) && !!seen.add(id); });
}
export function backingOf(c: Condition, quotes: Quote[]): Backing {
  const all = sentencesOf(quotes);
  return { label: c.label, total: all.length, said: all.filter((q) => c.found.test(q.text)) };
}

/** 금액이 붙은 비용 이름만 본다. "인건비 포함"처럼 금액이 없으면 겹친 것이 아니다. */
function priced(text: string, name: string) {
  return [...text.matchAll(new RegExp(`${name}[^\\n\\d.,]{0,8}\\d[\\d,]*(?:\\.\\d+)?\\s?(?:억|천만|백만|만|천)?\\s?원?`, "g"))]
    .map((m) => ({ name, start: m.index, end: m.index + m[0].trimEnd().length }));
}
function overlaps(text: string): Finding[] {
  return OVERLAPS.flatMap(({ label, names }) => {
    const hits = names.flatMap((n) => priced(text, n)).sort((a, b) => a.start - b.start || b.end - a.end).filter((h, i, all) => i === 0 || h.start >= all[i - 1].end);
    if (hits.length < 2) return [];
    const [a, b] = hits;
    const words = a.name === b.name ? a.name : `${a.name}, ${b.name}`;
    return [{
      id: `duplicate-${label}`, kind: "duplicate" as const, level: KINDS.duplicate.level, label: `${words} 겹침 가능성`, words: text.slice(a.start, a.end) + " / " + text.slice(b.start, b.end), at: [a.start, b.end] as [number, number],
      why: "같은 일의 비용이 두 줄로 나뉜 것일 수 있습니다. 서로 다른 일이면 문제가 없습니다.",
      ask: a.name === b.name ? `‘${a.name}’ 비용이 두 번 적혀 있는데 각각 무엇의 비용인지 알려 주세요.` : `‘${a.name}’, ‘${b.name}’ 비용이 각각 어떤 일의 비용인지, 겹치는 부분은 없는지 알려 주세요.`,
    }];
  });
}

/**
 * 견적 포렌식. 빨간펜이 짚은 말, 겹친 비용, 적혀 있지 않은 조건을 한 목록으로 만든다.
 * 규칙만 쓰고 브라우저 안에서 돈다. 받은 문자는 어디로도 보내지 않는다.
 */
export function analyze({ text, item, marks, rules, quotes }: { text: string; item: string; marks: Mark[]; rules: Rule[]; quotes: Quote[] }): Finding[] {
  const left = [...rules];
  const conditions = conditionsOf(item);
  const phrases = marks.flatMap((m, i): Finding[] => {
    if (m.kind === "total" || !m.ask) return [];
    const words = text.slice(m.start, m.end);
    const p = m.kind === "extra"
      ? { kind: "hidden" as const, label: "보통보다 높은 추가금", why: "AI 답변에 나온 추가금보다 높습니다." }
      : PHRASES.find((x) => x.match.test(words))!;
    const r = left.findIndex((x) => { const at = text.indexOf(x.words); return at < m.end && at + x.words.length > m.start; });
    const [rule] = r < 0 ? [] : left.splice(r, 1);
    const same = conditions.find((c) => c.found.test(words));
    return [{ id: `mark-${i}`, kind: p.kind, level: KINDS[p.kind].level, label: p.label, words, at: [m.start, m.end], why: p.why, ask: rule ? rule.ask : m.ask, rule, ...(same && { backing: backingOf(same, quotes) }) }];
  });
  // 빨간펜은 여덟 곳까지만 적는다. 거기서 빠졌어도 공식 기준이 있는 말은 남긴다.
  const ruled = left.map((r): Finding => {
    const p = PHRASES.find((x) => x.match.test(r.words))!;
    const at = text.indexOf(r.words);
    return { id: `rule-${r.id}`, kind: p.kind, level: KINDS[p.kind].level, label: p.label, words: r.words, at: [at, at + r.words.length], why: p.why, ask: r.ask, rule: r };
  });
  const missing = conditions.filter((c) => !c.found.test(text)).map((c): Finding => ({
    id: `missing-${c.id}`, kind: c.kind, level: "check", label: c.label, words: null, at: null, why: c.why,
    ask: `‘${c.label}’ 조건을 적어 주세요.`, backing: backingOf(c, quotes),
  })).sort((a, b) => b.backing!.said.length - a.backing!.said.length);
  return [...[...phrases, ...ruled].sort((a, b) => a.at![0] - b.at![0]), ...overlaps(text), ...missing];
}

/** 업체 문자에 넣을 부탁. 적혀 있지 않은 조건은 한 문장으로 묶어 문자가 길어지지 않게 한다. */
export function requestsOf(findings: Finding[], read = true): string[] {
  const missing = findings.filter((f) => !f.words).map((f) => f.label);
  return [...findings.filter((f) => f.words).map((f) => f.ask), ...(missing.length ? [`${read ? "문자에 없는 " : ""}${missing.join(", ")}도 어떻게 되는지 적어 주세요.`] : [])];
}

export interface Opinion { state: "go" | "ask" | "stop"; title: string; text: string }

/** 가격 판정과 확인할 조건을 합친 마지막 의견. 견적이 잘못됐다고 단정하지 않는다. */
export function opinionOf(v: PriceVerdict, findings: Finding[], samples: number): Opinion {
  const names = [...new Set([...findings].sort((a, b) => Number(b.level === "warn") - Number(a.level === "warn")).map((f) => f.label))];
  const top = `${names.slice(0, 3).join(", ")}${names.length > 3 ? ` 등 ${names.length}가지` : ""}`;
  const thin = samples < THIN ? ` 견준 값이 ${samples}개뿐이라 가격 판정은 참고만 하세요.` : "";
  const price = v.call === "pricey" ? `가격이 AI 답변의 보통 범위보다 ${won(v.over)} 높습니다.` : v.call === "cheap" ? "가격이 AI 답변의 보통 범위보다 많이 낮아, 빠진 항목이 있는지 봐야 합니다." : "가격은 AI 답변의 보통 범위 안입니다.";
  if (!names.length) {
    return v.call === "approve"
      ? { state: "go", title: "결재를 올려도 됩니다", text: `${price}${thin} 문자에서 더 확인할 조건은 찾지 못했습니다. 계약서 내용은 따로 읽어 보세요.` }
      : { state: "stop", title: "조정하거나 이유를 받은 뒤 올리세요", text: `${price}${thin}` };
  }
  return v.call === "approve"
    ? { state: "ask", title: "조건을 확인한 뒤 계약하세요", text: `${price}${thin} 다만 확인할 조건이 남았습니다: ${top}. 업체의 답을 받은 뒤 결재를 올리는 편이 안전합니다.` }
    : { state: "stop", title: "아직 계약하지 마세요", text: `${price}${thin} 확인할 조건도 남았습니다: ${top}. 업체에 위의 문자를 보내 답을 받은 뒤 다시 판정하세요.` };
}
/** 이보다 적으면 계산은 하되 참고만 하라고 알린다. */
export const THIN = 10;
