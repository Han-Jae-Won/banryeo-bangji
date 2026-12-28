import type { Mark } from "./letter.ts";
import type { Rule } from "./rules.ts";

/** 빨간펜이 짚은 말 하나와, 그 말에 맞춰 업체에 물어볼 한 문장 */
export interface Ask { words: string; note: string; ask: string }

/** 짚은 말마다 물어볼 문장을 고른다. 공식 기준이 있는 말은 그 기준에 맞춘 문장을 쓴다. 총액은 조정 문자가 이미 다룬다. */
export function asksFor(text: string, marks: Mark[], rules: Rule[]): Ask[] {
  const left = [...rules];
  const asks = marks.flatMap((m) => {
    if (m.kind === "total" || !m.ask) return [];
    const i = left.findIndex((r) => { const at = text.indexOf(r.words); return at < m.end && at + r.words.length > m.start; });
    const [rule] = i < 0 ? [] : left.splice(i, 1);
    return [{ at: m.start, words: text.slice(m.start, m.end), note: m.note, ask: rule ? rule.ask : m.ask }];
  });
  return [...asks, ...left.map((r) => ({ at: text.indexOf(r.words), words: r.words, note: r.title, ask: r.ask }))]
    .sort((a, b) => a.at - b.at).map(({ words, note, ask }) => ({ words, note, ask }));
}
