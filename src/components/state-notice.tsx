import type { ReactNode } from "react";
import type { LoadFailure } from "@/lib/fetch-json";

/**
 * 빈 결과, 느린 응답, 오류를 알리는 말을 한곳에 모았다. 자료를 받아 오는 모든 화면이 함께 쓴다.
 *   loading  응답을 기다리는 중. 3초가 지나면 늦어진다고 알린다
 *   offline  인터넷이 끊김
 *   timeout  15초 안에 응답이 오지 않음
 *   server   서버 오류
 *   few, noVendors, noPhones  이번 주 자료에 보여 줄 것이 없음 (빈 결과)
 *   few는 이번 주 AI 답변에 값이 3개보다 적음 (빈 결과)
 *   noItem / noMoney  붙여 넣은 문자에서 견적 종류나 금액을 찾지 못함
 * GenRank가 답하지 않아 저장본을 쓸 때의 안내는 data-notice.tsx에 있다.
 */
export type State = "loading" | LoadFailure | "few" | "noVendors" | "noPhones" | "noItem" | "noMoney";

const TEXT: Record<Exclude<State, "loading">, [title: string, body: string]> = {
  offline: ["인터넷이 끊겨 있습니다", "연결되면 다시 불러오기를 눌러 주세요. 적어 둔 내용은 그대로 남아 있습니다."],
  timeout: ["응답이 너무 늦습니다", "15초를 기다렸지만 답이 오지 않았습니다. 잠시 뒤 다시 불러와 주세요."],
  server: ["자료를 불러오지 못했습니다", "서버에 문제가 생겼습니다. 잠시 뒤 다시 불러와 주세요."],
  few: ["이번 주에는 견줄 값이 없습니다", "AI 답변에 나온 값이 3개보다 적어 도장을 찍지 않습니다. 업체 두 곳 이상에서 견적을 받아 비교하세요."],
  noVendors: ["AI 절반 이상이 말한 업체가 없습니다", "이 지역은 AI 답변만으로 선정 근거를 대기 어렵습니다. 아래의 근거가 부족한 업체를 보거나 견적을 직접 받아 비교하세요."],
  noPhones: ["AI 답변에서 전화번호를 찾지 못했습니다", "이번 주에 번호를 적은 AI가 없습니다. 업체 홈페이지나 지도에서 번호를 확인하세요."],
  noItem: ["무슨 견적인지 읽지 못했습니다", "위에서 견적 종류를 골라 주세요. 청소, 이사(1톤, 5톤), 방역, 에어컨 설치, 인테리어, 케이터링, 기장료, 노무 상담을 읽을 수 있습니다."],
  noMoney: ["금액을 찾지 못했습니다", "문자에 “48만 원”이나 “480,000원”처럼 적힌 금액이 있는지 보고, 없으면 위에 직접 적어 주세요."],
};

export function StateNotice({ state, onRetry, waiting = "AI 답변에서 값을 찾는 중입니다", children }: { state: State; waiting?: string; onRetry?: () => void; children?: ReactNode }) {
  if (state === "loading") {
    return (
      <div role="status">
        <p className="font-bold">{waiting}</p>
        <p className="mt-1 animate-late text-sm leading-6 text-sub">평소보다 늦어지고 있습니다. GenRank가 8초 안에 답하지 않으면 저장해 둔 자료로 보여 드립니다.</p>
        <div className="mt-4 h-24 animate-pulse bg-wash" />
      </div>
    );
  }
  const [title, body] = TEXT[state];
  return (
    <div role="alert" className="rounded-lg bg-wash px-4 py-4">
      <p className="font-bold">{title}</p>
      <p className="mt-1 leading-7">{body}</p>
      {onRetry && <button type="button" onClick={onRetry} className="mt-3 min-h-11 rounded-lg bg-ink px-4 font-semibold text-white">다시 불러오기</button>}
      {children}
    </div>
  );
}
