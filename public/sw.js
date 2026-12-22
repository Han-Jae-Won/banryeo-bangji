// 문자 앱의 공유 버튼으로 받은 글을 이 기기 안에서 첫 화면에 넘긴다.
// 글은 주소의 # 뒤에 담는다. # 뒤는 서버로 가지 않는다. 다른 요청에는 손대지 않는다.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "POST" || new URL(request.url).pathname !== "/share") return;
  event.respondWith((async () => {
    const text = await request.formData().then((form) => String(form.get("text") ?? ""), () => "");
    return Response.redirect(`/#m=${encodeURIComponent(text.trim().slice(0, 2000))}`, 303);
  })());
});
