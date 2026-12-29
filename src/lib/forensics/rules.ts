import type { FindingKind, FindingLevel } from "./types.ts";

export const KINDS: Record<FindingKind, { label: string; level: FindingLevel }> = {
  hidden: { label: "숨은 비용", level: "warn" },
  extra: { label: "추가 작업", level: "warn" },
  vat: { label: "부가세", level: "check" },
  scope: { label: "작업 범위", level: "check" },
  warranty: { label: "보증 조건", level: "check" },
  payment: { label: "결제 조건", level: "check" },
  duplicate: { label: "중복 비용", level: "review" },
};
export const LEVEL_LABEL: Record<FindingLevel, string> = { warn: "주의", check: "확인 필요", review: "검토" };

/** 빨간펜이 짚은 말의 갈래. 위에서부터 먼저 맞는 것을 쓴다. */
export const PHRASES: { match: RegExp; kind: FindingKind; label: string; why: string }[] = [
  { match: /부가세|VAT/i, kind: "vat", label: "부가세 별도", why: "적힌 금액과 실제로 낼 금액이 다릅니다." },
  { match: /협의|추후/, kind: "scope", label: "정해지지 않은 조건", why: "계약 뒤에 정하면 금액이나 작업 범위가 달라질 수 있습니다." },
  { match: /선금|선불|전액/, kind: "payment", label: "선금", why: "먼저 내는 비율과 잔금 내는 때가 정해져 있어야 합니다." },
  { match: /현금/, kind: "payment", label: "현금 결제", why: "회사 비용으로 처리할 증빙을 받을 수 있는지 확인해야 합니다." },
  { match: /당일|현장/, kind: "extra", label: "현장 추가비", why: "추가 비용이 생기는 조건과 산정 기준이 적혀 있지 않습니다." },
  { match: /부터$/, kind: "hidden", label: "시작 가격", why: "가장 낮은 값만 적혀 있어 최종 금액을 알 수 없습니다." },
  { match: /./, kind: "hidden", label: "금액 없는 별도 비용", why: "따로 받는다고만 적혀 있고 금액이 없습니다." },
];

/**
 * 견적마다 정해 두어야 할 조건. 같은 규칙으로 업체 문자와 AI 답변을 함께 읽는다.
 * 문자에 없으면 빠진 조건이고, AI 답변에서는 몇 문장에 적혔는지 센다.
 */
export interface Condition { id: string; kind: FindingKind; label: string; found: RegExp; why: string; items?: string[] }

const MOVING = ["moving-5t", "moving-1t"];
const AIRCON = ["aircon-wall", "aircon-stand"];
const BOOKS = ["bookkeeping", "bookkeeping-company"];

export const CONDITIONS: Condition[] = [
  { id: "vat", kind: "vat", label: "부가세 포함 여부", found: /부가세|부가가치세|VAT/i, why: "포함인지 별도인지에 따라 낼 돈이 10%까지 달라집니다." },
  { id: "ladder", kind: "scope", label: "사다리차 비용", found: /사다리/, items: MOVING, why: "층수와 진입로에 따라 따로 붙는 일이 많은 비용입니다." },
  { id: "crew", kind: "scope", label: "작업 인원", found: /인력|인원|작업자|\d\s?(?:명|인)(?![가-힣])/, items: MOVING, why: "몇 명이 오는지에 따라 추가 인건비가 생길 수 있습니다." },
  { id: "waste", kind: "scope", label: "폐기물 처리", found: /폐기물|쓰레기/, items: ["move-in-cleaning"], why: "치운 짐과 쓰레기를 누가 버리는지 정해야 합니다." },
  { id: "window", kind: "scope", label: "창틀과 베란다", found: /창틀|베란다|발코니|외창/, items: ["move-in-cleaning"], why: "기본 청소에서 빠지기 쉬운 곳입니다." },
  { id: "demolition", kind: "scope", label: "철거와 폐기물 처리", found: /철거|폐기물/, items: ["remodeling"], why: "공사비에 들어 있는지에 따라 총액이 크게 달라집니다." },
  { id: "window-work", kind: "scope", label: "창호와 확장 공사", found: /창호|샷시|샤시|새시|확장/, items: ["remodeling"], why: "평당 금액에서 빠져 있는 일이 많은 공사입니다." },
  { id: "pipe", kind: "scope", label: "기본 배관 길이", found: /배관/, items: AIRCON, why: "기본 길이를 넘으면 1m마다 돈이 붙습니다." },
  { id: "angle", kind: "scope", label: "앵글과 타공", found: /앵글|타공/, items: AIRCON, why: "실외기 받침과 벽 뚫기는 설치비와 따로 받기도 합니다." },
  { id: "gas", kind: "scope", label: "가스 충전", found: /가스|냉매/, items: AIRCON, why: "이전 설치에서 따로 붙기 쉬운 비용입니다." },
  { id: "revisit", kind: "warranty", label: "재방문 보장 기간", found: /재방문|보장|보증/, items: ["pest-once", "pest-monthly"], why: "다시 나왔을 때 무료로 오는지 정해야 합니다." },
  { id: "chemical", kind: "scope", label: "쓰는 약제", found: /약제|살충제|약품|친환경|성분/, items: ["pest-once", "pest-monthly"], why: "사람이 있는 곳에 써도 되는지, 비워야 하는 시간이 있는지 확인해야 합니다." },
  { id: "visits", kind: "scope", label: "방문 횟수", found: /횟수|주기|(?:월|연|주)\s?\d\s?회|회 방문/, items: ["pest-monthly"], why: "월 금액이 같아도 방문 횟수가 다르면 값이 다릅니다." },
  { id: "cancel", kind: "payment", label: "최소 계약 기간과 해지 조건", found: /해지|약정|최소 계약|위약/, items: ["pest-monthly", ...BOOKS], why: "중간에 그만둘 때 드는 돈을 미리 알아야 합니다." },
  { id: "setup", kind: "scope", label: "출장비와 세팅비", found: /출장\s?비|출장\s?료|세팅/, items: ["catering"], why: "1인 금액과 따로 받는 업체가 있습니다." },
  { id: "minimum", kind: "scope", label: "최소 주문 인원", found: /최소|이상 주문|(?:명|인)\s?이상/, items: ["catering"], why: "인원이 줄었을 때 낼 금액이 달라집니다." },
  { id: "adjust", kind: "scope", label: "연말 조정료", found: /조정료|세무조정/, items: BOOKS, why: "월 기장료와 따로 한 번에 청구되는 비용입니다." },
  { id: "payroll", kind: "scope", label: "원천세와 4대보험 신고", found: /원천|4대\s?보험|급여/, items: BOOKS, why: "직원이 있으면 월 금액에 들어 있는지 확인해야 합니다." },
  { id: "minutes", kind: "scope", label: "상담 시간", found: /\d\s?(?:분|시간)/, items: ["labor-visit"], why: "시간을 넘기면 상담료가 더 붙을 수 있습니다." },
  { id: "deduct", kind: "payment", label: "사건을 맡길 때 상담료 차감", found: /차감|수임/, items: ["labor-visit"], why: "사건을 맡기면 상담료를 빼 주는지 확인해야 합니다." },
  { id: "damage", kind: "warranty", label: "파손 보상", found: /파손|보상|보험/, items: MOVING, why: "짐이 상했을 때 누가 얼마나 물어 주는지 정해야 합니다." },
  { id: "warranty", kind: "warranty", label: "하자 보수 기간", found: /하자|보증|무상|A\/?S|재시공/i, items: ["remodeling", ...AIRCON], why: "보증 기간과 고쳐 주는 범위를 확인해야 합니다." },
  { id: "redo", kind: "warranty", label: "다시 청소해 주는 조건", found: /재청소|재작업|재방문|하자|보증|A\/?S/i, items: ["move-in-cleaning"], why: "마음에 들지 않는 곳을 다시 해 주는지 정해야 합니다." },
  { id: "payment", kind: "payment", label: "계약금과 잔금", found: /계약금|선금|선불|잔금|입금|후불|결제|현금|카드/, items: [...MOVING, ...AIRCON, "move-in-cleaning", "remodeling", "catering"], why: "언제 얼마를 내는지 적혀 있어야 합니다." },
];
export const conditionsOf = (item: string) => CONDITIONS.filter((c) => !c.items || c.items.includes(item));

/** 이름은 다르지만 같은 일에 두 번 붙기 쉬운 비용 */
export const OVERLAPS: { label: string; names: string[] }[] = [
  { label: "인건비와 시공비", names: ["인건비", "노무비", "시공비", "작업비", "설치비", "공임비", "공임"] },
  { label: "출장비와 교통비", names: ["출장비", "출동비", "교통비"] },
  { label: "폐기물 처리비", names: ["폐기물", "쓰레기"] },
  { label: "운반비", names: ["운반비", "배송비", "운임"] },
];
