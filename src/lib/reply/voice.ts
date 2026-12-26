/** 고를 수 있는 한국어 음성. 이름에 자연스러운 음성 표시가 있는 것부터 놓는다. */
export function koreanVoices<T extends { lang: string; name: string }>(voices: T[]): T[] {
  const score = (v: T) => (/natural|neural|enhanced|premium|고급|프리미엄/i.test(v.name) ? 2 : /google|siri/i.test(v.name) ? 1 : 0);
  return voices.filter((v) => /^ko\b/i.test(v.lang.replace("_", "-"))).sort((a, b) => score(b) - score(a));
}

/** 긴 글은 중간에 끊기는 브라우저가 있어 문장마다 나눠 읽는다. */
export const sentences = (text: string) => text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);

/** 소리 내어 읽는 데 걸리는 시간. 1초에 여섯 글자로 어림잡는다. */
export const readSeconds = (text: string) => Math.round(text.replace(/\s/g, "").length / 6);
export const LONG_SECONDS = 25;
