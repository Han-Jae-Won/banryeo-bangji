# 반려방지

**"이 견적, 계약해도 괜찮을까요?"** 내일 결재를 올려야 하는데 업체 견적 문자를 막 받은 회사 총무 담당자가 여는 서비스입니다. 문자를 그대로 붙여 넣으면 **AI 견적 포렌식 보고서**가 나옵니다. 숨은 비용과 빠진 조건을 문자에서 찾아내고, 금액을 AI 6곳의 답변에 적힌 값과 견주고, 그 값이 어느 AI의 어느 문장에서 나왔는지 GenRank.com 원문까지 이어 줍니다.

**배포 주소: https://banryeo-bangji.vercel.app** (로그인 없음) · **출처: GenRank.com** — AI 답변 원문과 순위·인용 자료는 GenRank.com API에서 가져옵니다.

## 화면

| 빨간펜과 가격 판정 | 견적 포렌식 | 데이터 인사이트 | 출처와 근거 |
| --- | --- | --- | --- |
| ![견적 문자에 그은 빨간펜과 반려 도장, 아래에 견적 검토 보고서: 반려, 확인할 것 6개, 견준 값 6개](docs/phone-example.png) | ![금액 없는 별도 비용은 주의, 부가세 별도는 확인 필요, 현장 추가비는 주의. 문자에 적힌 말과 근거가 함께 나옴](docs/phone-forensics.png) | ![AI가 말한 값의 막대그래프와 받은 견적의 자리, 지역 차이](docs/phone-insights.png) | ![AI 이름, 물은 말, 답변 문장, 측정한 주, GenRank 원문 링크](docs/phone-sources.png) |

누르지 않아도 첫 화면에 예시 문자의 실제 보고서가 나옵니다(그림은 측정 주 2026-12-20). 예시는 "부산 30평 입주청소 총 48만원, 곰팡이 제거 별도, 부가세 별도, 당일 추가될 수 있어요"입니다.

1. **가격 적정성:** 평당 1만 6,000원은 AI 4곳이 말한 부산 값의 보통 범위 평당 1만 2,500원~1만 3,900원보다 총 6만 5,000원 비싸 **반려**입니다.
2. **견적 포렌식:** 문자에 적힌 말 3개와 적혀 있지 않은 조건 3개를 찾습니다. 하나마다 위험 단계, 문자 속 원래 말, 이유, 업체에 물을 문장이 붙습니다. 체크를 풀면 업체에 보낼 문자에서 빠집니다.
3. **데이터 인사이트:** 이 가격 기준을 얼마나 믿어도 되는지 보여 줍니다. 값이 흩어진 정도, 지역 차이, AI끼리 말이 맞는지, 조건을 함께 말한 답변의 수입니다.
4. **출처와 근거:** 막대그래프의 칸을 누르면 그 값의 AI 답변만 남습니다. 답변마다 AI 이름, 물은 말, 문장, 측정한 때, 원문 링크가 있습니다.
5. **최종 검토 의견:** 결재 문서에 붙일 글을 복사하거나, [부장님께 보내기]로 승인을 받거나, 재확인할 날을 달력에 넣습니다.

## 견적 포렌식: 위험을 찾는 규칙

외부 AI를 부르지 않고 정해 둔 규칙으로만 찾습니다. 그래서 같은 문자에는 늘 같은 결과가 나오고, 문자는 브라우저 밖으로 나가지 않습니다. 업체가 잘못했다고 말하지 않고, 확인할 것만 적습니다.

| 갈래 | 단계 | 찾는 것의 예 |
| --- | --- | --- |
| 숨은 비용 | 주의 | "곰팡이 제거 별도", "15만원부터"처럼 금액이 빠졌거나 가장 낮은 값만 적힌 말 |
| 추가 작업 | 주의 | "현장 상황 따라 추가" |
| 부가세 | 확인 필요 | "부가세 별도", 또는 부가세 말이 아예 없음 |
| 작업 범위 | 확인 필요 | "철거는 추후 협의", 이사의 사다리차, 에어컨의 배관 길이, 청소의 폐기물 처리 |
| 보증 조건 | 확인 필요 | 하자 보수 기간, 파손 보상, 다시 청소해 주는 조건이 없음 |
| 결제 조건 | 확인 필요 | "선금 30%", "현금가", 계약금과 잔금이 없음 |
| 중복 비용 | 검토 | 인건비와 시공비처럼 같은 일에 두 번 붙기 쉬운 이름 |

```ts
// src/lib/forensics/rules.ts: 같은 규칙으로 업체 문자와 AI 답변을 함께 읽는다
{ id: "ladder", kind: "scope", label: "사다리차 비용", found: /사다리/, items: MOVING, why: "층수와 진입로에 따라 따로 붙는 일이 많은 비용입니다." },
{ id: "waste", kind: "scope", label: "폐기물 처리", found: /폐기물|쓰레기/, items: ["move-in-cleaning"], why: "치운 짐과 쓰레기를 누가 버리는지 정해야 합니다." },
```

빠진 조건마다 AI 답변에서는 몇 문장에 적혔는지도 셉니다. 찾는 코드는 `src/lib/forensics/analyze.ts`, 화면은 `src/components/forensics-panel.tsx`, 시험은 `tests/forensics.test.ts`입니다.

## 데이터 인사이트: 이 가격 기준을 얼마나 믿을까

실제 거래 가격이 아니라 AI 답변에서 뽑은 값이라고 화면에 적습니다. 견준 값이 10개보다 적으면 가격 판정은 참고만 하라고 알립니다.

| 보여 주는 것 | 계산 |
| --- | --- |
| 분산도 | (75% 값 − 25% 값) ÷ 가운데 값. 20% 미만 낮음, 50% 이상 높음 |
| 지역 차이 | 지역 가운데 값 ÷ 전체 가운데 값 − 1. 값이 3개 이상인 지역만 |
| 답변 일치도 | AI 두 곳 이상이 값을 말한 질문 가운데, 가장 높은 값이 가장 낮은 값의 1.2배 안인 질문의 수 |
| 조건 언급률 | 값을 말한 문장 가운데 그 조건을 함께 적은 문장의 수 |

계산은 `src/lib/insights/calculate.ts`, 화면은 `src/components/insights-panel.tsx`, 시험은 `tests/insights.test.ts`입니다.

## 값에서 원문까지

GenRank API의 `/questions/results`는 답변마다 AI 이름, 측정 시각(`measured_at`), 답변 원문, AI가 인용한 사이트(`citations`)를 줍니다. 답변 하나만 여는 주소는 주지 않습니다. 그래서 값마다 **질문의 GenRank 원문 페이지 + AI 이름 + 측정한 날 + 값이 적힌 문장**을 함께 두어 원문에서 찾아볼 수 있게 했습니다. 주소는 지어내지 않습니다. 질문을 알 수 없으면 "출처 미확인"이라고 적습니다.

- 값을 뽑을 때 출처를 함께 남깁니다: `src/lib/answers/extract.ts`, `src/lib/quotes/sources.ts`, 화면 `src/components/source-list.tsx`.
- 저장해 둔 2026-12-20 주 자료에는 측정 시각과 인용 사이트가 없어 "12월 20일 주 측정"으로 적습니다. 그 뒤의 주는 실제 측정한 날과 인용 사이트가 나옵니다.

## 다시 여는 이유

견적은 며칠 들고 있다가 올리는데 값은 매주 바뀝니다. 같은 금액인데 지난 측정 주에는 승인, 이번 주에는 반려인 견적이 있으면 첫 화면에 **도장 두 개를 나란히** 보여 줍니다. 저장한 내 견적도 맨 위에서 다시 찍고, 저장할 때의 확인할 것과 출처를 함께 남깁니다.

## 이 서비스에서 찾은 사실: 도시만 다르고 값은 같은 "우리 지역 시세"

AI에게 부산, 광주, 수원의 이사 업체를 따로 물었더니, 구글 AI 개요는 세 도시 모두 5톤 포장이사를 **100만~170만 원**이라고 답했습니다(측정 주 2026-12-27, 출처: GenRank.com). 순위 화면에는 나오지 않고, 답변 원문의 금액을 도시끼리 견줘야 보입니다.

- 그래서 "AI가 우리 지역 시세라고 했다"만으로는 결재 근거가 약합니다. 화면에는 업체에 "우리 지역 작업 기준인가요?"라고 묻는 문장이 함께 나옵니다.
- 같은 AI가, 같은 견적에, "얼마~얼마"의 양 끝까지 똑같이 말한 경우만 셉니다. 한 값짜리는 우연히 겹치기 쉬워 뺍니다. 매주 새 답변으로 다시 셉니다: `src/lib/quotes/same.ts`, `src/components/same-finding.tsx`, `tests/same.test.ts`.
- 원문: [부산 질문](https://www.genrank.com/ko-kr/q/services-logistics-moving--busan) · [광주 질문](https://www.genrank.com/ko-kr/q/services-logistics-moving--gwangju) · [수원 질문](https://www.genrank.com/ko-kr/q/services-logistics-moving--gg-suwon)

## 페이지마다 제목, 설명, 공유 그림이 따로 있습니다

| 주소 | `<title>` | `og:image` |
| --- | --- | --- |
| `/` | 반려방지, 이 견적 계약해도 괜찮을까? | `/api/og?q=move-in-cleaning&r=busan&p=480000&n=30` |
| `/q/bookkeeping` | 개인사업자 기장료, 얼마면 결재가 통과될까 | `/api/og?q=bookkeeping` |
| `/q/move-in-cleaning/busan` | 부산 입주·이사 청소 비용, 얼마면 결재가 통과될까 | `/api/og?q=move-in-cleaning&r=busan` |
| `/c/pest-control/daegu` | 대구 방역·해충방제 업체, 누구로 올려야 결재가 통과될까 | 그 지역의 업체 수를 그린 그림 |
| `/b/세스코` | 세스코, 우리 지역에서 결재 올려도 될까 | 근거가 충분한 지역 수를 그린 그림 |

```tsx
// src/app/q/[item]/page.tsx: 견적마다 그 주의 값으로 제목, 설명, 그림을 만든다
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const head = await quoteHead((await params).item, "", {});
  const { title, description, path, image } = head;
  const images = [{ url: image, width: 1200, height: 630, alt: title }];
  return { title, description, alternates: { canonical: path }, openGraph: { title, description, url: path, images }, twitter: { images } };
}
```

열세 페이지의 전체 표는 아래 「페이지별 검색·공유 메타데이터」에 있고, `e2e/head.spec.ts`가 페이지마다 서로 다른지, 그림이 열리는지 확인합니다. 위 코드는 없는 주소를 처리하는 줄과 사이트 이름 같은 고정값을 줄인 것입니다.

## 디자인: 결재판, 견적 종이, 빨간펜, 인주 도장

화면의 재료는 총무 담당자의 책상에서 가져왔습니다. 보라색이나 파란색 그라데이션, 이모지 아이콘, 한쪽에 색 띠를 두른 카드, 숫자 상자 격자, 유리 효과는 쓰지 않습니다. 회사 서류처럼 흰 종이와 가는 괘선으로 나누고, 빨강은 부장님이 적은 것에만 씁니다.

```css
/* src/app/globals.css */
--color-folder: #1f4a3d;  /* 비닐 결재판 */   --color-seal: #c81e2c;  /* 빨간펜과 인주 */
--font-serif: "Nanum Myeongjo";  /* 서류 제목 */  --font-pen: "Nanum Pen Script";  /* 부장님 손글씨 */
.letter   { background: repeating-linear-gradient(transparent 0 calc(2.25rem - 1px), #e3e7ec calc(2.25rem - 1px) 2.25rem) 0 0.25rem, #fffef9; }  /* 글줄에 맞춘 괘선 */
.pen-ring { border: 2.5px solid var(--color-seal); border-radius: 48% 52% 55% 45% / 58% 46% 54% 42%; }  /* 손으로 두른 동그라미 */
.pen-line { text-decoration: underline wavy var(--color-seal) 2px; text-underline-offset: 5px; }
```

| 휴대폰 화면 | 옆으로 넘침 | 스크롤 없이 보이는 것 | 큰 버튼 | 본문 | 가장 낮은 명암비 |
| --- | --- | --- | --- | --- | --- |
| 360×740 | 0px | 입력창, [빨간펜 받기], [예시 보기] (700px까지) | 52px | 16px | 5.7:1 |
| 390×844 | 0px | 같음 (645px까지), 예시 보고서의 제목 | 52px | 16px | 5.7:1 |
| 430×932 | 0px | 같음 (645px까지), 예시 문자 | 52px | 16px | 5.7:1 |

## 빈 결과, 느린 응답, 오류를 알리는 실제 코드

```tsx
// src/components/state-notice.tsx: 자료를 받는 모든 화면이 함께 쓰는 안내
const TEXT = {
  offline: ["인터넷이 끊겨 있습니다", "연결되면 다시 불러오기를 눌러 주세요. …"],
  timeout: ["응답이 너무 늦습니다", "15초를 기다렸지만 답이 오지 않았습니다. …"],
  server:  ["자료를 불러오지 못했습니다", "서버에 문제가 생겼습니다. …"],
  few:     ["이번 주에는 견줄 값이 없습니다", "AI 답변에 나온 값이 3개보다 적어 도장을 찍지 않습니다. …"],
};
{onRetry && <button type="button" onClick={onRetry}>다시 불러오기</button>}

// src/components/quote-desk.tsx: 견적 판정에서 부르는 곳
{!ready  && <StateNotice state={failed ?? "loading"} onRetry={failed ? retry : undefined} />}
{ready && !market && <StateNotice state="few" />}
```

안내 문장과 버튼 모양은 줄여 옮겼습니다. 상황별 문구 전체는 아래 「빈 결과, 느린 응답, 오류 안내」 절에 있습니다.

## 숫자 옆 GenRank.com 링크

| 화면의 자료 | 링크가 가는 페이지 | 코드 |
| --- | --- | --- |
| 견적 값, 답변 문장, 전화번호 | 질문 `https://www.genrank.com/ko-kr/q/{질문}` | `genrankAsked()`, `genrankQuestion()` |
| 시세판, 값의 오르내림 | 카테고리 `https://www.genrank.com/ko-kr/c/{업종}` | `genrankCategory()` |
| 업체 순위와 언급 횟수 | 브랜드 `https://www.genrank.com/ko-kr/e/{업체}` | `genrankBrand()` |

모두 `src/lib/links.ts`가 만들고, 첫 HTML에 `<a href>`로 들어 있습니다. 링크마다 "부산 질문의 GenRank 원문"처럼 어디로 가는지 적고, 자료 상자마다 측정 주와 `출처: GenRank.com`을 적습니다.

## 실행 방법

Node.js 22.18 이상이 필요합니다. 환경변수는 `GENRANK_API_KEY`(비워 두면 저장된 스냅샷으로 동작), `KAKAO_REST_API_KEY`(선택) 두 개이며 값은 저장소에 없습니다(`.env.example` 참고).

```bash
npm install
cp .env.example .env.local   # GENRANK_API_KEY를 채웁니다
npm run dev                  # 개발 서버
npm run build && npm start   # 프로덕션 빌드·실행
npm test                     # 단위 테스트 (Vitest, tests/*.test.ts)
npm run build && npm run test:flow   # E2E 테스트 (Playwright, e2e/*.spec.ts, 키 없이 저장본으로 돎)
npm run lint && npm run typecheck    # 코드·타입 검사
```

그 밖에 `node scripts/phone-check.mjs`(휴대폰 배치 측정), `npm run snapshot`(저장본 생성, `GENRANK_API_KEY` 필요), `npm run answers`(`/api/prices`에서 `src/data/answers.json` 갱신)가 있고, CI(`.github/workflows/check.yml`)는 lint → typecheck → test → build → test:flow 순서로 돕니다.

## 호출하는 GenRank.com API 경로

모두 `https://www.genrank.com/api/v2` 아래 경로로 **GET** 요청을 서버에서만 보냅니다(`Authorization: Bearer $GENRANK_API_KEY`, `language=ko`). 클라이언트는 `src/lib/genrank/client.ts`의 `genrank()`, 호출부는 `src/lib/genrank/load.ts`입니다.

| HTTP | 경로 | 용도 | 호출 코드 |
| --- | --- | --- | --- |
| GET | `/runs?scope=national`, `/runs?scope=regional` | 새 측정 주가 나왔는지 확인 | `src/lib/genrank/load.ts` `currentWeek()` |
| GET | `/categories/{key}/history?weeks=4&top=20` | 최근 4주 순위 변동 | `src/lib/genrank/load.ts` `liveEdition()` |
| GET | `/categories/{key}/matrix?limit=20` | AI별 업체 언급 횟수 | `src/lib/genrank/load.ts` `liveEdition()` |
| GET | `/questions/results?slugs=…` | AI 답변 원문(`response_text`)에서 금액·전화번호 추출, 측정 시각(`measured_at`)과 인용 사이트(`citations`)를 출처로 보존, 지역 언급 횟수 | `src/lib/genrank/load.ts` `liveEdition()`, `liveNational()` |
| GET | `/categories/{key}/graph?nodes=20&domains=30` | 업체별 인용 출처 | `src/lib/genrank/load.ts` `liveSources()` |
| GET | `/regions`, `/entities/{id}` | 저장본(`src/data/*.json`) 생성 때만 | `scripts/snapshot.ts` `get()` |

## 첫 HTML에 본문과 메타태그가 다 들어 있습니다

자바스크립트를 실행하지 않고 받은 첫 HTML에 제목, 본문, GenRank.com 원문 링크, 측정 주가 모두 보입니다. `<title>`, `meta description`, `og:image`는 `<head>` 안에 있습니다. 직접 확인하려면:

```bash
curl -s https://banryeo-bangji.vercel.app/q/bookkeeping | sed 's/<script.*<\/script>//g; s/<[^>]*>/ /g' | head -c 3000
```

- **어떻게:** 자료를 보여 주는 페이지마다 `export const ensureStatic = "navigation"`과 `generateStaticParams`를 두어 완성된 HTML을 미리 만듭니다(1,100여 개 주소). 미리 만들지 않은 업체 주소도 첫 방문에서 다 그린 뒤에 보냅니다.
- **갱신:** 배포할 때는 저장해 둔 실제 응답으로 HTML을 만들고, 첫 방문 뒤 서버가 뒤에서 이번 주 자료로 다시 그립니다(`src/lib/genrank/load.ts`의 `thisWeek()`). 자료를 받지 못해도 빈 화면이 되지 않습니다.
- **주소에 값이 붙은 화면:** 받은 금액(`?p=`), 결재 요청(`?ask=1`), 도장(`?sign=`), 도전장(`?a=`)은 `next.config.ts`의 `rewrites`가 `src/app/shared/`로 보내 요청마다 그립니다.
- **시험:** `e2e/head.spec.ts`가 열세 페이지를 자바스크립트를 끈 브라우저로 열어 본문을 읽고, 메타태그가 `<head>` 안에 있는지, 숨겨 둔 조각이 없는지 확인합니다.

## 빈 결과, 느린 응답, 오류 안내

화면이 서버에 묻는 요청은 모두 `src/lib/fetch-json.ts`를 거칩니다(15초 한도, `failureOf()`가 `offline`·`timeout`·`server`로 나눔). 서버가 GenRank.com을 부를 때는 `src/lib/genrank/client.ts`가 8초 한도를 겁니다. 자료를 받아 오는 모든 화면은 `src/components/state-notice.tsx`의 `StateNotice` 하나를 함께 쓰고, 아래 문구를 그대로 띄웁니다. **[다시 불러오기]** 버튼(`min-h-11`, 높이 44px)은 `onRetry`가 넘어온 경우(인터넷 끊김·15초 초과·서버 오류)에만 나옵니다.

| 상황 | 화면에 나오는 문구 (제목 / 본문) | 기준·코드 | 나오는 화면 |
| --- | --- | --- | --- |
| **느린 응답**: 응답을 기다리는 중 3초가 지나면 | "AI 답변에서 값을 찾는 중입니다" / "평소보다 늦어지고 있습니다. GenRank가 8초 안에 답하지 않으면 저장해 둔 자료로 보여 드립니다." | `state-notice.tsx` `loading`, `src/app/globals.css` `--animate-late: late 1ms 3s both` | 견적 판정, 업체 고르기 |
| **느린 응답**: 15초 초과 | "응답이 너무 늦습니다" / "15초를 기다렸지만 답이 오지 않았습니다. 잠시 뒤 다시 불러와 주세요." + [다시 불러오기] | `fetch-json.ts` `TIMEOUT_MS = 15_000`, `TimeoutError` → `timeout` | 견적 판정, 비교견적함, 계약 달력, 저장한 기안, 업체 고르기, 카카오맵 대조 |
| **오류**: 인터넷 끊김 | "인터넷이 끊겨 있습니다" / "연결되면 다시 불러오기를 눌러 주세요. 적어 둔 내용은 그대로 남아 있습니다." + [다시 불러오기] | `failureOf()`: `navigator.onLine === false` → `offline` | 위와 같음 |
| **오류**: 서버 오류 | "자료를 불러오지 못했습니다" / "서버에 문제가 생겼습니다. 잠시 뒤 다시 불러와 주세요." + [다시 불러오기] | 2xx가 아닌 응답(`HttpError`)이거나 이유를 못 가림 → `server` | 위와 같음 |
| **빈 결과**: AI 답변의 값이 3개보다 적음 | "이번 주에는 견줄 값이 없습니다" / "AI 답변에 나온 값이 3개보다 적어 도장을 찍지 않습니다. 업체 두 곳 이상에서 견적을 받아 비교하세요." | `StateNotice state="few"` | 견적 판정, 비교견적함 |
| **빈 결과**: AI 절반 이상이 말한 업체가 없음 | "AI 절반 이상이 말한 업체가 없습니다" / "이 지역은 AI 답변만으로 선정 근거를 대기 어렵습니다. 아래의 근거가 부족한 업체를 보거나 견적을 직접 받아 비교하세요." | `StateNotice state="noVendors"` | 지역별 업체 (`src/app/c/[category]/[region]/page.tsx`) |
| **빈 결과**: AI 답변에 전화번호가 없음 | "AI 답변에서 전화번호를 찾지 못했습니다" / "이번 주에 번호를 적은 AI가 없습니다. 업체 홈페이지나 지도에서 번호를 확인하세요." | `StateNotice state="noPhones"` | 지역별 업체, 업체 판정 (`src/components/phones.tsx`) |
| **빈 결과**: 이번 주 답변에 없는 업체 | "이번 주 답변에는 이 업체가 없습니다" | `src/app/c/[category]/[region]/[vendor]/page.tsx` (`unknown_vendor`) | 업체 판정 |
| **문자를 읽지 못함**: 종류·금액이 없음 | "무슨 견적인지 읽지 못했습니다" / "위에서 견적 종류를 골라 주세요. 청소, 이사(1톤, 5톤), 방역, 에어컨 설치, 인테리어, 케이터링, 기장료, 노무 상담을 읽을 수 있습니다." · "금액을 찾지 못했습니다" / "문자에 “48만 원”이나 “480,000원”처럼 적힌 금액이 있는지 보고, 없으면 위에 직접 적어 주세요." | `StateNotice state="noItem"` · `"noMoney"` | 견적 판정 (`src/components/quote-desk.tsx`) |
| **GenRank.com이 답하지 않을 때**: 8초 초과·한도 초과(429)·인증 거절(401/403)·5xx | "자료 조회 한도에 걸려 저장해 둔 12월 20일 주 자료로 보여 드립니다. 숫자는 그 주의 실제 GenRank 응답입니다." (앞말은 이유에 따라 "실시간 연결이 설정되지 않아"·"실시간 연결이 거절되어"·"자료 조회 한도에 걸려"·"GenRank 응답이 늦어"·"GenRank에 연결되지 않아"·"새 측정 주를 집계하는 중이라") | `src/lib/genrank/client.ts` `TIMEOUT_MS = 8_000`, `src/components/data-notice.tsx` `REASON` | 자료가 있는 모든 페이지 (첫 화면, 견적·업종·지역·업체·질문, 우리 회사 기안 점검) |
| **서버가 그리는 중 느릴 때**: 3초가 지나면 | "GenRank 응답이 늦어지고 있습니다. 8초 안에 오지 않으면 저장해 둔 자료로 보여 드립니다." | `src/components/paper.tsx` `Loading` (`animate-late`) | 주소에 값이 붙은 화면만 (`src/app/shared/`: 받은 금액, 결재 요청, 도장). 나머지 페이지는 완성된 HTML을 바로 보내 이 문구가 나오지 않습니다 |

| 인터넷이 끊겼을 때 | GenRank가 답하지 않아 저장본을 쓸 때 | 문자를 읽지 못했을 때 |
| --- | --- | --- |
| ![인터넷이 끊겨 있습니다, 다시 불러오기](docs/phone-offline.png) | ![저장해 둔 12월 20일 주 자료로 보여 드립니다](docs/phone-snapshot.png) | ![무슨 견적인지 읽지 못했습니다, 종류 고르기](docs/phone-unread.png) |

`e2e/states.spec.ts`가 브라우저에서 서버 오류(500 → [다시 불러오기] → 판정), 인터넷 끊김, 응답 지연(3초 늦어짐 안내와 15초 초과), 빈 결과("이번 주에는 견줄 값이 없습니다"), 업체 목록·비교견적함의 같은 안내를 확인합니다. `tests/load.test.ts`의 "장애 대응"이 키 없음, 429(한도 초과·`retry-after` 대기), 401, 503, 시간 초과, 깨진 JSON, 목록에 없는 조합 거절을 확인합니다. 둘 다 GitHub Actions(`.github/workflows/check.yml`)에서 돕니다.

## 첫 화면과 사용 흐름

첫 화면(`/`, `src/app/page.tsx`)에는 견적을 넣는 데 필요한 것만 둡니다. 위에서부터 제목과 한 줄 설명 → 견적 넣기(`src/components/quote-desk.tsx`: 열자마자 보이는 견적 문자 입력창과 **[빨간펜 받기]**, 그 아래 **[예시 보기]**) → 예시 견적의 검토 보고서(`src/components/example-verdict.tsx`, `src/components/review-report.tsx`. 내 견적을 넣으면 이 자리가 내 결과로 바뀜) → 「이번 주 시세 변동」(`src/components/week-change.tsx`) → 도시만 다르고 값은 같은 시세(`src/components/same-finding.tsx`) → 비교견적함(`src/components/quote-box.tsx`) → 다른 할 일 순서입니다. 저장한 견적이나 계약이 있으면 입력창 위에 "지난번과 달라진 것"(`src/components/since.tsx`)이 뜹니다. 나머지는 저마다 자기 페이지에 있습니다: 시세판과 순위 `/week`, 답변 원문에서 찾은 사실 `/facts`, 가격 격차 `/expose`, 업체 점검 `/check`, 부장 체험 `/boss`.

1. 열자마자 견적 문자를 붙여 넣는 칸과 **[빨간펜 받기]** 버튼이 먼저 보입니다. 문자를 붙여 넣고 [빨간펜 받기]를 누르면 AI 답변에 나온 값과 견주어 빨간펜과 도장을 찍습니다. **[금액만 적기]** 탭에서는 지역·견적 종류·금액만 직접 적고, **[고치기]**로 읽힌 값을 고칠 수도 있습니다. 문자는 브라우저 안에서만 읽고 서버로 보내지 않습니다(`src/lib/quotes/letter.ts`).
2. 아직 받은 견적이 없으면 입력창 아래 **[예시 보기]**를 누릅니다. "부산 30평 입주청소 총 48만원 …" 예시 문자가 빨간펜과 도장까지 찍힌 채로 열리고, **[다른 예시 보기]**를 누르면 5톤 포장이사, 방역, 기장료, 에어컨, 인테리어 예시로 바뀝니다. 예시를 연 뒤에는 **[내가 받은 견적 문자 넣기]**로 입력창을 다시 엽니다.
3. 도장 아래 **「견적 검토 보고서」**의 2. 견적 포렌식에서 물어볼 것을 고르면 업체에 보낼 문자가 완성됩니다. [...으로 조정 문자 복사](비쌀 때) 또는 [조건 묻는 문자 복사], [결재 문서용 복사], [부장님께 보내기], [○월 ○일 재확인, 달력에 넣기]로 이어서 처리합니다. 달력 파일(`/api/calendar`)은 새 값이 나온 뒤 월요일 오전 9시에 알려 줍니다.
4. **「이번 주 시세 변동」**은 이번 주 측정 주와 다음 측정일을 먼저 보여 주고, 지난 측정 주와 견줄 자료가 있으면 달라진 값(변동 폭이 큰 2가지)과 순위가 바뀐 업체를 싣습니다(`src/components/week-change.tsx`). 처음 저장한 2026-12-20 주에는 "지난주와 견줄 값은 아직 없습니다"라고 적습니다. 전체 값과 순위 변경은 `/week`에 있습니다.
5. 비교견적함의 **[예시 세 장으로 미리 보기]**를 누르면 업체 세 곳을 견준 표가 나옵니다(`src/components/quote-box.tsx`).
6. 맨 아래 **「다른 할 일」**의 **[AI 가격 폭로]**로 `/expose`에 들어갑니다(아래 「AI 가격 폭로 `/expose`」 절).

휴대폰 360·390·430px에서는 옆으로 넘침 0px, 스크롤 없이 견적 문자 입력창·[빨간펜 받기]·[예시 보기]까지 보이고, 누르는 곳은 44px 이상, 본문 16px, 가장 낮은 명암비 5.7:1입니다. 768px 태블릿은 한 단, 1280px 컴퓨터는 두 단으로 바뀌고 오른쪽 단에 이번 주 시세 변동과 찾은 사실이 놓입니다. 잰 값은 [docs/phone-check.md](docs/phone-check.md), 재는 코드는 `scripts/phone-check.mjs`에 있습니다.

| 첫 화면: 견적 문자 입력창과 빨간펜 받기 | 보고서의 마지막: 최종 검토 의견 | 이 서비스가 찾은 사실 | 비교견적함 |
| --- | --- | --- | --- |
| ![첫 화면: 견적 문자 입력창, 빨간펜 받기, 예시 견적으로 먼저 보기](docs/phone-home.png) | ![아직 계약하지 마세요, 이유와 남은 확인 항목, 결재 문서용 복사와 부장님께 보내기](docs/phone-opinion.png) | ![AI가 말한 값 219개 중 부가세를 밝힌 값은 7개, 모두 별도](docs/phone-vat.png) | ![업체 세 곳의 견적을 단가 순서로 놓고 승인, 보류, 반려를 찍음](docs/phone-box.png) |

**AI가 알려 준 견적 값 219개 가운데 부가세를 밝힌 것은 7개뿐이고, 7개 모두 "별도"였습니다.** 그래서 금액만 견주지 않고, 문자에 적힌 "부가세 별도", "선금", "당일 추가", "현금가"마다 표준약관, 법령, 판례, 피해 통계를 꺼내 옆에 놓습니다. (측정 주 2026-12-20)

## 디자인 시스템과 휴대폰 실측 근거

디자인 값과 실측 근거를 한곳에 모았습니다. 글꼴·색·여백 수치는 `src/app/globals.css`·`src/app/layout.tsx`·`src/app/page.tsx`에서, 측정값은 [docs/phone-check.md](docs/phone-check.md)에서 그대로 옮겼습니다.

### 글꼴 3종 (로컬 번들 — 외부 CDN 없음)

`src/app/layout.tsx`가 npm 패키지의 CSS를 직접 import하므로 글꼴이 빌드에 함께 번들되고, 외부 CDN으로 보내는 요청은 없습니다.

| 쓰임 | 글꼴 | 굵기 | 패키지 · import (`src/app/layout.tsx`) | CSS 변수 (`src/app/globals.css`) |
| --- | --- | --- | --- | --- |
| 본문·견적 문자·숫자·버튼 | Pretendard Variable | 가변 | `pretendard` `^1.3.9` · `pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css` | `--font-sans: "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif` |
| 서류 제목·화면 제목·도장 글자 | Nanum Myeongjo (나눔명조) | 800 | `@fontsource/nanum-myeongjo` `^5.3.1` · `@fontsource/nanum-myeongjo/800.css` | `--font-serif: "Nanum Myeongjo", "Apple SD Gothic Neo", serif` |
| 부장님 빨간펜 손글씨 | Nanum Pen Script (나눔손글씨 펜) | 400 | `@fontsource/nanum-pen-script` `^5.3.1` · `@fontsource/nanum-pen-script/400.css` | `--font-pen: "Nanum Pen Script", "Nanum Myeongjo", cursive` |

- `body`는 `font-family: var(--font-sans)`이고, 제목에는 Tailwind `font-serif`(`--font-serif`), 빨간펜 손글씨에는 `font-pen`(`--font-pen`, `src/components/red-pen.tsx`)을 씁니다.
- 공유 그림(`/api/og`, `/api/card`, `/api/boss`)은 `src/lib/card-fonts.ts`가 저장소 안 `assets/fonts/Pretendard-Medium.otf`·`assets/fonts/Pretendard-Bold.otf`를 읽어 Pretendard 500·700으로 그립니다.

### 색 토큰과 명암비

`src/app/globals.css`의 `@theme`에 정의한 색 토큰입니다.

| 토큰 | HEX | 쓰임 |
| --- | --- | --- |
| `--color-desk` | `#e9ecf0` | 책상 바탕(`body` 배경) |
| `--color-paper` | `#ffffff` | 흰 종이 |
| `--color-ink` | `#191f28` | 본문 글자 |
| `--color-sub` | `#4e5968` | 보조 글자 |
| `--color-line` | `#c9ced6` | 선·괘선 |
| `--color-wash` | `#f3f5f7` | 옅은 회색 바탕 |
| `--color-seal` | `#c81e2c` | 도장 빨강·빨간펜 |
| `--color-pass` | `#1553b7` | 통과 파랑·포커스 링 |
| `--color-fix` | `#8a5200` | 보완 갈색 |
| `--color-folder` | `#1f4a3d` | 비닐 결재판 초록 |
| `.letter` 바탕 | `#fffef9` | 견적 문자 종이 |

색은 결재판 초록 `#1f4a3d`, 도장 빨강 `#c81e2c`, 글자 `#191f28`, 종이 `#fffef9`입니다.

| 글자와 바탕 | 명암비 (WCAG AA는 4.5:1 이상) |
| --- | --- |
| 본문 글자, 흰 종이 | 16.6:1 |
| 보조 글자, 회색 바탕 | 6.0:1 |
| 도장 빨강, 흰 종이 | 5.7:1 |
| 통과 파랑, 흰 종이 | 7.1:1 |
| 보완 갈색, 흰 종이 | 6.4:1 |
| 흰 글자, 결재판 초록 | 10.0:1 |

첫 화면에서 실제로 잰 가장 낮은 명암비는 360×740·390×844·430×932 모두 **5.7:1**입니다. `scripts/phone-check.mjs`가 글자 색과 그 글자 뒤의 불투명한 바탕 색을 WCAG 대비 공식으로 계산해 가장 낮은 값을 적습니다.

### 여백·터치·접근성 기준

휴대폰 화면 규격 (360px 폭 기준, `src/app/globals.css`)

| 요소 | 값 |
| --- | --- |
| 화면 제목 | 나눔명조 800, 28px (`src/app/page.tsx` `text-[1.75rem]`) |
| 업체 이름 | 나눔명조 800, 26px부터 |
| 본문 | Pretendard, 16px, 줄 간격 28px |
| 화면 양옆 여백 / 종이 안쪽 여백 | 16px / 16px |
| 누르는 곳 | 높이 44px 이상, 승인과 반려는 56px 이상 |

- 양옆 여백: `header`·`main`·`footer` 모두 `px-4`(16px)와 `max-w-5xl`(`src/app/layout.tsx`), 종이 안쪽은 `src/components/quote-desk.tsx` `px-4 pb-5 pt-4 sm:px-5`(16px)입니다.
- 줄바꿈: `body { word-break: keep-all; overflow-wrap: anywhere; }` — 한국어 단어 중간에서 줄이 끊기지 않게 합니다.
- 포커스 링: `:focus-visible { outline: 3px solid var(--color-pass); outline-offset: 2px; }` = `3px solid #1553b7`.
- 누르는 곳: 버튼·링크는 `min-h-11`(2.75rem = 44px) 이상, 승인·반려 도장 버튼은 `min-h-14`(3.5rem = 56px)입니다(`src/components/approval.tsx`).
- 옆 넘침: `main { overflow-x: clip; }` — 도장이 찍히는 순간 커지는 크기가 화면을 넓히지 않습니다.
- 움직임 줄이기: `@media (prefers-reduced-motion: reduce)`에서 모든 요소와 `::before`·`::after`의 `animation-duration`·`transition-duration`을 `1ms !important`로 줄여 도장 애니메이션을 끕니다.

### 휴대폰·태블릿·데스크톱 실측 (`docs/phone-check.md`)

`scripts/phone-check.mjs`가 Chromium으로 실제 페이지를 열어 잰 값이고, 손으로 고치지 않습니다. 아래 표는 [docs/phone-check.md](docs/phone-check.md)의 값을 그대로 옮겼습니다.

**휴대폰 세 크기의 첫 화면**

| 화면 | 옆으로 넘침 | 견적 문자 입력창이 끝나는 곳 | [빨간펜 받기]가 끝나는 곳 | [예시 보기]가 끝나는 곳 | 스크롤 없이 보임 | 버튼 높이 | 본문 글자 | 가장 낮은 명암비 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 360×740 | 0px | 496px | 556px | 700px | 예시 보기까지 | 52px | 16px | 5.7:1 |
| 390×844 | 0px | 461px | 521px | 645px | 예시 보기까지 | 52px | 16px | 5.7:1 |
| 430×932 | 0px | 461px | 521px | 645px | 예시 보기까지 | 52px | 16px | 5.7:1 |

**첫 화면을 위에서부터 (390×844)**

| 무엇 | 위에서 | 높이 | 폭 | 글자 | 스크롤 없이 |
| --- | --- | --- | --- | --- | --- |
| 제목 | 60px | 35px | 358px | Nanum Myeongjo 28px 800 | 보임 |
| 한 줄 설명 | 101px | 48px | 358px | Pretendard Variable 16px 400 | 보임 |
| 넣는 방법 고르기 | 205px | 52px | 310px | Pretendard Variable 16px 400 | 보임 |
| 견적 문자 입력창 | 269px | 192px | 310px | Pretendard Variable 16px 400 | 보임 |
| 빨간펜 받기 | 469px | 52px | 310px | Pretendard Variable 18px 700 | 보임 |
| 예시 견적으로 먼저 보기 | 589px | 56px | 310px | Pretendard Variable 14px 400 | 보임 |
| 예시 견적의 판정(상자) | 701px | 5326px | 358px | Pretendard Variable 16px 400 | 보임 |
| 견적 포렌식(상자) | 1684px | 1786px | 326px | Pretendard Variable 16px 400 | 아래 |
| 데이터 인사이트(상자) | 3494px | 1196px | 326px | Pretendard Variable 16px 400 | 아래 |
| 출처와 근거(상자) | 4714px | 939px | 326px | Pretendard Variable 16px 400 | 아래 |
| 도시만 바꿔 물은 값(상자) | 6398px | 1083px | 358px | Pretendard Variable 16px 400 | 아래 |
| 이번 주 시세 변동(상자) | 6055px | 315px | 358px | Pretendard Variable 16px 400 | 아래 |
| 비교견적함 | 7509px | 264px | 358px | Pretendard Variable 16px 400 | 아래 |
| 다른 할 일 | 7801px | 360px | 358px | Pretendard Variable 16px 400 | 아래 |

**화면 폭 여섯, 페이지 일곱** — 320·360·390·430·768·1280px 폭에서 일곱 페이지를 42번 잰 결과입니다. 문장 속 링크는 글줄 높이를 따르므로 누르는 곳에서 뺐습니다.

| 페이지 | 잰 화면 폭 | 옆으로 넘침 | 누르는 곳 | 44px보다 낮은 곳 | 가장 작은 글자 |
| --- | --- | --- | --- | --- | --- |
| `/` | 320·360·390·430·768·1280px | 없음 | 57곳(1280px 56곳) | 0곳 | 14px |
| `/week` | 320·360·390·430·768·1280px | 없음 | 32곳 | 0곳 | 14px |
| `/facts` | 320·360·390·430·768·1280px | 없음 | 98곳 | 0곳 | 12px |
| `/q/move-in-cleaning/busan?p=480000&n=30` | 320·360·390·430·768·1280px | 없음 | 56곳(1280px 55곳) | 0곳 | 14px |
| `/c/pest-control/daegu` | 320·360·390·430·768·1280px | 없음 | 47곳 | 0곳 | 14px |
| `/check` | 320·360·390·430·768·1280px | 없음 | 14곳 | 0곳 | 14px |
| `/c/pest-control/busan/세스코/reply` | 320·360·390·430·768·1280px | 없음 | 1곳 | 0곳 | 14px |

42번 모두 옆으로 넘침은 `없음`, 44px보다 낮은 곳은 0곳이었습니다.

재현: `npm run build && npm start`로 서버를 띄운 뒤 `node scripts/phone-check.mjs`(기본 주소 `http://localhost:3000`, playwright가 없으면 `npx -y -p playwright node scripts/phone-check.mjs`). 결과는 `docs/phone-check.md`에 다시 씁니다.

화면 캡처는 `docs/phone-*.png` 23장, `docs/tablet-home.png` 1장, `docs/desktop-home.png` 1장이 저장소에 있고, 아래 디자인·오류 안내·답 쓰기 절의 그림이 그 캡처입니다.

## 페이지별 검색·공유 메타데이터

`src/app` 아래 `page.tsx`가 모두 자기 파일 안에서 `generateMetadata`(숫자가 바뀌는 페이지) 또는 `export const metadata`(고정 페이지)로 메타데이터를 직접 적습니다. 공통으로 `title`, `description`, `alternates: { canonical }`, `openGraph: { title, description, url, images, siteName: "반려방지", locale: "ko_KR", type: "website" }`, `twitter: { card: "summary_large_image", title, description, images }`를 두고, `images`는 `[{ url: <아래 og:image>, width: 1200, height: 630, alt: <title> }]`입니다. 첫 HTML의 `<head>` 안에 들어갑니다. 예시 값은 저장본(측정 주 2026-12-20) 기준입니다.

| 경로 (예) | 파일 | `title` · `description` · `canonical` | 공유 그림 (`og:image`) | 검색 노출 (`robots`) |
| --- | --- | --- | --- | --- |
| `/` | `src/app/page.tsx` | **title** `반려방지, 이 견적 계약해도 괜찮을까?` (`title: { absolute: title }`이라 "반려방지" 꼬리표 없음)<br>**description** 업체가 보낸 견적 문자를 붙여 넣으면 숨은 비용과 빠진 조건을 찾고, 가격을 AI 6곳의 답변과 견줘 원문까지 붙인 검토 보고서를 만듭니다.<br>**canonical** `/` | `/api/og?q=move-in-cleaning&r=busan&p=480000&n=30` (첫 화면 예시 견적의 판정) | 허용 (`robots` 없음) |
| `/expose` | `src/app/expose/page.tsx` | **title** `AI 가격 폭로: 같은 질문에 AI ${ex.ais}곳이 부른 값, 어디까지 다를까?` → `AI 가격 폭로: 같은 질문에 AI 6곳이 부른 값, 어디까지 다를까?` (기본 꼬리표 `\| 반려방지`)<br>**description** `같은 질문에 AI ${ex.ais}곳이 말한 견적 값의 최대 격차, 같은 AI가 같은 업체에 서로 다른 번호를 준 곳 ${ex.mismatches.length}곳, ‘~부터’ 하한가 비율을 원문 문장과 함께 공개합니다. 출처: GenRank.com` → `… 12곳 …`<br>**canonical** `/expose` | `/api/og?expose=1` (1200×630 공유 카드, `src/app/api/og/route.tsx`의 `ExposeCard`) | 허용 (`robots` 없음) |
| `/week` | `src/app/week/page.tsx` | **title** `이번 주 견적 시세와 순위가 바뀐 업체`<br>**canonical** `/week` | `/api/og?page=week` | 허용 |
| `/facts` | `src/app/facts/page.tsx` | **title** `AI 답변 원문에서 찾은 사실 여섯 가지`<br>**canonical** `/facts` | `/api/og?page=facts` | 허용 |
| `/boss` | `src/app/boss/page.tsx` | **title** `부장 체험: 이 기안, 승인할까 반려할까?`<br>**canonical** `/boss` | `/api/og?page=boss`. 도전장(`?s=&a=&w=`)이면 제목 `나는 ‘…’, 기안 5건 중 …건`, 그림 `/api/boss?s=…&a=…&w=…&size=og` (`src/app/shared/boss/page.tsx`) | 허용 |
| `/check` | `src/app/check/page.tsx` | **title** `우리 회사 기안 점검`<br>**description** 청소, 이사, 방역 업체를 고르면 결재 때 막힐 네 가지 질문과 선정 사유서를 바로 받습니다.<br>**canonical** `/check` | `/api/og?check=1` | 허용 (`robots` 없음) |
| `/b/세스코` (`/b/[slug]`) | `src/app/b/[slug]/page.tsx` | **title** `${b.name}, 우리 지역에서 결재 올려도 될까` → `세스코, 우리 지역에서 결재 올려도 될까`<br>**description** `지역 질문 ${b.rows.length}개 중 ${b.passes.length}개에서 AI 절반 이상이 ${b.name} 이름을 말했습니다. 지역별 근거를 확인하세요. 출처: GenRank.com` → 지역 질문 7개 중 3개에서 AI 절반 이상이 세스코 이름을 말했습니다. …<br>**canonical** `brandPath(b)` → `/b/세스코` | `/api/og?b=세스코` (`new URLSearchParams({ b: vendorKey(b) })`) | 허용. 없는 업체면 `title: "이번 주 답변에 없는 업체입니다"`만 반환 |
| `/c/pest-control` (`/c/[category]`) | `src/app/c/[category]/page.tsx` | **title** `${c.label} 업체 선정, 지역마다 누구로 올려야 할까` → `방역·해충방제 업체 선정, 지역마다 누구로 올려야 할까`<br>**description** `${c.regions의 지역 이름들을 ", "로 이음}에서 AI가 실제로 말하는 ${c.label} 업체와 결재 때 막힐 업체를 확인하세요. 출처: GenRank.com` → 부산광역시, 대구광역시, 대전광역시, 울산광역시, 충청남도 천안시, 충청북도 청주시, 전북특별자치도 전주시에서 …<br>**canonical** `categoryPath(c.key)` → `/c/pest-control` | `/api/og?c=services-home-pest-control` | 허용. 없는 업종이면 `title: "없는 업종입니다"`만 반환 |
| `/c/pest-control/daegu` (`/c/[category]/[region]`) | `src/app/c/[category]/[region]/page.tsx` | **title** `${d.place} ${d.c.label} 업체, 누구로 올려야 결재가 통과될까` → `대구 방역·해충방제 업체, 누구로 올려야 결재가 통과될까`<br>**description** `“${d.question}”라고 AI 6곳에 ${d.asked}번 물었습니다. 절반 이상이 말한 업체는 ${d.ready 상위 3곳 이름 또는 "없습니다"}. 출처: GenRank.com` → “대구 방역업체 추천해 줘”라고 AI 6곳에 24번 물었습니다. 절반 이상이 말한 업체는 버그닥터스, 쏘케어, 싹잡아방역. 출처: GenRank.com<br>**canonical** `questionPath(d.c.key, d.region)` → `/c/pest-control/daegu` | `/api/og?c=services-home-pest-control&r=daegu` | 허용. 없는 지역이면 `title: "없는 지역입니다"`만 반환 |
| `/c/pest-control/busan/세스코` (`/c/[category]/[region]/[vendor]`) | `src/app/c/[category]/[region]/[vendor]/page.tsx` | **title** `${지역} ${업종} 업체 ${이름}, 결재 올려도 될까? 사전 점검 ${OUTCOME_LABEL[v.outcome]}` → `부산광역시 방역·해충방제 업체 세스코, 결재 올려도 될까? 사전 점검 승인` (`?ask=1`이면 `결재 부탁드립니다: …`, `?sign=approve`·`?sign=reject-…`이면 `부장님이 승인·반려했습니다: …`)<br>**description** 검사 네 가지의 `${c.question} ${c.value}`를 `" / "`로 이어 `. 출처: GenRank.com`을 붙임 → `이번 주 1위, 변동 없음 / AI 6곳 중 6곳 / AI 6곳 중 3곳 / 출처 30곳. 출처: GenRank.com` (`?ask=1`이고 서명 전이면 `근거 네 가지를 보고 승인이나 반려 도장을 찍어 주세요. 가입은 필요 없습니다. 출처: GenRank.com`)<br>**canonical** `resultPath(...)` → `/c/pest-control/busan/%EC%84%B8%EC%8A%A4%EC%BD%94` | `/api/card?c=services-home-pest-control&r=busan&v=bd80c97a-ef1b-4ffd-b819-07d9675c5983&w=2026-12-20&size=og` | 허용 (`robots` 없음). `getVerdict` 결과가 `ok`가 아니면 `title: "기안을 찾지 못했습니다"`, `robots: { index: false }` |
| `/c/pest-control/busan/세스코/reply` (`…/reply`) | `src/app/c/[category]/[region]/[vendor]/reply/page.tsx` | **title** `${v.region.label} ${v.category.label} 업체 ${v.vendor.name}, 부장님께 드릴 답 쓰기` → `부산광역시 방역·해충방제 업체 세스코, 부장님께 드릴 답 쓰기`<br>**description** `“${v.checks의 질문들}”에 ${v.vendor.name}의 이번 주 근거로 답을 쓰고, 원하는 결정과 기한까지 한 번에 복사합니다. 출처: GenRank.com` → “지난주에도 그랬어?” “다른 AI도 그래?” “우리 지역에서도 알아줘?” “한쪽 글만 보고 하는 말 아냐?”에 세스코의 …<br>**canonical** `replyPath(ref)` → `/c/pest-control/busan/%EC%84%B8%EC%8A%A4%EC%BD%94/reply` | `/api/card?c=services-home-pest-control&r=busan&v=bd80c97a-ef1b-4ffd-b819-07d9675c5983&w=2026-12-20&size=og` (기안 페이지와 같은 판정 그림) | **아님**: `robots: { index: false }`. `ok`가 아니면 `title: "기안을 찾지 못했습니다"`, `robots: { index: false }` |
| `/q/bookkeeping` (`/q/[item]`) | `src/app/q/[item]/page.tsx` | **title** 견적 없으면 `${item.label}, 얼마면 결재가 통과될까` → `개인사업자 기장료, 얼마면 결재가 통과될까`; 금액(`?p=`)이 있으면 `${subject}, 이 견적 통과될까?`, `?ask=1`이면 `결재 부탁드립니다: ${subject}`, 서명하면 `부장님이 승인·반려했습니다: ${subject}`<br>**description** `AI ${m.ais}곳의 답변에 나온 값 ${m.quotes.length}개의 보통 범위는 ${item.per} ${range(m.low, m.high)}입니다. 받은 견적을 적으면 바로 견줘 드립니다. 출처: GenRank.com` → `AI 5곳의 답변에 나온 값 30개의 보통 범위는 월 7만 7,000원~9만 원입니다. …`<br>**canonical** `quotePath(slug, "")` → `/q/bookkeeping` | `/api/og?q=bookkeeping` (금액을 적으면 `&p=…&n=…`, `?ask=1`이면 `&ask=1` 추가) | 허용. 없는 견적 종류이면 `title: "없는 견적 종류입니다"`, `robots: { index: false }` |
| `/q/move-in-cleaning/busan` (`/q/[item]/[region]`) | `src/app/q/[item]/[region]/page.tsx` | **title** `부산 입주·이사 청소 비용, 얼마면 결재가 통과될까` (지역 견적의 같은 규칙)<br>**description** `AI 4곳의 답변에 나온 값 6개의 보통 범위는 평당 1만 2,500원~1만 3,900원입니다. 받은 견적을 적으면 바로 견줘 드립니다. 출처: GenRank.com`<br>**canonical** `quotePath(slug, region)` → `/q/move-in-cleaning/busan` | `/api/og?q=move-in-cleaning&r=busan` | 허용. 없는 견적 종류이면 `title: "없는 견적 종류입니다"`, `robots: { index: false }` |
| `/result` (`?c=&r=&v=`) | `src/app/result/page.tsx` | **title** `기안 이동 중`<br>**description** 예전 공유 주소를 새 결과 주소로 이동합니다.<br>**canonical** 없음(지정하지 않음, 리다이렉트만 함) | 없음(지정하지 않아 `layout.tsx`의 기본 `openGraph`만 상속) | **아님**: `robots: { index: false, follow: false }` (`noindex, nofollow`) |

설명도 페이지마다 다릅니다. `/q/move-in-cleaning/busan`은 "AI 4곳의 답변에 나온 값 6개의 보통 범위는 평당 1만 2,500원~1만 3,900원입니다", `/b/세스코`는 "지역 질문 7개 중 3개에서 AI 절반 이상이 세스코 이름을 말했습니다"로 시작합니다. 그림은 `src/app/api/og/route.tsx`와 `src/app/api/card/route.tsx`가 그 페이지의 숫자로 그리고, 모든 페이지의 `images`에 `width: 1200, height: 630`과 `alt: <title>`이 들어갑니다. `e2e/head.spec.ts`가 열세 페이지를 열어 제목과 설명이 서로 겹치지 않는지, 그림이 실제로 열리는지 확인하고, `e2e/expose.spec.ts`가 `/expose`의 제목·설명·대표 주소·공유 그림을 따로 확인합니다. 답 쓰기 페이지와 `/result`만 `noindex`이고, 나머지는 검색에 싣습니다.

## 다시 여는 이유: 달라진 것만 맨 위에

<img src="docs/phone-since.png" width="240" align="right" alt="첫 화면 맨 위의 지난번과 달라진 것: 가나클린 승인에서 반려, 다라홈케어 그대로 승인">

견적을 저장해 두고, 다음 주 측정 뒤 다시 열어 달라진 것만 봅니다.

1. 판정 아래의 **저장하고 다음 주에 다시 견주기**에서 [넣기]를 누릅니다. 업체 이름은 없어도 됩니다.
2. **월요일 알림을 휴대폰 달력에 넣기**를 누르면 새 값이 나온 뒤 오전 9시 일정(.ics)이 들어갑니다.
3. 다시 열면 첫 화면 맨 위에 바뀐 도장과 보통 범위의 앞뒤 값이 뜹니다. 달라진 것이 없으면 없다고 적습니다.
4. 계약이 끝나기 30일 전부터는 "견적 다시 받을 때"가 같은 자리에 뜹니다.

코드는 `src/lib/changes.ts`, `src/components/since.tsx`, `src/app/api/calendar/route.ts`에 있습니다. 그림의 지난주 값은 화면을 보이려고 넣은 예시입니다.

<br clear="right">

## 흔한 형식과 다른 점

| | 흔한 AI 추천 점검 | 반려방지 |
| --- | --- | --- |
| 넣는 것 | 브랜드나 가게 이름 | 업체에서 방금 받은 견적 문자 |
| 견주는 것 | 언급률, 순위, AI끼리의 차이 | 받은 금액과 AI 답변 속 값, 문자에 적힌 말과 표준약관·법령·판례 |
| 나오는 것 | 점수나 표 | 문자 위의 빨간펜, 도장, 업체에 보낼 문자, 비교견적표 |
| 다음에 이어 하는 일 | 다시 조회 | 금액 조정 부탁, 부장님 결재, 다음 업체 견적과 비교 |

## 1분 안에 써 보기

받아 둔 견적이 없어도 됩니다.

1. 첫 화면 입력창 아래 **[예시 보기]**를 누르면 빨간펜이 그어진 예시 문자가 열립니다. **[다른 예시 보기]**를 누르면 이사, 방역, 기장료, 에어컨, 인테리어 문자로 바뀌고, 문자마다 승인, 보류, 반려가 다르게 나옵니다.
2. 첫 화면의 입력창에 받은 문자를 붙여 넣고 **[빨간펜 받기]**를 누릅니다(예시를 연 뒤에는 **[다른 견적 문자 넣기]**). 도장 아래에서 업체에 보낼 문자를 복사합니다.
3. 비교견적함의 **[예시 세 장으로 미리 보기]**를 누르면 업체 세 곳을 견준 표가 나옵니다.

**문자 앱에서 바로 보내기.** 안드로이드 크롬에서 홈 화면에 설치하면 공유 목록에 반려방지가 생깁니다. 받은 문자를 공유하면 붙여 넣은 것처럼 바로 도장이 찍힙니다. 글은 서비스 워커(`public/sw.js`)가 기기 안에서 주소의 `#` 뒤로 넘기고, 화면이 읽자마자 주소에서 지웁니다. 서비스 워커가 아직 준비되지 않았을 때는 서버(`src/app/share/route.ts`)가 글을 읽지 않고 붙여 넣는 칸만 열어 줍니다.

## 휴대폰 첫 화면의 배치와 색

390×844 휴대폰에서 첫 화면을 위에서부터 잰 배치입니다.

| 위에서 | 보이는 것 | 글자 |
| --- | --- | --- |
| 60px | 제목 (높이 35px) | Nanum Myeongjo 28px 800 |
| 101px | 한 줄 설명 (높이 48px) | Pretendard Variable 16px 400 |
| 205px | 넣는 방법 고르기 (높이 52px) | Pretendard Variable 16px 400 |
| 269px | 견적 문자 입력창 (높이 192px) | Pretendard Variable 16px 400 |
| 469px | 빨간펜 받기 (높이 52px) | Pretendard Variable 18px 700 |
| 589px | 예시 견적으로 먼저 보기 (높이 56px) | Pretendard Variable 14px 400 |
| 701px | 예시 견적의 판정(상자) (높이 5326px) | Pretendard Variable 16px 400 |
| 1684px | 견적 포렌식(상자) (높이 1786px) | Pretendard Variable 16px 400 |
| 3494px | 데이터 인사이트(상자) (높이 1196px) | Pretendard Variable 16px 400 |
| 4714px | 출처와 근거(상자) (높이 939px) | Pretendard Variable 16px 400 |

```css
/* src/app/globals.css: 글줄이 괘선에 맞는 견적 문자 종이와 손으로 두른 동그라미 */
.letter { background: repeating-linear-gradient(transparent 0 calc(2.25rem - 1px), #e3e7ec calc(2.25rem - 1px) 2.25rem) 0 0.25rem, #fffef9; }
.pen-ring { border: 2.5px solid var(--color-seal); border-radius: 48% 52% 55% 45% / 58% 46% 54% 42%; }
.pen-line { text-decoration: underline wavy var(--color-seal) 2px; text-underline-offset: 5px; }
```

## 결재에서 막히는 말 네 가지: AI 답변과 공식 기준을 나란히

견적 문자, AI 답변, 약관과 법령을 함께 놓아야 보이는 사실입니다. AI가 값을 말한 문장 219개에서, 업체 문자에 흔한 말이 몇 번 적혔는지 셌습니다(측정 주 2026-12-20, 출처: GenRank.com).

| 문자에 흔한 말 | AI가 값과 함께 적은 횟수 | 정해진 기준 |
| --- | --- | --- |
| 계약금, 선금 | 219개 중 **0개** | 이사 계약금은 운임의 10% (이사화물 표준약관) |
| 현금영수증, 세금계산서 | 219개 중 **0개** | 의무 발행 업종은 10만 원부터 요청 없이도 발행 (소득세법 시행령) |
| 부가세 별도, 포함 | 219개 중 **7개** | "부가세 별도"가 늘 10%는 아님 (대법원 판결) |
| 추가 비용, 별도 비용 | 219개 중 **16개** | 청소·하수도 피해구제 1,204건 중 292건이 추가 비용 요구 (한국소비자원) |

같은 답변의 다른 문장은 세지 않았습니다. 계산은 `src/lib/quotes/terms.ts`, 화면은 `/facts`의 `src/components/term-finding.tsx`, 시험은 `tests/terms.test.ts`이고 매주 새 답변으로 다시 셉니다.

## AI 답변에 없는 것은 공식 기준으로 채웁니다

값은 GenRank의 AI 답변에서 찾고, 그 값에 딸린 조건은 공식 기준과 맞춥니다. 문자에 그 말이 있을 때만 나오고, 업체에 보낼 문자에도 묻는 말이 들어갑니다. 코드는 `src/lib/quotes/rules.ts`에 있습니다.

| 문자에 적힌 말 | 꺼내는 기준 | 적용하는 견적 | 출처 |
| --- | --- | --- | --- |
| "선금 30%" | 계약금은 운임의 10%. 이 견적에서 얼마인지 계산해 적음 | 이사 | [이사화물 표준약관 제6조](https://www.easylaw.go.kr/CSP/csp2/issueQa/getIssueQaDetail.do?issueqaSeq=243) |
| "현장에서 추가될 수 있어요" | 계약서 금액을 넘겨 받지 못함. 고객 책임으로 바뀌었고 미리 알린 때만 예외 | 이사 | 같은 약관 제8조 |
| "당일 추가될 수 있어요" | 피해구제 1,204건 중 292건(24.3%)이 추가 비용 요구 | 청소 | [한국소비자원, 소비자24](https://www.consumer.go.kr/user/ftc/consumer/cnsmrBBS/740/selectInfoCDMGCSLCDetail.do?infoId=A1081386&cntntsId=00000347) |
| "현금가" | 10만 원 이상은 요청이 없어도 현금영수증 발급 | 이사, 인테리어, 출장 뷔페, 기장, 노무 | [국세청](https://www.nts.go.kr/nts/na/ntt/selectNttInfo.do?nttSn=1356737), 소득세법 시행령 별표 3의3 |
| "부가세 별도" | 간이과세자는 따로 정한 약속이 없으면 10%를 그대로 받지 못함 | 모든 견적 | [대법원 2023다290485 해설](https://www.segye.com/newsView/20240421508663) |

표준약관은 권장 기준이라 계약서가 다르면 달라질 수 있습니다. 법률 상담이 아닙니다.

에어컨 배관처럼 금액이 적힌 추가금은 AI 답변에 나온 값과 견줍니다.

<img src="docs/phone-letter.png" width="240" alt="에어컨 견적: 배관값 25,000원 옆에 보통 1만 3,500원~1만 9,000원이야라고 적음">

## 이 서비스에서만 볼 수 있는 사실

**AI가 알려 준 견적 값 219개 가운데 부가세를 밝힌 것은 7개뿐이고, 7개 모두 "별도"였습니다.** 나머지 212개는 10%가 더 붙는지 알 수 없습니다. 48만 원으로 결재받고 52만 8,000원을 내게 되는 이유입니다. 값이 적힌 문장을 기준으로 셌고, 7개는 `/facts`에서 원문과 함께 읽을 수 있습니다(`src/components/vat-finding.tsx`, `vatOf()`는 `src/lib/quotes/quotes.ts`).

현장에서 값이 늘기도 합니다. 한국소비자원이 받은 청소·하수도 서비스 피해구제 1,204건 가운데 292건(24.3%)이 추가 비용 요구였습니다(2023년~2026년 1분기, [소비자24](https://www.consumer.go.kr/user/ftc/consumer/cnsmrBBS/740/selectInfoCDMGCSLCDetail.do?infoId=A1081386&cntntsId=00000347), [건수를 옮긴 기사](https://www.segye.com/newsView/20260715520510)). 그래서 빨간펜은 "별도"와 "추가될 수 있어요"부터 짚고, 부가세 별도면 더한 금액을 적습니다.

**AI에게 우리 지역 업체를 물으면, 답변 336건 가운데 전화번호와 금액을 둘 다 적은 것은 38건뿐입니다.** AI 6곳 중 3곳은 업체 전화번호를 한 번도 적지 않았고, 173건에는 번호도 금액도 없었습니다. (측정 주 2026-12-20, 업종 8개 × 지역 7곳 × AI 6곳)

| 답변한 AI (각 56건) | 전화번호 | 금액 | 둘 다 |
| --- | --- | --- | --- |
| ChatGPT 계열 | 43 | 20 | 16 |
| 구글 AI 개요 | 22 | 36 | 14 |
| Claude | 18 | 32 | 8 |
| Gemini | 0 | 10 | 0 |
| 네이버 AI 탭 | 0 | 10 | 0 |
| 네이버 AI 브리핑 | 0 | 10 | 0 |

<img src="docs/phone-papers.png" width="300" alt="답변 336건 중 전화번호와 금액을 둘 다 적은 답변은 38건">

순위나 언급 횟수에는 없고, 답변 원문을 하나씩 읽어야 나오는 사실입니다. `/facts`에서 38건을 모두 펼쳐 GenRank.com 원문으로 확인할 수 있습니다. 업체 이름과 이어진 번호만 세고, 답변 글 밖의 지도나 업체 카드는 세지 않습니다. 세는 규칙은 `src/lib/answers/extract.ts`와 `src/lib/papers.ts`에 있습니다.

같은 원문에서 두 가지를 더 찾았습니다.

- AI가 번호를 알려 준 업체 213곳 가운데 두 AI의 번호가 맞은 곳은 6곳뿐입니다.
- 같은 개인사업자 기장료인데 AI 답변 속 금액은 월 3만 원에서 15만 원까지 5배 벌어집니다. 그래서 답변 하나가 아니라 답변 전체의 가운데 절반과 견줍니다.

GenRank 자료로 센 사실은 모두 측정 주마다 다시 계산합니다(`src/lib/board.ts`).

## 비교견적함

회사 결재에는 업체 두세 곳의 견적을 나란히 붙이는 일이 많습니다. 판정한 견적을 저장하면 비교견적함에 쌓입니다.

- 평수나 인원이 달라도 단가로 바꿔 낮은 순서로 놓고, 한 장마다 승인, 보류, 반려를 찍습니다.
- 보통 범위 안에서 가장 낮은 견적을 짚어 주고, 결재 문서에 붙일 비교견적표를 복사해 줍니다. 너무 싼 견적은 빠진 항목을 묻기 전에는 고르지 않습니다.
- 다시 열 때마다 그 주의 값으로 도장을 다시 찍습니다. "승인에서 반려로 바뀌었습니다"처럼 달라진 견적을 짚어 줍니다.

가입은 없고 그 브라우저에만 저장합니다. 코드는 `src/lib/quote-box.ts`와 `src/components/quote-box.tsx`에 있습니다.

## AI 가격 폭로 `/expose`

첫 화면의 「다른 할 일」에서 `/expose`로 들어가면 「AI 가격 폭로」 카드(`src/components/ai-expose.tsx`의 `AiExpose`: 붉은 손글씨 「AI 가격 폭로」와 제목 **「AI 6곳이 부른 견적, 어디까지 다를까?」**)가 있습니다. 같은 질문에 서로 다른 AI가 답한 가장 싼 값과 가장 비싼 값의 차이를 큰 숫자로 보여 주고, 같은 AI가 같은 업체에 다른 번호를 준 곳과 ‘~부터’ 하한가·번호·금액 제공 비율을 숫자 카드로 싣고, **[격차 순위·불일치 목록 전체 보기 →]**로 `/expose`에 들어갑니다.

숫자는 모두 `src/data/answers.json`에서 `src/lib/expose.ts`의 `buildExpose()`가 계산하고, `/expose`와 공유 그림 `/api/og?expose=1`(`src/app/api/og/route.tsx`의 `ExposeCard`)이 같은 `snapshotExpose()` 결과를 씁니다. 아래 값은 머지된 `main`의 `src/data/answers.json`·`src/lib/expose.ts`와 실제 화면에서 확인한 측정 주 2026-12-20 값입니다.

| 카드에 나오는 것 | 값 (측정 주 2026-12-20) | 세는 법 |
| --- | --- | --- |
| 가장 큰 견적 격차 | **10.0배** — 출장·세팅비 1회, 10만 원 ↔ 100만 원 (두 답 모두 다과·핑거푸드 기준) | 같은 항목·지역 질문에서 서로 다른 두 AI의 가장 비싼 값 ÷ 가장 싼 값, 소수 첫째 자리까지 (`findGaps()`). 싼 값은 네이버 AI 탭, 비싼 값은 ChatGPT 계열 |
| 두 번째 격차 | **5.0배** — 해충 방역 1회, 5만 원 ↔ 15만~25만 원(최고값 25만 원), 두 답 모두 원룸 기준 | 같은 계산. 세 번째는 개인사업자 기장료 월 4.4배(2만 원 ↔ 8만 8,000원) |
| 같은 AI가 같은 업체에 다른 번호 | **12곳** | 지역·전국 답변에서 업체 이름과 이어진 번호를 AI별로 모아, 한 AI가 같은 업체에 번호를 2개 이상 말한 곳 (`findNumberMismatches()`). 대표 사례는 무진노무법인 — ChatGPT 계열이 062-400-3330·1588-0620·1588-6546 세 번호를 말했습니다 |
| ‘~부터’ 하한가 | **18.7%** — 견적 12종의 값 219개 중 41개 | “~부터”, “이상”처럼 시작 가격만 적은 값의 몫 (`countFrom()`) |
| 번호와 금액을 둘 다 적은 답변 | **11.3%** — 지역 답변 336건 중 38건 | 지역 답변마다 업체 전화번호·금액이 있는지 (`countSplit()`). 금액만 80건, 번호만 45건, 둘 다 없음 173건 |

이 숫자는 AI 답변 문장에서 반려방지가 뽑은 값이며, 시세나 업체의 품질·가격을 평가하거나 검증한 것이 아닙니다. 출처: GenRank.com. 010으로 시작하는 개인 휴대폰 번호는 화면과 공유 글에 싣지 않습니다(`isMobile()`).

### `/expose` 페이지

`/expose`(`src/app/expose/page.tsx`)는 위 카드의 숫자를 크게 보여 주고, 그 아래에 전체 목록(`src/components/ai-expose.tsx`의 `AiExposeDetails`)을 이어 붙입니다. 제목은 「AI 가격 폭로」입니다.

- **같은 항목·지역 질문에서 AI별 가격 격차**: AI 두 곳 이상이 답한 29묶음 가운데 조건이 맞는 격차 20개를 큰 순서로 싣습니다. 상위 8개를 먼저 보여 주고 나머지 12개는 접어 둡니다. 값마다 어느 AI의 어느 문장인지 원문과 `질문 원문`(GenRank.com) 링크를 붙입니다.
- **격차가 커 보이지만 뺀 후보 16개 — 조건이 달랐습니다**: 한쪽은 다과·핑거푸드, 다른 쪽은 식사·코스처럼 두 문장의 조건(메뉴·면적·요금제·사업자·방식·등급)이 다르면 같은 조건의 격차가 아니므로 뺍니다(`compareConditions()`). 가장 큰 제외 후보는 출장 뷔페·도시락 7.7배(메뉴 조건)와 개인사업자 기장료 7.5배(사업자 조건)입니다. “1만 원대 후반”처럼 어느 값인지 가릴 수 없는 문장과 “A vs B”처럼 두 선택지를 견주는 문장도 값에서 뺍니다.
- **같은 AI가 같은 업체에 다른 번호를 준 곳 12곳**: 업체마다 AI별로 말한 번호를 모두 적습니다. 010 개인 번호는 개수만 적고 번호는 싣지 않습니다.
- **‘얼마부터’ 하한가와 번호·금액 동시 제공**: 18.7%(219개 중 41개)와 지역 답변 336건의 분포 표(번호와 금액 둘 다 38건·금액만 80건·번호만 45건·둘 다 없음 173건)를 싣습니다.
- **공유 그림**: `/api/og?expose=1`이 1200×630 PNG로 같은 숫자를 그리고, `/expose`에서 미리 보고 `banryeo-ai-expose.png`로 내려받습니다. **[한 줄 요약 복사]**는 “출장·세팅비 1회 값이 10만 원↔100만 원, 10.0배 차이났습니다”로 시작하는 요약(12곳·41개(18.7%)·38건(11.3%)·측정 주·`출처: GenRank.com`·`/expose` 주소)을 클립보드에 넣습니다(`src/components/expose-copy.tsx`, `shareText()`).

자료가 새 측정 주로 바뀌면 `npm run answers`가 `src/data/answers.json`을 갱신하고 모든 숫자가 다시 계산됩니다. 계산은 `src/lib/expose.ts`, 단위 테스트는 `tests/expose.test.ts`, 브라우저 확인은 `e2e/expose.spec.ts`에 있습니다.

## 디자인

회사 결재판을 그대로 옮겼습니다. 결재가 걸린 서류만 초록 결재판에 끼우고, 나머지는 테두리 없는 흰 종이로 둡니다.

| 값의 자와 근거 | 이번 주 값 | 전화번호 확인 | 부장님께 온 견적 | 돌아온 결과 |
| --- | --- | --- | --- | --- |
| ![AI가 말한 값을 눈금으로 찍은 자와 받은 견적의 자리](docs/phone-ruler.png) | ![견적 12종의 이번 주 값 목록](docs/phone-board.png) | ![AI가 알려 준 번호와 말한 AI](docs/phone-question.png) | ![승인과 반려 단추](docs/phone-approval.png) | ![반려 도장과 이유](docs/phone-signed.png) |

맨 위 네 장은 390×800, 이 다섯 장은 360×740 휴대폰 화면입니다. 태블릿과 컴퓨터에서는 이렇게 바뀝니다.

| 768px: 한 단, 자가 넓어짐 | 1280px: 두 단, 찾은 사실과 시세 변동이 옆에 붙음 |
| --- | --- |
| ![태블릿 화면](docs/tablet-home.png) | ![컴퓨터 화면](docs/desktop-home.png) |

- 순서: 견적 문자 입력창, (예시를 열면) 받은 문자·빨간펜과 도장, 업체에 보낼 문자, 근거. 휴대폰에서 스크롤 없이 [예시 보기]까지 보입니다.
- 글꼴은 말하는 사람에 따라 다릅니다. 부장님이 손으로 적은 말은 나눔손글씨 펜, 서류 제목은 나눔명조, 업체 문자와 숫자는 Pretendard입니다.
- 빨간펜: 견줄 값이 있는 금액은 손으로 두른 동그라미, 금액이 빠진 말은 물결 밑줄입니다. 적은 말은 글줄 사이에 끼워 휴대폰에서도 원문을 가리지 않습니다.
- 종이: 문자는 줄 간격 36px의 괘선 종이에 놓이고 글줄이 괘선에 맞습니다.
- 색: 빨강은 도장과 막힌 근거, 파랑은 통과한 근거, 초록은 결재판에만 씁니다.
- 크기: 360px 폭을 기준으로 만들었고, 버튼은 44px 이상입니다.

글꼴·색 토큰·명암비·여백·터치 기준과 휴대폰·태블릿·데스크톱 실측 표는 위 [디자인 시스템과 휴대폰 실측 근거](#디자인-시스템과-휴대폰-실측-근거) 절에 모았습니다. 움직임 줄이기를 켠 기기에서는 도장 애니메이션을 끕니다.

## 견적 금액 결재

1. 업체가 보낸 견적 문자를 붙여 넣습니다. 지역, 견적 종류, 규모, 총액을 읽어 냅니다. 잘못 읽었으면 고칠 수 있고, 금액만 직접 적어도 됩니다. 문자는 브라우저 안에서만 읽고 서버로 보내거나 저장하지 않습니다(`src/lib/quotes/letter.ts`). 견적은 12가지입니다: 입주·이사 청소, 포장이사 5톤과 1톤, 해충 방역 1회와 월 관리, 벽걸이와 스탠드 에어컨 설치, 아파트 인테리어, 출장 뷔페, 개인과 법인 기장료, 노무사 방문 상담.
2. AI가 말한 값을 눈금으로 찍은 자 위에 받은 견적이 놓이고, 부장님이 한마디와 함께 도장을 찍습니다.
3. 비싸면 "41만 5,000원 정도로 조정이 가능할까요?"처럼 금액이 들어간 문자를, 금액을 안 밝힌 항목이 있으면 그 항목까지 묻는 문자를, 너무 싸면 빠진 항목을 묻는 문자를 복사합니다.
4. 링크를 보내면 진짜 부장님이 휴대폰에서 승인하거나 "조금 더 깎아 와." 같은 이유로 반려합니다.
5. 계약했다면 끝나는 날을 적어 둡니다. 30일 전부터 견적을 다시 받으라고 알려 주고, 그 주의 AI 답변에 나온 값과 지금 내는 금액을 다시 견줍니다.
6. 업체 페이지에서 AI가 알려 준 전화번호를 다른 AI의 답변, 카카오맵과 대조합니다.

### 값을 읽는 방법

GenRank API의 `/questions/results`가 주는 AI 답변 원문(`response_text`)은 순위표에 없는 자료입니다. 여기서 금액이 적힌 문장을 찾고, 금액 바로 앞의 말로 무엇의 값인지 가려냅니다.

| 단계 | 하는 일 | 코드 |
| --- | --- | --- |
| 금액 찾기 | "1만 3,500원", "12만~18만 원", "3~5만 원"을 숫자로 바꿈 | `src/lib/answers/extract.ts` |
| 종류 가리기 | "벽걸이 15만 원부터, 스탠드 20만 원부터"를 두 견적으로 나눔. "24평형 28만 원"은 평당으로 바꿈. 보험 한도, 추가금, 매출액처럼 견적이 아닌 금액은 버림 | `src/lib/quotes/items.ts` |
| 보통 범위 | 값들의 가운데 절반(25%에서 75%). 지역 답변에 값이 5개 이상이면 그 지역만, 아니면 전국과 다른 지역까지 함께 씀. 3개보다 적으면 판정하지 않음 | `src/lib/quotes/quotes.ts` |
| 판정 | 보통 범위보다 2% 넘게 비싸면 반려, 15% 넘게 싸면 보류, 나머지는 승인 | `src/lib/quotes/quotes.ts` |

2026-12-20 주에는 가격이 적힌 문장 488개에서 견적 12종의 값 219개를 가려냈습니다. 화면에서 근거 문장을 모두 펼쳐 볼 수 있고, 문장마다 GenRank.com 원문으로 이어집니다.

한계도 있습니다. AI가 쓴 글에 적힌 값이라 검증된 시세가 아니고, "얼마부터"로 적힌 시작 가격이 섞여 있으며, 부가세 포함 여부가 문장마다 다릅니다. 시작 가격이 몇 개인지는 화면에 적습니다.

### 전화번호

같은 답변에서 업체 전화번호도 찾습니다. 2026-12-20 주에 AI가 번호를 알려 준 업체 213곳 가운데, 서로 다른 AI가 같은 번호를 말한 곳은 6곳뿐이었습니다. 그래서 몇 곳의 AI가 같은 번호를 말했는지부터 보여 줍니다. `KAKAO_REST_API_KEY`가 있으면 버튼을 눌렀을 때 카카오맵에 등록된 번호와 대조하고, 그 응답은 저장하지 않습니다(`src/app/api/phone/route.ts`). 개인 번호일 수 있는 010 번호는 저장본에 넣지 않습니다.

## 순위와 지역 답변을 견줘 찾은 사실

AI가 전국 1위로 꼽은 업체도 지역 이름을 넣어 물으면 56곳 중 26곳에서 한 번도 나오지 않습니다. 세무회계와 노무는 확인한 지역 7곳 모두에서 0번입니다. 49곳에서는 그 지역에서 AI가 가장 많이 말한 업체가 전국 상위 15위 안에 없습니다. (측정 주 2026-12-20, 업종 8개 × 지역 7곳, 답변 1,344번)

전국 순위 화면만 봐서는 보이지 않고, 전국 순위와 지역 질문의 답변을 업종마다 견줘야 나오는 차이입니다. 계산은 `src/lib/gaps.ts`에 있고, `/facts`의 숫자는 측정 주마다 다시 계산합니다.

## 부장 체험

`/boss`에서는 방문자가 부장이 됩니다. 직원이 AI만 믿고 올린 기안 5건에 승인이나 반려 도장을 찍으면, 실제 지역 질문의 AI 답변으로 채점합니다.

- 기안의 사유는 모두 실제 숫자입니다. 전국 상위인데 지역에서 0번인 업체, 전국 순위에 없지만 지역에서는 AI 대부분이 말하는 업체, AI 한 곳만 되풀이하는 업체가 섞여 나옵니다.
- 지역 질문에서 AI 6곳 중 3곳 이상이 언급하면 승인이 정답입니다. 규칙은 `src/game/boss.ts`에 있습니다.
- 같은 측정 주에는 누구에게나 같은 기안이 나옵니다. 결과 링크를 받은 사람은 같은 5건으로 겨룹니다.

## 우리 회사 기안 점검

1. 업종, 지역, 업체를 고릅니다.
2. 부장님이 네 가지를 묻고, 질문마다 근거 숫자와 함께 통과·보완·반려 도장을 찍습니다. 숫자 옆 링크로 GenRank.com의 해당 업종, 브랜드, 질문 페이지를 바로 확인할 수 있습니다.
3. 막힌 질문이 있으면 같은 지역에서 더 많은 AI가 언급한 업체로 다시 올려 봅니다.
4. 선정 사유서를 복사해 결재 문서에 붙이고, 결과 카드나 링크를 동료에게 보냅니다.
5. **부장님께 드릴 답 쓰기**에서 네 가지 질문에 내 말로 답하고, 원하는 결정과 기한을 한 줄로 적어 한 번에 복사합니다.
6. 저장해 두면 다음 측정 주에 판정이 바뀌었는지 알려 줍니다. 저장 내용은 그 브라우저에만 남습니다.

## 부장님께 드릴 답 쓰기

판정 화면의 근거를 내 말로 옮겨, 메일이나 결재 문서에 바로 붙일 글로 만듭니다.

| 질문 하나씩 답하기 | 흐린 말 짚기 | 마무리 |
| --- | --- | --- |
| ![질문 하나와 답 칸, 위에는 답 카드, 아래에는 다음 버튼](docs/phone-reply.png) | ![조만간에 물결 밑줄을 긋고 날짜로 적으라고 알려 줌](docs/phone-reply-vague.png) | ![질문과 답을 묶은 글과 모두 복사 버튼](docs/phone-reply-finish.png) |

- 질문마다 실제 점검 기록이 든 문장 틀, 묻는 이유, 꼬리 질문이 있습니다. 문구는 모두 `src/lib/verdict/questions.ts`에 있습니다.
- "조만간", "검토하겠습니다", "몇 군데"처럼 시점, 행동, 분량이 흐린 말을 짚습니다(`src/lib/reply/vague.ts`). 정해 둔 말만 찾고 문장의 뜻은 보지 않습니다.
- 마무리 전에 가장 자신 없는 답을 고르고, 원하는 결정과 기한을 적습니다. 결재 뒤에 적어 둔 반려 이유는 다음 답을 쓸 때 다시 나옵니다.
- 쓰는 대로 그 브라우저에만 저장하고 서버로 보내지 않습니다. 소리 내어 읽기에서 브라우저 회사의 서버를 쓰는 음성을 고르면 화면에 알립니다.
- 판결문 한 장 정리는 시험 중입니다. 코드는 `src/experiments/`에 따로 있습니다.

## 따로 열리는 주소

| 주소 | 답하는 질문 |
| --- | --- |
| `/q/{견적}` | 이 일은 보통 얼마일까 |
| `/q/{견적}/{지역}` | 이 지역에서는 얼마면 결재가 통과될까 |
| `/c/{업종}` | 이 업종은 지역마다 누구로 올려야 할까 |
| `/c/{업종}/{지역}` | 이 지역 질문에 AI가 실제로 말한 업체는 누구인가 |
| `/c/{업종}/{지역}/{업체}` | 이 업체로 올리면 네 가지 질문을 통과할까 |
| `/c/{업종}/{지역}/{업체}/reply` | 네 가지 질문에 뭐라고 답할까 |
| `/expose` | 같은 질문에 AI가 부른 견적 값은 어디까지 다르고, 같은 AI가 같은 업체에 무슨 번호를 말했나 |
| `/week` | 이번 주 견적 12종의 값은 얼마이고, 어느 업체 순위가 바뀌었나 |
| `/facts` | AI 답변 원문에서 무엇을 찾았나 |
| `/check` | 우리 회사가 정한 업체는 네 가지 질문을 통과할까 |
| `/boss` | 내가 부장이라면 이 기안을 승인할까 |
| `/b/{업체}` | 이 업체는 어느 지역에서 근거가 충분한가 |

주소는 모두 [sitemap.xml](https://banryeo-bangji.vercel.app/sitemap.xml)에 실립니다. 예전 `/result?…` 링크는 새 주소로 이어집니다.

## 진짜 부장님께 결재 받기

판정 화면에서 결재 링크를 보내면, 받은 사람이 근거를 보고 승인이나 반려 도장을 찍어 돌려보냅니다. 반려할 때는 네 질문 가운데 막힌 것을 고릅니다. 가입도 서버 저장도 없이 모든 상태가 주소에 담깁니다. 의견을 주고받는 용도이며 전자서명 효력은 없습니다.

## 매주 달라지는 것

`/week`의 "이번 주에는 이 값이면 통과"에서 견적 12종의 값을 매주 새로 싣고, 처음 저장한 2026-12-20 주보다 얼마나 오르내렸는지 적습니다. 지난번에 판정한 견적은 다시 열었을 때 버튼 한 번으로 이번 주 값과 다시 견줍니다.

계약 달력에 적은 금액은 열 때마다 그 주의 값과 다시 견줍니다. 견적을 다시 받을 날은 휴대폰 달력에 넣을 수 있습니다. 계약 내용은 그 브라우저에만 저장하고, 달력 파일을 만들 때도 업체 이름은 서버로 보내지 않습니다.

지난번에 고른 지역과 업종을 기억해, 다시 열면 같은 자리에서 이번 주 답이 나옵니다. 저장한 기안은 첫 화면에서 "승인에서 반려"처럼 바뀐 판정을 바로 보여 주고, 다음 측정 뒤 월요일 오전 9시 일정을 달력에 넣을 수 있습니다.

첫 화면의 「이번 주 시세 변동」은 이번 주 측정 주와 다음 측정일을 먼저 보여 주고, 지난 측정 주와 견줄 자료가 있으면 달라진 값과 순위가 크게 바뀐 업체를 싣습니다. 저장해 둔 기안은 새 주의 자료로 다시 판정하고, 부장 체험의 기안 5건도 바뀝니다.

## 네 가지 질문

| 부장님 질문 | 자체 계산 지표 | GenRank API |
| --- | --- | --- |
| 지난주에도 그랬어? | 순위 안정성: 최근 4주 순위의 변동 폭 | `/categories/{key}/history` |
| 다른 AI도 그래? | AI 합의도: 자주 언급한 5곳 안에 후보를 넣은 AI 수 | `/categories/{key}/matrix` |
| 우리 지역에서도 알아줘? | 지역 일치도: 지역 질문에서 후보를 언급한 AI 수 | `/questions/results?slugs=…` |
| 한쪽 글만 보고 하는 말 아냐? | 출처 분산도: 인용 사이트 수와 최다 사이트 비중 | `/categories/{key}/graph` |

모두 통과면 승인, 반려가 2개 이상이면 반려, 나머지는 조건부 승인입니다. 전국 순위가 없는 지역 업체는 지역 질문 답변만으로 같은 네 가지를 봅니다. 기준값은 `src/lib/verdict/rules.ts`에 있습니다.

지표와 판정은 반려방지가 직접 계산한 값이며 GenRank의 발표가 아닙니다. AI 답변에 얼마나 일관되게 언급되는지를 볼 뿐, 가격·품질·광고 여부는 검증하지 않습니다.

## 자동 점검

GitHub Actions(`.github/workflows/check.yml`)가 `npm ci` → `npm run lint` → `npm run typecheck` → `npm test` → `npm run build` → `npm run test:flow` 순서로 돕니다. 직접 돌려 확인한 값은 단위 테스트 **201개**(Vitest, `tests/*.test.ts` 22개 파일)와 E2E 테스트 **32개**(Playwright, `e2e/*.spec.ts` 6개 파일)입니다. `e2e/head.spec.ts`가 열세 페이지의 제목·설명·대표 주소·공유 그림과 첫 HTML의 본문을, `e2e/expose.spec.ts`가 `/expose` 머리말·공유 그림·첫 화면에서 들어가는 링크·한 줄 요약 복사를 확인합니다.

## 키 보호와 호출 한도

- `GENRANK_API_KEY`는 서버 전용 모듈(`src/lib/genrank/client.ts`)에서만 읽습니다. 저장소에는 키가 없습니다.
- 응답은 측정 주를 열쇠로 `use cache: remote`에 저장합니다. 끝난 주의 숫자는 바뀌지 않으므로 다시 부르지 않습니다.
- 8개 업종과 업종당 7개 지역만 받으므로, 방문자가 늘어도 한 주에 필요한 자료 호출은 34회(업종 8 × 4: 순위 변화, AI별 언급, 지역 질문 묶음, 인용 출처. 전국 질문 61개는 50개까지 묶어 2회)로 정해져 있습니다. 새 측정 주 확인은 12시간마다 2회입니다. 공유 캐시가 유지될 때의 값이며, 캐시가 비워지면 다시 부릅니다.
- 지역 질문 묶음은 한 번만 받아 순위, 값, 전화번호에 함께 씁니다. AI 답변 원문은 저장하지 않고 금액이 든 문장과 번호만 남깁니다.
- 한도 초과나 장애 응답도 2분 동안 저장해, 그사이 방문자 수만큼 다시 부르지 않습니다.
- 실시간 자료를 받지 못하면 저장해 둔 실제 응답(`src/data/snapshot.json`, `src/data/answers.json`)으로 바꾸고, 그 측정 주와 이유를 함께 돌려줍니다. 서로 다른 주의 자료는 섞지 않습니다.

출처: GenRank.com
