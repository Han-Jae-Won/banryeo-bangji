/** 견적 종류. AI 답변의 금액이 무엇의 값인지 앞에 적힌 말로 가려낸다. 애매하면 버린다. */
export interface QuoteItem {
  /** 주소에 쓰는 이름 */
  slug: string;
  category: string;
  /** 해마다 다시 맺는 계약이면 true. 달력 문구가 달라진다 */
  yearly?: boolean;
  /** "청소 견적"처럼 읽히는 이름 */
  label: string;
  /** 금액을 나누는 단위. "평당", "1인" */
  per: string;
  /** 수량 입력. 없으면 받은 금액이 곧 단가다 */
  qty: { label: string; unit: string; initial: number } | null;
  /** 이 범위를 벗어난 금액은 보험 한도나 추가금처럼 다른 값으로 본다 */
  range: [low: number, high: number];
  /** 업체에 함께 물을 포함 항목 */
  ask: string;
  match: (before: string, text: string) => number | null;
}

/** 금액 바로 앞의 말이 맞으면 1로 나누고, "24평형은 28만 원"처럼 총액이면 그 수로 나눈다. */
const after = (re: RegExp, not?: RegExp) => (before: string, text: string) => (re.test(before) && !not?.test(text) ? 1 : null);

function perPyeong(not?: RegExp) {
  return (before: string, text: string) => {
    if (not?.test(text)) return null;
    if (/평당[^\d]{0,16}$/.test(before)) return 1;
    // "20평대"나 "10평 이하"는 넓이를 하나로 정할 수 없어 쓰지 않는다.
    const exact = before.match(/(?<![\d~∼-])(\d{2})평(?:형)?(?!대|\s?이|\s?미만|\s?초과)(?: 기준| 아파트)?[^\d]{0,8}$/);
    return exact ? Number(exact[1]) : null;
  };
}

export const ITEMS: QuoteItem[] = [
  {
    slug: "move-in-cleaning", category: "services-home-cleaning", label: "입주·이사 청소", per: "평당",
    qty: { label: "평수", unit: "평", initial: 30 }, range: [6_000, 30_000], ask: "창틀, 외창, 가전 내부, 폐기물 처리",
    match: perPyeong(/에어컨|사무실|정기|추가 요금|평 기준 월/),
  },
  {
    slug: "moving-5t", category: "services-logistics-moving", label: "포장이사 5톤", per: "1대",
    qty: null, range: [500_000, 4_000_000], ask: "사다리차, 에어컨 탈부착, 파손 보상, 추가 인력",
    match: after(/(?<![\d.])5톤(?:\s?이상)?[^\d]{0,14}$/, /보관/),
  },
  {
    slug: "moving-1t", category: "services-logistics-moving", label: "포장이사 1톤", per: "1대",
    qty: null, range: [200_000, 1_200_000], ask: "포장재, 사다리차, 파손 보상, 추가 인력",
    match: (before, text) => (/(?:포장이사|1톤)[^\d]{0,16}$/.test(before) && !/반포장이?사?[^\d]{0,16}$/.test(before)
      && /포장이사/.test(text) && /원룸|1톤|포장이사 \|/.test(text) && !/보관/.test(text) ? 1 : null),
  },
  {
    slug: "pest-once", category: "services-home-pest-control", label: "해충 방역 1회", per: "1회",
    qty: null, range: [30_000, 300_000], ask: "재방문 보장 기간, 약제 종류, 추가 해충 요금",
    match: after(/(?:원룸|가정집|1회|건당|일회성|단발성|\d평|이하|아파트|방역)[^\d월]{0,24}$/, /살균|추가 요금|초기 진단|긴급|해지/),
  },
  {
    slug: "pest-monthly", category: "services-home-pest-control", label: "해충 방역 월 관리", per: "월", yearly: true,
    qty: null, range: [15_000, 100_000], ask: "방문 횟수, 최소 계약 기간, 중도 해지 조건",
    match: after(/월\s?(?:약|평균|정기결제)?\s?$/),
  },
  {
    slug: "aircon-wall", category: "services-home-hvac", label: "벽걸이 에어컨 설치", per: "1대",
    qty: { label: "대수", unit: "대", initial: 1 }, range: [70_000, 350_000], ask: "배관 연장, 앵글, 타공, 가스 충전",
    match: after(/벽걸이(?!형?\s?사설)[^\d]{0,24}$|벽걸이.*설치 $/, /청소|세척/),
  },
  {
    slug: "aircon-stand", category: "services-home-hvac", label: "스탠드 에어컨 설치", per: "1대",
    qty: { label: "대수", unit: "대", initial: 1 }, range: [120_000, 600_000], ask: "배관 연장, 앵글, 타공, 가스 충전",
    match: after(/스탠드(?:\([^)]*\))?[^\d]{0,20}$/, /청소|세척/),
  },
  {
    slug: "remodeling", category: "services-home-remodeling", label: "아파트 전체 인테리어", per: "평당",
    qty: { label: "평수", unit: "평", initial: 30 }, range: [600_000, 5_000_000], ask: "창호, 확장, 철거, 부가세",
    match: perPyeong(/사무실|시스템 에어컨/),
  },
  {
    slug: "catering", category: "services-events-catering", label: "출장 뷔페·도시락", per: "1인",
    qty: { label: "인원", unit: "명", initial: 50 }, range: [5_000, 100_000], ask: "출장비, 세팅비, 부가세, 최소 주문 인원",
    match: after(/(?:1인|인당)(?:당|분|용)?(?: 기준| 요금| 단가| 예산)?[^\d]{0,12}$/),
  },
  {
    slug: "bookkeeping-company", category: "services-professional-accounting", label: "법인 기장료", per: "월", yearly: true,
    qty: null, range: [40_000, 500_000], ask: "연말 조정료, 원천세 신고, 4대보험 처리",
    match: after(/(?<!세무|노무)법인(?:사업자|은|\s고객)?[^\d]*(?:최초 1년간)?[^\d]*월?[^\d]{0,8}$/, /상속|증여|양도/),
  },
  {
    slug: "bookkeeping", category: "services-professional-accounting", label: "개인사업자 기장료", per: "월", yearly: true,
    qty: null, range: [20_000, 300_000], ask: "연말 조정료, 원천세 신고, 부가세 신고",
    match: (before, text) => (/(?:기장료?|월)[^\d]{0,14}(?:연매출 1억~3억[^\d]{0,5})?[^\d]{0,8}$/.test(before)
      && !/(?<!세무|노무)법인[^,/|]*$/.test(before) && !/상담|상속|조정료 중간값|폭탄|월평균/.test(text) ? 1 : null),
  },
  {
    slug: "labor-visit", category: "services-professional-labor", label: "노무사 방문 상담", per: "1회",
    qty: null, range: [30_000, 200_000], ask: "상담 시간, 수임 때 상담료 차감 여부",
    match: after(/(?:방문|대면|유료 상담|초기 상담)[^\d]{0,14}(?:30분(?:~1시간|당)?(?: 기준)?[^\d]{0,6})?$/),
  },
];

/** 견적에 따로 붙는 비용. 고르는 견적은 아니고, 견적 문자에 적힌 추가 비용을 견줄 때 쓴다. */
export const EXTRAS: QuoteItem[] = [
  {
    slug: "pipe", category: "services-home-hvac", label: "배관 연장", per: "1m당",
    qty: null, range: [8_000, 40_000], ask: "기본으로 포함된 배관 길이",
    match: after(/(?:m당|미터당)[^\d]{0,12}$/),
  },
  {
    slug: "setup", category: "services-events-catering", label: "출장·세팅비", per: "1회",
    qty: null, range: [30_000, 1_500_000], ask: "세팅과 정리 시간",
    match: after(/(?:출장 ?비|세팅비|출장 세팅)[^\d]{0,14}(?:2시간[^\d]{0,8})?$/, /커피차|푸드트럭|추가 비용은/),
  },
];

export const itemOf = (slug: string) => ITEMS.find((i) => i.slug === slug);
