export type LoadFailure = "offline" | "timeout" | "server";

/** 화면이 서버에 묻는 모든 요청의 한도. 넘으면 기다리지 않고 늦었다고 알린다. */
const TIMEOUT_MS = 15_000;

/** 상태 코드가 정상이 아니면 오류로 던진다. failureOf로 이유를 나눠 state-notice.tsx의 안내를 고른다. */
export async function fetchJson<T>(url: string, stop?: AbortSignal): Promise<T> {
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  const r = await fetch(url, { signal: stop ? AbortSignal.any([stop, timeout]) : timeout });
  if (!r.ok) throw new HttpError(r.status);
  return r.json() as Promise<T>;
}
export class HttpError extends Error { constructor(public status: number) { super(`HTTP ${status}`); } }

export function failureOf(e: unknown): LoadFailure {
  if (typeof navigator !== "undefined" && !navigator.onLine) return "offline";
  return e instanceof DOMException && e.name === "TimeoutError" ? "timeout" : "server";
}
