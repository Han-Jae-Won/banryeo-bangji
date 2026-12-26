import { DECISION_FRAME } from "@/lib/reply/sheet";
import { AnswerField, KeyHint, StepTitle } from "./fields";

/** 보고의 목적: 부장님께 원하는 결정과 기한을 한 줄로 남긴다. */
export function StepDecision({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <>
      <StepTitle note="마지막 한 줄">부장님께 무엇을 언제까지 부탁드릴까요?</StepTitle>
      <p className="mt-2 leading-7 text-sub">답이 좋아도 무엇을 정해 달라는지 없으면 결재가 미뤄집니다. 원하는 결정과 기한을 한 줄에 함께 적어 주세요.</p>
      <AnswerField label="원하는 결정과 기한" value={value} frame={DECISION_FRAME} onChange={onChange} />
      <KeyHint />
    </>
  );
}
