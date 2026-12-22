import type { RegionEdition } from "./genrank/types.ts";
import { regionalMentions } from "./verdict/rules.ts";

/** 한 업종의 전국 1위가 지역 질문에서도 나오는지 견준 결과 */
export interface Gap {
  category: string;
  leader: { id: string; slug: string | null; name: string };
  regions: {
    region: string;
    /** 최근 4주 지역 답변 수와, 그중 전국 1위를 언급한 답변 수 */
    asked: number;
    said: number;
    aiCount: number;
    /** 이 지역에서 가장 많은 AI가 언급한 업체. nationalTop은 전국 상위 목록에도 있는지 */
    local: { id: string; slug: string | null; name: string; aiCount: number; nationalTop: boolean } | null;
  }[];
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** vendors는 전국 순위순이다. */
export function findGap(category: string, vendors: { id: string; slug: string | null; name: string }[], editions: RegionEdition[]): Gap {
  const { id, slug, name } = vendors[0];
  const top = new Set(vendors.map((v) => v.id));
  return {
    category,
    leader: { id, slug, name },
    regions: editions.map((e) => {
      const first = e.vendors[0];
      const mentions = regionalMentions(e, id) ?? [];
      // 지점이 여럿이면 AI마다 가장 많이 언급된 지점을 세어, 결과 화면의 판정과 같은 숫자가 나온다.
      return {
        region: e.region,
        asked: sum(e.trials),
        said: sum(mentions),
        aiCount: mentions.filter((m) => m > 0).length,
        local: first
          ? { id: first.id, slug: first.slug, name: first.name, aiCount: first.mentions.filter((m) => m > 0).length, nationalTop: first.nationalId !== null && top.has(first.nationalId) }
          : null,
      };
    }),
  };
}

export function summarize(gaps: Gap[]) {
  const regions = gaps.flatMap((g) => g.regions).filter((r) => r.asked > 0);
  return {
    total: regions.length,
    /** 전국 1위가 한 번도 나오지 않은 지역 */
    absent: regions.filter((r) => r.said === 0).length,
    /** 지역에서 가장 많이 나온 업체가 전국 상위 목록에 없는 지역 */
    unknown: regions.filter((r) => r.local && !r.local.nationalTop).length,
  };
}
