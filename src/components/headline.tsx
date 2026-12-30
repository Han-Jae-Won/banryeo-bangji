import type { Board } from "@/lib/board";
import { nextMeasure } from "@/lib/labels";
import { WeekTag } from "./week-tag";

/** 첫 화면 제목 아래: 지금 보는 자료의 측정 주, 이 서비스가 찾은 사실, 다시 올 날 */
export function Headline({ week, kept }: Pick<Board, "week" | "kept">) {
  return (
    <>
      <WeekTag week={week} className="mb-1" />
      <p className="mb-2 leading-6">
        AI가 말한 값 {kept.total}개 중 <a href="#kept" className="font-bold text-seal underline underline-offset-4">다음 주에도 같은 건 {kept.kept}개</a>. 저장하면 {nextMeasure(kept.to).replace(" 일요일", "")}에 다시 찍습니다.
      </p>
    </>
  );
}
