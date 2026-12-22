import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { catalog, isKnownCase } from "@/lib/genrank/load";
import { parseQuoteSign, quotePath, shortRegion, SOURCE } from "@/lib/labels";
import { ITEMS, itemOf } from "@/lib/quotes/items";
import { loadItem } from "@/lib/quotes/load";
import { judgePrice, marketOf, parseMoney, parseQty, range, won } from "@/lib/quotes/quotes";
import { DataNotice } from "./data-notice";
import { Folder } from "./paper";
import { QuoteBoss, QuoteSigned } from "./quote-boss";
import { QuoteDesk } from "./quote-desk";
import { QuoteSheet } from "./quote-sheet";

type Query = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function find(slug: string, region: string, query: Query) {
  const item = itemOf(slug);
  if (!item || (region && !isKnownCase(item.category, region))) return null;
  const data = (await loadItem(slug))!;
  const place = region ? shortRegion(catalog.regions[region]) : "";
  const total = parseMoney(one(query.p));
  const qty = parseQty(one(query.n), item);
  const market = marketOf(data.quotes, slug, region || null);
  const name = `${place && `${place} `}${item.label}`;
  const cost = item.label.endsWith("료") ? name : `${name} 비용`;
  const subject = total ? `${name}${item.qty ? ` ${qty}${item.qty.unit}` : ""} ${won(total)}` : name;
  return { item, region, place, data, total, qty, market, cost, subject, ask: one(query.ask) === "1", sign: total ? parseQuoteSign(one(query.sign)) : null };
}

export async function quoteMetadata(slug: string, region: string, query: Query): Promise<Metadata> {
  const d = await find(slug, region, query);
  if (!d) return { title: "없는 견적 종류입니다" };
  const { market: m, item, sign } = d;
  const usual = m ? `AI ${m.ais}곳의 답변에 나온 값 ${m.quotes.length}개의 보통 범위는 ${item.per} ${range(m.low, m.high)}입니다.` : "이번 주 AI 답변에는 값이 적습니다.";
  const title = sign ? `부장님이 ${sign === "approve" ? "승인" : "반려"}했습니다: ${d.subject}`
    : d.total && d.ask ? `결재 부탁드립니다: ${d.subject}`
    : d.total ? `${d.subject}, 이 견적 통과될까?` : `${d.cost}, 얼마면 결재가 통과될까`;
  const description = `${usual} 받은 견적을 적으면 바로 견줘 드립니다. ${SOURCE}`;
  const image = `/api/og?${new URLSearchParams({ q: slug, ...(region && { r: region }), ...(d.total && { p: String(d.total), n: String(d.qty) }), ...(d.ask && !sign && { ask: "1" }) })}`;
  return {
    title, description, alternates: { canonical: quotePath(slug, region) },
    openGraph: { title, description, images: [{ url: image, width: 1200, height: 630, alt: title }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export async function QuotePage({ slug, region, query }: { slug: string; region: string; query: Query }) {
  const d = await find(slug, region, query);
  if (!d) notFound();
  const { item, market: m, data, total, qty } = d;
  const verdict = m && total ? judgePrice(item, m, total, qty) : null;

  if (d.ask && !d.sign && m && verdict && total) {
    return (
      <div className="mx-auto max-w-xl">
        <DataNotice status={data.status} />
        <h1 className="mb-4 font-serif text-[1.75rem] font-extrabold leading-tight">부장님, 견적 결재 부탁드립니다</h1>
        <Folder><div className="px-4 pb-5 pt-4 sm:px-5"><QuoteSheet item={item} market={m} verdict={verdict} total={total} qty={qty} region={region} regionLabel={d.place} week={data.week} /></div></Folder>
        <QuoteBoss item={slug} region={region} total={total} qty={qty} title={d.subject} />
      </div>
    );
  }
  const regions = catalog.categories.find((c) => c.key === item.category)!.regions;
  const link = "inline-flex min-h-11 items-center rounded-lg bg-paper px-3 font-semibold hover:bg-wash";
  return (
    <div className="mx-auto max-w-xl">
      <DataNotice status={data.status} />
      {d.sign && <QuoteSigned sign={d.sign} />}
      <h1 className="font-serif text-[1.75rem] font-extrabold leading-tight sm:text-4xl">{d.cost}, 얼마면 결재가 통과될까</h1>
      <p className="mb-4 mt-3 leading-7">{m
        ? <>이번 주 AI {m.ais}곳의 답변에 나온 값은 보통 {item.per} <strong>{range(m.low, m.high)}</strong>입니다. {m.scope === "all" && d.place && `${d.place} 답변에는 값이 적어 전국 답변까지 함께 봤습니다.`}</>
        : `이번 주 AI 답변에는 ${item.label} 값이 적어 판정하지 않습니다.`}</p>
      <QuoteDesk key={`${slug}/${region}/${total}`} catalog={catalog} initial={data} example={!total}
        start={{ item: slug, region, qty, total: total ?? Math.round(((m?.high ?? item.range[0]) * qty * 1.2) / 10_000) * 10_000 }} />
      <h2 className="mb-3 mt-8 font-serif text-xl font-extrabold">다른 지역의 {item.label}</h2>
      <ul className="flex flex-wrap gap-2">{regions.filter((r) => r !== region).map((r) => <li key={r}><Link href={quotePath(slug, r)} className={link}>{shortRegion(catalog.regions[r])}</Link></li>)}</ul>
      <h2 className="mb-3 mt-8 font-serif text-xl font-extrabold">다른 견적</h2>
      <ul className="flex flex-wrap gap-2">{ITEMS.filter((i) => i.slug !== slug).map((i) => <li key={i.slug}><Link href={quotePath(i.slug, "")} className={link}>{i.label}</Link></li>)}</ul>
    </div>
  );
}
