/** 서비스 워커가 아직 없을 때만 온다. 글은 읽지 않고, 붙여 넣는 칸이 열린 첫 화면으로 보낸다. */
export function POST() {
  return new Response(null, { status: 303, headers: { Location: "/#m=" } });
}
