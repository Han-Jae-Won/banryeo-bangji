import Link from "next/link";
import { PreCheck } from "./pre-check";
import { Folder } from "@/components/paper";
import { VendorPhones } from "@/components/phones";
import { getVerdict } from "@/lib/cases";
import { categoryFromLeaf } from "@/lib/genrank/load";
import { parseSign, type CaseRef } from "@/lib/labels";

type Query = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export async function parseCase(params: Promise<{ category: string; region: string; vendor: string }>): Promise<CaseRef> {
  const p = await params;
  let vendor = "";
  try { vendor = decodeURIComponent(p.vendor); } catch { /* 깨진 주소는 없는 업체로 처리한다 */ }
  return { category: categoryFromLeaf(p.category)?.key ?? "", region: p.region, vendor };
}

/** 업체 하나의 사전 점검. query는 질문을 하나씩 볼지, 부장님께 보낸 링크인지를 정한다. */
export async function CaseView({ caseRef: ref, query: q }: { caseRef: CaseRef; query: Query }) {
  const result = await getVerdict(ref);
  if (result.kind !== "ok") {
    return (
      <Folder className="mx-auto max-w-xl">
        <div className="p-6">
          <h1 className="font-serif text-2xl font-extrabold">{result.kind === "unknown_vendor" ? "이번 주 답변에는 이 업체가 없습니다" : "기안 내용을 확인할 수 없습니다"}</h1>
          <p className="mt-3 leading-7 text-sub">
            {result.kind === "unknown_vendor"
              ? "지난 측정 주에는 있었지만 이번 주에는 자주 언급되지 않은 업체일 수 있습니다. 다른 업체로 다시 올려 보세요."
              : "링크가 잘렸거나 지금은 다루지 않는 업종, 지역입니다. 처음부터 다시 골라 주세요."}
          </p>
          <Link href="/check" className="mt-5 inline-flex min-h-12 items-center rounded-lg bg-ink px-5 font-bold text-white">새 기안 쓰기</Link>
        </div>
      </Folder>
    );
  }
  const sign = parseSign(one(q.sign));
  return (
    <>
      <PreCheck key={`${ref.category}${ref.region}${ref.vendor}${one(q.ask)}${sign}`} verdict={result.verdict} status={result.status}
        sharedWeek={one(q.w)} play={one(q.play) === "1" && !sign} ask={one(q.ask) === "1" && !sign} sign={sign} />
      <VendorPhones category={ref.category} region={ref.region} vendor={result.verdict.vendor} />
    </>
  );
}
