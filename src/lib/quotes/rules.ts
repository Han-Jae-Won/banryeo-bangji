import { won } from "./quotes.ts";

/** 견적 문자의 말과 이어지는 공식 기준. 출처의 원문에서 확인한 것만 넣는다 (2026-12-23 확인). */
export interface Rule {
  id: string;
  /** 문자에 실제로 적힌 말 */
  words: string;
  title: string;
  text: string;
  source: string;
  url: string;
  /** 업체에 보낼 문자에 덧붙일 부탁 */
  ask: string;
}

interface Entry extends Omit<Rule, "words" | "text"> {
  match: RegExp;
  /** 이 기준이 적용되는 견적. 없으면 모든 견적 */
  items?: string[];
  text: (total: number) => string;
}

const MOVING = ["moving-5t", "moving-1t"];
/** 공정거래위원회 이사화물 표준약관을 풀어 쓴 법제처 글 */
const MOVING_TERMS = { source: "이사화물 표준약관, 법제처 생활법령", url: "https://www.easylaw.go.kr/CSP/csp2/issueQa/getIssueQaDetail.do?issueqaSeq=243" };
/** 한국소비자원 발표. 비율은 소비자24 글, 건수는 같은 발표를 옮긴 기사에서 확인했다. */
export const KCA = {
  url: "https://www.consumer.go.kr/user/ftc/consumer/cnsmrBBS/740/selectInfoCDMGCSLCDetail.do?infoId=A1081386&cntntsId=00000347",
  share: "24.3%", total: "1,204건", extra: "292건", span: "2023년~2026년 1분기",
};

const ENTRIES: Entry[] = [
  {
    id: "moving-extra", items: MOVING, match: /(?:당일|현장)[^\n.,]{0,14}(?:추가|변동|달라|올라)[^\n.,]{0,8}/,
    title: "이사는 계약서 금액보다 더 받지 못합니다", ...MOVING_TERMS,
    text: () => "표준약관 제8조입니다. 고객 책임으로 짐이나 조건이 바뀌었고, 더 받을 수 있다고 미리 알린 때만 예외입니다.",
    ask: "계약서에 적은 금액 말고 이사 당일에 더 받는 돈이 없다는 점도 적어 주세요.",
  },
  {
    id: "moving-deposit", items: MOVING, match: /(?:선금|선불|계약금|전액\s?입금)[^\n.,]{0,10}/,
    title: "이사 계약금은 운임의 10%입니다", ...MOVING_TERMS,
    text: (total) => `표준약관 제6조입니다. 이 견적이면 ${won(total * 0.1)}입니다. 잔금은 짐 정리까지 확인한 뒤에 냅니다.`,
    ask: "계약금은 표준약관대로 운임의 10%로 하고 싶습니다.",
  },
  {
    id: "cleaning-extra", items: ["move-in-cleaning"], match: /(?:당일|현장)[^\n.,]{0,14}(?:추가|변동|달라|올라)[^\n.,]{0,8}/,
    title: "청소 피해 넷 중 하나는 추가 비용입니다",
    text: () => `청소·하수도 서비스 피해구제 ${KCA.total} 가운데 ${KCA.extra}(${KCA.share})이 추가 비용 요구였습니다(${KCA.span}). 더 받는 경우와 금액을 먼저 문자로 받아 두세요.`,
    source: "한국소비자원, 소비자24", url: KCA.url,
    ask: "당일에 금액이 늘어나는 경우가 있다면 어떤 때 얼마인지 미리 적어 주세요.",
  },
  {
    id: "cash", items: [...MOVING, "remodeling", "catering", "bookkeeping", "bookkeeping-company", "labor-visit"], match: /현금[^\n.,]{0,8}/,
    title: "10만 원부터는 말하지 않아도 현금영수증",
    text: () => "이 업종은 현금영수증 의무발행업종입니다. 10만 원 이상을 현금이나 계좌이체로 받으면 요청이 없어도 끊어야 합니다. 회사 비용이면 세금계산서부터 부탁하세요.",
    source: "소득세법 시행령 별표 3의3, 국세청", url: "https://www.nts.go.kr/nts/na/ntt/selectNttInfo.do?nttSn=1356737",
    ask: "현금으로 내더라도 세금계산서나 현금영수증을 받을 수 있는지 알려 주세요.",
  },
  {
    id: "vat", match: /(?:부가세|VAT)\s?(?:는|은)?\s?(?:별도|미포함|제외)/i,
    title: "“부가세 별도”가 늘 10%는 아닙니다",
    text: () => "업체가 간이과세자이고 따로 정한 약속이 없으면, 10%가 아니라 간이과세로 계산한 세액만 받을 수 있다는 대법원 판결이 있습니다.",
    source: "대법원 2023다290485 판결을 풀어 쓴 기사", url: "https://www.segye.com/newsView/20240421508663",
    ask: "부가세를 더한 총액과 일반과세자인지, 세금계산서를 끊어 주시는지도 알려 주세요.",
  },
];

/** 견적 하나에 매이지 않은 기준의 제목과 출처 */
export function ruleOf(id: string): Pick<Rule, "title" | "source" | "url" | "ask"> {
  const { title, source, url, ask } = ENTRIES.find((e) => e.id === id)!;
  return { title, source, url, ask };
}

/** 문자에 적힌 말마다 꺼내 보일 공식 기준. 문자에 나온 순서대로 놓는다. */
export function rulesFor(text: string, item: string, total: number): Rule[] {
  return ENTRIES.flatMap(({ match, items, text: say, ...rest }) => {
    const m = (!items || items.includes(item)) && text.match(match);
    return m ? [{ at: m.index!, rule: { ...rest, words: m[0].trim(), text: say(total) } }] : [];
  }).sort((a, b) => a.at - b.at).map((r) => r.rule);
}
