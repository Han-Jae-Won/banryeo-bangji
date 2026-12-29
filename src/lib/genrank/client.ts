import "server-only";

const BASE = "https://www.genrank.com/api/v2";
const TIMEOUT_MS = 8_000;

export type FailureReason = "no_key" | "unauthorized" | "rate_limited" | "timeout" | "upstream" | "edition_mismatch" | "build";

export class GenRankError extends Error {
  constructor(readonly reason: FailureReason, message: string) {
    super(message);
    this.name = "GenRankError";
  }
}

/** 이 시각까지는 호출하지 않는다. 거절된 요청도 분당 횟수에 들어가기 때문이다. */
let blockedUntil = 0;

export async function genrank<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const key = process.env.GENRANK_API_KEY;
  if (!key) throw new GenRankError("no_key", "GENRANK_API_KEY가 설정되지 않았습니다.");
  if (Date.now() < blockedUntil) throw new GenRankError("rate_limited", "호출 한도 대기 중입니다.");

  const url = new URL(BASE + path);
  url.searchParams.set("language", "ko");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));

  let res: Response;
  try {
    res = await fetch(url, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (res.ok) return (await res.json()) as T;
  } catch (e) {
    const timedOut = e instanceof Error && e.name === "TimeoutError";
    throw new GenRankError(timedOut ? "timeout" : "upstream", `GenRank 연결 실패: ${path}`);
  }

  if (res.status === 429) {
    const wait = Number(res.headers.get("retry-after")) || 60;
    blockedUntil = Date.now() + wait * 1000;
    throw new GenRankError("rate_limited", `호출 한도 초과, ${wait}초 뒤 재시도`);
  }
  if (res.status === 401 || res.status === 403) throw new GenRankError("unauthorized", `GenRank 인증 실패 ${res.status}`);
  throw new GenRankError("upstream", `GenRank 응답 ${res.status}: ${path}`);
}
