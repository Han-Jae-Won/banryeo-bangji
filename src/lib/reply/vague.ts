/** 답에서 짚은 분명하지 않은 말 */
export interface Vague { start: number; end: number; text: string; advice: string }

const DATE = "날짜로 적어 주세요. 예: 12월 30일까지";
const ACTION = "누가 무엇을 할지 적어 주세요. 예: 제가 업체에 전화해 묻겠습니다";
const AMOUNT = "숫자로 적어 주세요. 예: 3곳, 12만 원";

/** 앞뒤에 다른 글자가 붙으면 다른 낱말이 되는 말은 홀로 쓰였을 때만 짚는다. "곧바로", "잘못" */
const alone = (words: string) => `(?<![가-힣])(?:${words})(?![가-힣])`;

const RULES: [RegExp, string][] = [
  [/○+[가-힣]*(?:\s○+[가-힣]*)*/g, "빈칸입니다. 내 업무에 맞게 채워 주세요"],
  [new RegExp(`조만간|빠른 시일(?: 내에?| 안에)?|추후에?|나중에|이른 시일(?: 내에?| 안에)?|시간 될 때|${alone("곧|차차|언젠가|향후")}`, "g"), DATE],
  [/(?:검토|고려|확인|논의|노력|조치|대응)(?:해 ?보겠습니다|할 예정입니다|하도록 하겠습니다)|노력하겠습니다|신경 ?쓰겠습니다|알아보겠습니다/g, ACTION],
  [new RegExp(`적절히|적당히|최대한|가급적|되도록|${alone("잘")}`, "g"), ACTION],
  [new RegExp(`어느 정도|${alone("많이|대략|여러 곳|몇 군데|몇 곳|충분히")}`, "g"), AMOUNT],
];

/** 시점이나 행동, 분량이 분명하지 않은 말을 앞에서부터 겹치지 않게 찾는다. */
export function findVague(text: string): Vague[] {
  const found = RULES.flatMap(([rule, advice]) =>
    [...text.matchAll(rule)].map((m) => ({ start: m.index, end: m.index + m[0].length, text: m[0], advice })));
  found.sort((a, b) => a.start - b.start || b.end - a.end);
  const out: Vague[] = [];
  for (const v of found) if (v.start >= (out.at(-1)?.end ?? 0)) out.push(v);
  return out;
}
