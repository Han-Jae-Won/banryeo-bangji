/**
 * 저장본의 주에 AI가 말한 값이 이번 주에도 남아 있는지 세어 src/data/kept.json에 적는다.
 * 배포 직후처럼 화면이 저장본의 주를 보여 줄 때 쓴다. 새 주의 자료가 오면 화면이 직접 다시 센다.
 *   node scripts/kept.ts           배포된 서비스의 /api/prices에서 받는다 (키가 필요 없다)
 *   node scripts/kept.ts ./폴더    업종 이름으로 저장해 둔 JSON을 읽는다
 */
import { readFileSync, writeFileSync } from "node:fs";
import { keptOf } from "../src/lib/kept.ts";
import type { Quote } from "../src/lib/quotes/quotes.ts";

const from = process.argv[2] ?? "https://banryeo-bangji.vercel.app";
const base = JSON.parse(readFileSync("src/data/answers.json", "utf8")) as { week: string; categories: Record<string, { quotes: Quote[] }> };
const now: Quote[] = [];
let week = "";
for (const key of Object.keys(base.categories)) {
  const leaf = key.split("-").slice(2).join("-");
  const got = (from.startsWith("http") ? await (await fetch(`${from}/api/prices?category=${leaf}`)).json() : JSON.parse(readFileSync(`${from}/${leaf}.json`, "utf8"))) as { week: string; quotes: Quote[] };
  if (!got.week || got.week === base.week || (week && got.week !== week)) throw new Error(`${leaf}: 새 측정 주의 값이 아닙니다.`);
  week = got.week;
  now.push(...got.quotes);
}
const kept = keptOf(Object.values(base.categories).flatMap((c) => c.quotes), now, base.week, week);
writeFileSync("src/data/kept.json", `${JSON.stringify(kept, null, 1)}\n`);
console.log(`${kept.from}의 값 ${kept.total}개 가운데 ${kept.to}에도 같은 값 ${kept.kept}개`);
