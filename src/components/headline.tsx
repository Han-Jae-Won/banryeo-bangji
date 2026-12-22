import type { Board } from "@/lib/board";

/** 첫 화면 제목 아래 한 줄: 이 서비스가 답변 원문에서 찾은 사실 */
export function Headline({ vat }: Pick<Board, "vat">) {
  return (
    <p className="mb-3 leading-6">
      AI가 알려 준 견적 값 {vat.total}개 중 부가세를 밝힌 것은 <a href="#vat" className="font-bold text-seal underline underline-offset-4">{vat.said.length}개</a>뿐입니다.
    </p>
  );
}
