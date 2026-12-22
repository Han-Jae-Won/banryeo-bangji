/**
 * AI 답변에서 찾은 값과 전화번호의 저장본(src/data/answers.json)을 다시 만든다.
 *   npm run answers                배포된 서비스의 /api/prices에서 받는다 (키가 필요 없다)
 *   npm run answers -- ./폴더      업종 이름으로 저장해 둔 JSON을 읽는다
 */
import { readFileSync, writeFileSync } from "node:fs";
import { findAmounts, plainLines, type Paper, type PhoneLine, type PriceLine } from "../src/lib/answers/extract.ts";
import { byVendor } from "../src/lib/phones.ts";
import { readQuotes } from "../src/lib/quotes/quotes.ts";

const from = process.argv[2] ?? "https://banryeo-bangji.vercel.app";
const catalog = JSON.parse(readFileSync("src/data/catalog.json", "utf8")) as { categories: { key: string }[] };
const categories: Record<string, unknown> = {};
/** 010 번호를 빼기 전에 세어 둔다. */
const facts = { vendors: 0, agreed: 0 };
let week = "";

for (const { key } of catalog.categories) {
  const leaf = key.split("-").slice(2).join("-");
  const got = (from.startsWith("http")
    ? await (await fetch(`${from}/api/prices?category=${leaf}`)).json()
    : JSON.parse(readFileSync(`${from}/${leaf}.json`, "utf8"))) as { week: string; prices?: PriceLine[]; quotes?: object[]; phones: PhoneLine[]; papers?: Paper[] };
  if (!got.week || (week && got.week !== week)) throw new Error(`${leaf}: 측정 주가 다르거나 응답이 없습니다.`);
  week = got.week;
  const vendors = byVendor(got.phones);
  facts.vendors += vendors.length;
  facts.agreed += vendors.filter((v) => v.phones[0].models.length > 1).length;
  const quotes = got.quotes ?? readQuotes(key, got.prices!.map((p) => {
    const text = plainLines(p.text).join(" ");
    return { ...p, text, amounts: findAmounts(text) };
  }));
  // 개인 휴대전화일 수 있는 010 번호는 공개 저장소에 남기지 않는다.
  categories[key] = { quotes, phones: got.phones.filter((p) => !p.phone.startsWith("010")), papers: got.papers };
  console.log(`${leaf}: 값 ${quotes.length}개, 전화번호 ${got.phones.length}개`);
}
writeFileSync("src/data/answers.json", `${JSON.stringify({ week, facts, categories }, null, 1)}\n`);
