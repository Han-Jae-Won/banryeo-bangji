import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl border-2 border-ink bg-paper p-6">
      <h1 className="text-2xl font-bold">없는 페이지입니다</h1>
      <p className="mt-3 text-sub">주소를 다시 확인하거나 새 기안을 써 주세요.</p>
      <Link href="/check" className="mt-5 inline-flex min-h-12 items-center rounded-lg bg-ink px-5 font-bold text-white">새 기안 쓰기</Link>
    </section>
  );
}
