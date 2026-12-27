import type { FailureReason } from "@/lib/genrank/client";
import type { DataStatus } from "@/lib/genrank/load";
import { weekName } from "@/lib/labels";

const REASON: Record<Exclude<FailureReason, "build">, string> = {
  no_key: "실시간 연결이 설정되지 않아",
  unauthorized: "실시간 연결이 거절되어",
  rate_limited: "자료 조회 한도에 걸려",
  timeout: "GenRank 응답이 늦어",
  upstream: "GenRank에 연결되지 않아",
  edition_mismatch: "새 측정 주를 집계하는 중이라",
};

/** 실시간 자료를 받지 못했을 때 이유와 대신 쓴 측정 주를 알린다. */
export function DataNotice({ status }: { status: DataStatus }) {
  // 배포 직후의 첫 HTML은 저장본으로 만든다. 장애가 아니므로 알리지 않고, 측정 주는 자료 옆에 적힌다.
  if (status.source === "live" || status.reason === "build") return null;
  return (
    <p role="status" className="mb-3 rounded-lg bg-[#fff1d6] px-4 py-3 leading-6">
      {REASON[status.reason]} 저장해 둔 {weekName(status.week)} 자료로 보여 드립니다. 숫자는 그 주의 실제 GenRank 응답입니다.
    </p>
  );
}
