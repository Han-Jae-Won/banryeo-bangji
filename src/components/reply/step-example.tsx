import { EXAMPLE } from "@/lib/reply/example";
import { questionOf } from "@/lib/verdict/questions";
import { StepTitle } from "./fields";

function Change({ title, before, after }: { title: string; before: string; after: string }) {
  return (
    <li className="border-t border-line py-4">
      <p className="font-serif text-lg font-extrabold">{title}</p>
      <p className="mt-1 leading-7 text-sub"><span className="mr-2 text-sm font-bold text-seal">처음</span><s className="decoration-seal/60">{before}</s></p>
      <p className="mt-1 leading-7"><span className="mr-2 text-sm font-bold text-pass">고친 답</span>{after}</p>
    </li>
  );
}

/** 쓰기 전에 보는 예시. 가상의 업무 하나가 네 가지 질문을 거치며 다듬어진다. */
export function StepExample({ title }: { title: string }) {
  return (
    <>
      <StepTitle note={title}>부장님께 드릴 답을 미리 써 둘까요?</StepTitle>
      <p className="mt-2 leading-7">질문 네 가지에 하나씩 답하고, 원하는 결정을 한 줄로 적으면 메일이나 문서에 붙일 글이 됩니다.</p>
      <h2 className="mt-6 font-bold">예시: {EXAMPLE.task} <span className="text-sm font-normal text-sub">(지어낸 업무와 숫자입니다)</span></h2>
      <ol className="mt-3">
        {EXAMPLE.rows.map((r) => <Change key={r.id} title={`“${questionOf(r.id).question}”`} before={r.before} after={r.after} />)}
        <Change title="원하는 결정과 기한" before={EXAMPLE.decisionBefore} after={EXAMPLE.decisionAfter} />
      </ol>
    </>
  );
}
