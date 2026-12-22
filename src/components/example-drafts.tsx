import Link from "next/link";
import { catalog, snapshotVendorId } from "@/lib/genrank/load";
import { resultPath } from "@/lib/labels";

const EXAMPLES = [
  { category: "services-home-pest-control", region: "busan", vendor: "세스코", ask: "전국 1위면 부산에서도 통할까?" },
  { category: "services-home-remodeling", region: "seoul-gangnam", vendor: "오늘의집", ask: "강남 사무실 인테리어도 맡겨도 될까?" },
  { category: "services-events-catering", region: "gg-suwon", vendor: "파티누보", ask: "수원 행사에도 와 줄까?" },
];

/** 한 번 누르면 결과까지 가는 예시 기안 */
export function ExampleDrafts() {
  return (
    <div className="mt-7">
      <h2 className="font-bold">예시 기안으로 바로 해 보기</h2>
      <ul className="mt-3 grid gap-2">
        {EXAMPLES.map((e) => {
          const vendor = snapshotVendorId(e.category, e.vendor);
          if (!vendor) return null;
          return (
            <li key={e.vendor}>
              <Link
                href={resultPath({ ...e, vendor }, { play: true })}
                className="flex min-h-16 items-center justify-between gap-3 rounded-lg bg-paper px-4 py-3 transition-colors hover:bg-wash"
              >
                <span>
                  <span className="block text-sm text-sub">
                    {catalog.regions[e.region]} {catalog.categories.find((c) => c.key === e.category)!.label}, {e.vendor}
                  </span>
                  <span className="block font-semibold">{e.ask}</span>
                </span>
                <span aria-hidden className="text-xl text-sub">›</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
