import Link from "next/link";
import catalogJson from "@/data/catalog.json";
import type { Catalog } from "@/lib/genrank/types";
import { pct, shareText, snapshotExpose, type Gap, type GapSide, type Mismatch } from "@/lib/expose";
import { SOURCE, shortRegion, surfaceLabel, weekLabel } from "@/lib/labels";
import { genrankAsked } from "@/lib/links";
import { range, won } from "@/lib/quotes/quotes";
import { ExposeCopy } from "./expose-copy";
import { GenrankLink } from "./genrank-link";

const catalog = catalogJson as Catalog;
const where = (region: string | null) => (region ? shortRegion(catalog.regions[region] ?? region) : "전국");
const modelName = (model: string) => surfaceLabel({ id: model, name: model });

/**
 * 공유하기 좋은 한 장 카드. 첫 화면과 /expose가 같은 숫자를 쓴다.
 * 숫자는 모두 answers.json의 이번 주 답변에서 계산한다.
 */
export function AiExpose({ page = false }: { page?: boolean }) {
  const ex = snapshotExpose();
  const top = ex.gaps[0];
  if (!top) return null;
  const fromPct = pct(ex.from.from, ex.from.total);
  const bothPct = pct(ex.split.both, ex.split.total);
  return (
    <section aria-labelledby="expose" className="mt-7 scroll-mt-4 bg-paper px-4 pb-3 pt-4 sm:px-6">
      <p className="font-pen text-2xl leading-7 text-seal">AI 가격 폭로</p>
      <h2 id="expose" className="font-serif text-xl font-extrabold leading-7">AI {ex.ais}곳이 부른 견적, 어디까지 다를까?</h2>
      <p className="mt-3 flex flex-wrap items-end gap-x-3 gap-y-2">
        <span className="shrink-0 whitespace-nowrap font-extrabold leading-[0.85] tracking-tighter text-seal tabular-nums">
          <span className="text-[4rem] sm:text-8xl">{top.ratio.toFixed(1)}</span><span className="text-2xl sm:text-4xl">배</span>
        </span>
        <span className="min-w-0 pb-0.5 text-lg font-bold leading-6">
          {top.label} <span className="font-medium text-sub">{top.per}</span>
          <span className="block">
            <strong className="text-seal">{won(top.lo.low)}</strong> ↔ <strong className="text-seal">{won(top.hi.high)}</strong>
          </span>
          <span className="block text-sm font-medium leading-5 text-sub">
            같은 질문에 AI {ex.ais}곳이 말한 가장 싼 값과 가장 비싼 값{top.when.length > 0 && <>, 둘 다 {top.when.join("·")} 기준</>}
          </span>
        </span>
      </p>

      <dl className="mt-4 grid gap-2 sm:grid-cols-3">
        <Stat term="같은 AI가 같은 업체에 다른 번호" value={`${ex.mismatches.length}곳`} note="번호 불일치 업체" />
        <Stat term="‘~부터’ 하한가" value={`${fromPct}%`} note={`값 ${ex.from.total}개 중 ${ex.from.from}개`} />
        <Stat term="번호와 금액을 둘 다 적은 답변" value={`${bothPct}%`} note={`지역 답변 ${ex.split.total}건 중 ${ex.split.both}건`} />
      </dl>

      <p className="mt-3 leading-7">
        같은 질문에 AI {ex.ais}곳이 각자 답한 값입니다. 값이 적힌 {ex.from.total}개 가운데 <strong>{ex.from.from}개({fromPct}%)</strong>는 “얼마부터” 같은 하한가였고,
        번호와 금액을 둘 다 적은 지역 답변은 <strong>{ex.split.total}건 중 {ex.split.both}건({bothPct}%)</strong>뿐이었습니다.
        문장에 적힌 조건(메뉴·면적·요금제 등)이 서로 다른 값은 격차에서 뺐습니다.
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <ExposeCopy text={shareText(ex, "").trimEnd()} />
        <a href="/api/og?expose=1" target="_blank" rel="noopener" className="inline-flex min-h-12 items-center justify-center rounded-lg bg-wash px-4 font-bold hover:bg-desk">
          공유 그림 보기<span className="sr-only"> (새 창)</span>
        </a>
        {!page && <Link href="/expose" className="inline-flex min-h-12 items-center justify-center rounded-lg bg-wash px-4 font-bold text-pass hover:bg-desk">격차 순위·불일치 목록 전체 보기 →</Link>}
      </div>

      <p className="py-3 text-sm leading-6 text-sub">
        <strong className="text-ink">{weekLabel(ex.week)} · {SOURCE}</strong><br />
        AI 답변 문장에서 반려방지가 뽑은 값이며, 시세나 업체의 품질을 검증한 것이 아닙니다. 010 개인 번호는 싣지 않습니다.
      </p>
    </section>
  );
}

function Stat({ term, value, note }: { term: string; value: string; note: string }) {
  return (
    <div className="rounded-lg bg-wash px-3 py-2.5">
      <dt className="text-sm font-semibold leading-5 text-sub">{term}</dt>
      <dd className="mt-0.5">
        <strong className="text-2xl font-extrabold tabular-nums text-seal">{value}</strong>
        <span className="block text-sm leading-5">{note}</span>
      </dd>
    </div>
  );
}

/** /expose 아래에 붙는 전체 목록: 가격 격차, 번호 불일치, ‘~부터’·제공 분포 */
export function AiExposeDetails() {
  const ex = snapshotExpose();
  const top = ex.gaps.slice(0, 8);
  const rest = ex.gaps.slice(8);
  const gapRow = (g: Gap, i: number) => <GapRow key={`${g.item}-${g.region ?? "all"}`} g={g} rank={i + 1} />;
  const { from, split } = ex;
  const splitRows: [string, number][] = [
    ["번호와 금액 둘 다", split.both],
    ["금액만", split.onlyPrice],
    ["번호만", split.onlyPhone],
    ["둘 다 없음", split.neither],
  ];
  return (
    <>
      <section aria-labelledby="gaps" className="mt-7 scroll-mt-4 bg-paper px-4 pb-3 pt-4 sm:px-6">
        <h2 id="gaps" className="font-serif text-xl font-extrabold leading-7">같은 항목·지역 질문에서 AI별 가격 격차</h2>
        <p className="mt-1 leading-6 text-sub">
          AI 두 곳 이상이 답한 {ex.compared}묶음 가운데 가장 싼 값과 가장 비싼 값의 차이입니다. 두 답의 문장 조건이 어긋나면(메뉴·면적·요금제 등) 격차로 세지 않았습니다.
        </p>
        <ol className="mt-2 border-b border-line">{top.map(gapRow)}</ol>
        {rest.length > 0 && (
          <details className="group border-b border-line">
            <summary className="flex min-h-12 cursor-pointer items-center justify-between font-bold">
              나머지 {rest.length}개 묶음 격차 보기<span aria-hidden className="text-sub group-open:rotate-180">▾</span>
            </summary>
            <ol className="border-t border-line">{rest.map((g, i) => gapRow(g, i + top.length))}</ol>
          </details>
        )}
        {ex.dropped.length > 0 && (
          <details className="group border-b border-line">
            <summary className="flex min-h-12 cursor-pointer items-center justify-between font-bold">
              격차가 커 보이지만 뺀 후보 {ex.dropped.length}개 — 조건이 달랐습니다<span aria-hidden className="text-sub group-open:rotate-180">▾</span>
            </summary>
            <ul className="border-t border-line pb-1">
              {ex.dropped.slice(0, 6).map((d) => (
                <li key={`${d.label}-${d.region ?? "all"}`} className="border-b border-line py-2.5 last:border-b-0">
                  <p className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 font-bold leading-6">{d.label} <span className="font-medium text-sub">{d.per} · {where(d.region)}</span></span>
                    <strong className="shrink-0 font-serif text-xl font-extrabold text-sub tabular-nums">{d.ratio.toFixed(1)}배</strong>
                  </p>
                  <p className="text-sm font-semibold text-seal">{d.differs.join("·")} 조건이 달라 세지 않았습니다</p>
                  <p className="mt-1 text-sm leading-6 text-sub">{modelName(d.lo.model)} {won(d.lo.low)} “{d.lo.text}”</p>
                  <p className="text-sm leading-6 text-sub">{modelName(d.hi.model)} {won(d.hi.high)} “{d.hi.text}”</p>
                </li>
              ))}
            </ul>
          </details>
        )}
        <p className="py-3 text-sm leading-6 text-sub">
          <strong className="text-ink">{weekLabel(ex.week)} · {SOURCE}</strong><br />
          AI 답변 문장에서 뽑은 값 가운데 같은 견적 항목·지역의 답을 모아 가장 낮은 값과 가장 높은 값을 견줐습니다. “1만 원대 후반”처럼 어느 값인지 가릴 수 없는 문장과 두 선택지를 견주는 문장은 뺐고, 두 문장의 조건(메뉴·면적·요금제·사업자·방식·등급)이 다르면 격차로 세지 않았습니다. AI 답변 값은 시세를 검증한 것이 아닙니다.
        </p>
      </section>

      <section aria-labelledby="phones" className="mt-7 scroll-mt-4 bg-paper px-4 pb-3 pt-4 sm:px-6">
        <h2 id="phones" className="font-serif text-xl font-extrabold leading-7">같은 AI가 같은 업체에 다른 번호를 준 곳</h2>
        <p className="mt-3 flex items-end gap-3">
          <span className="shrink-0 whitespace-nowrap text-[4.25rem] font-extrabold leading-[0.85] tracking-tighter text-seal tabular-nums sm:text-8xl">{ex.mismatches.length}</span>
          <span className="pb-0.5 text-lg font-bold leading-6">곳<span className="block font-medium text-sub">한 AI가 서로 다른 번호를 2개 이상 준 업체</span></span>
        </p>
        <ul className="mt-2">{ex.mismatches.map((m) => <PhoneRow key={m.vendor} m={m} />)}</ul>
        <p className="py-3 text-sm leading-6 text-sub">
          <strong className="text-ink">{weekLabel(ex.week)} · {SOURCE}</strong><br />
          지역·전국 답변에서 업체 이름과 이어진 전화번호를 AI별로 모아, 같은 AI가 같은 업체에 다른 번호를 말한 곳을 셌습니다. 010으로 시작하는 개인 휴대폰 번호는 싣지 않습니다.
        </p>
      </section>

      <section aria-labelledby="from" className="mt-7 scroll-mt-4 bg-paper px-4 pb-3 pt-4 sm:px-6">
        <h2 id="from" className="font-serif text-xl font-extrabold leading-7">‘얼마부터’ 하한가와 번호·금액 동시 제공</h2>
        <p className="mt-3 flex items-end gap-3">
          <span className="shrink-0 whitespace-nowrap text-[4.25rem] font-extrabold leading-[0.85] tracking-tighter text-seal tabular-nums sm:text-8xl">{pct(from.from, from.total)}%</span>
          <span className="pb-0.5 text-lg font-bold leading-6">가 ‘~부터’ 하한가<span className="block font-medium text-sub">견적 12종의 값 {from.total}개 중 {from.from}개</span></span>
        </p>
        <p className="mt-3 leading-7">
          값이 적힌 문장 {from.total}개 가운데 <strong>{from.from}개</strong>는 “~부터”, “이상”처럼 시작 가격만 적었습니다. 그 값을 결재선에 올리면 실제 견적과 차이가 날 수 있습니다.
        </p>
        <table className="mt-3 w-full text-left tabular-nums">
          <caption className="sr-only">지역 답변마다 업체 전화번호와 금액을 적었는지</caption>
          <thead><tr className="border-b-2 border-ink text-sm"><th scope="col" className="py-1.5">답변에 적힌 것</th><th scope="col" className="px-1 text-right">답변</th><th scope="col" className="pl-1 text-right">비율</th></tr></thead>
          <tbody>
            {splitRows.map(([label, n], i) => (
              <tr key={label} className="border-b border-line">
                <th scope="row" className="py-2.5 font-semibold leading-5">{label}</th>
                <td className={`px-1 text-right ${i === 0 ? "font-bold" : ""}`}>{n}건</td>
                <td className={`pl-1 text-right ${i === 0 ? "font-bold text-seal" : ""}`}>{pct(n, split.total)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="py-3 text-sm leading-6 text-sub">
          <strong className="text-ink">{weekLabel(ex.week)} · {SOURCE}</strong><br />
          “부산 방역업체 추천해 줘” 같은 지역 질문에 AI {ex.ais}곳이 답한 {ex.answers}건을 하나씩 읽고, 업체 이름과 이어진 전화번호가 있는지·금액이 하나라도 있는지 셌습니다.
        </p>
      </section>
    </>
  );
}

function GapRow({ g, rank }: { g: Gap; rank: number }) {
  return (
    <li className="border-t border-line py-3">
      <p className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 font-bold leading-6">
          <span className="text-sub">{rank}. </span>{g.label} <span className="font-medium text-sub">{g.per} · {where(g.region)}</span>
        </span>
        <strong className="shrink-0 font-serif text-2xl font-extrabold text-seal tabular-nums">{g.ratio.toFixed(1)}배</strong>
      </p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <GapQuote side={g.lo} tag={g.lo.from ? "가장 싼 값 · ~부터" : "가장 싼 값"} />
        <GapQuote side={g.hi} tag={g.hi.from ? "가장 비싼 값 · ~부터" : "가장 비싼 값"} />
      </div>
      <p className="mt-1 text-sm leading-6 text-sub">{g.when.length > 0 ? `두 답 모두 ${g.when.join(" · ")} 기준` : "문장에 조건이 따로 적히지 않았습니다"}</p>
    </li>
  );
}

function GapQuote({ side, tag }: { side: GapSide; tag: string }) {
  return (
    <div className="rounded-lg bg-wash px-3 py-2">
      <p className="flex flex-wrap items-baseline justify-between gap-x-2">
        <span className="text-sm font-bold">{modelName(side.model)}</span>
        <span className="font-semibold tabular-nums">{range(side.low, side.high)}</span>
      </p>
      <p className="text-sm text-sub">{tag}</p>
      <p className="mt-1 leading-6">“{side.text}”</p>
      <GenrankLink href={genrankAsked(side.question)}>질문 원문</GenrankLink>
    </div>
  );
}

function PhoneRow({ m }: { m: Mismatch }) {
  return (
    <li className="border-t border-line py-2.5">
      <p className="flex items-baseline justify-between gap-2">
        <strong className="min-w-0 font-bold leading-6">{m.vendor}</strong>
        <span className="shrink-0 text-sm font-semibold text-sub">{m.regions.length > 0 ? m.regions.map(where).join(" · ") : "전국"}</span>
      </p>
      <ul className="mt-1 grid gap-1">
        {m.ais.map((a) => (
          <li key={a.model} className="text-sm leading-6">
            <span className="font-semibold">{modelName(a.model)}</span>가 번호 {a.phones.length + a.hidden}개를 말했습니다:{" "}
            <span className="tabular-nums">{a.phones.join(", ")}{a.hidden > 0 && `${a.phones.length > 0 ? ", " : ""}개인 번호 ${a.hidden}개(싣지 않음)`}</span>
          </li>
        ))}
      </ul>
    </li>
  );
}
