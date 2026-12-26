import type { ReplySheet } from "@/lib/reply/sheet";
import { AnswerField } from "./fields";

const CHOICES = [["approved", "승인받음"], ["rejected", "반려됨"]] as const;

/** 써 본 뒤의 결과. 반려 이유는 다음 답변서의 점검 화면에 다시 나온다. */
export function ResultRecord({ result, onChange }: { result: ReplySheet["result"]; onChange: (r: ReplySheet["result"]) => void }) {
  return (
    <section className="mt-8 border-t-2 border-ink pt-5">
      <h2 className="font-serif text-xl font-extrabold">결재가 끝났나요?</h2>
      <p className="mt-1 leading-7 text-sub">결과를 적어 두면, 다음 답을 쓸 때 반려 이유를 다시 보여 드립니다.</p>
      <div role="radiogroup" aria-label="결재 결과" className="mt-3 grid grid-cols-2 gap-2">
        {CHOICES.map(([id, label]) => (
          <label key={id} className="relative flex min-h-12 cursor-pointer items-center justify-center rounded-lg bg-wash font-bold hover:bg-desk has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-pass">
            <input type="radio" name="result" checked={result.outcome === id} onChange={() => onChange({ ...result, outcome: id })} className="absolute inset-0 cursor-pointer opacity-0" />{label}
          </label>
        ))}
      </div>
      {result.outcome && <AnswerField label={result.outcome === "rejected" ? "반려된 이유 한 줄" : "통한 답이나 들은 말 한 줄"} hint={result.outcome === "rejected" ? "예: 비교 견적이 없다고 하심" : "예: 거래처에 전화한 것이 좋았다고 하심"} value={result.reason} onChange={(reason) => onChange({ ...result, reason })} />}
    </section>
  );
}
