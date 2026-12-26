import { expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {} }));

import { biggestChanges } from "@/components/week-change";
import { snapshotBoard } from "@/lib/board";

test("같은 주에는 달라진 값이 없고, 새 주에는 변동 폭이 큰 순서로 고른다", () => {
  const board = snapshotBoard();
  expect(biggestChanges(board.rows)).toEqual([]);
  const rows = board.rows.map((r, i) => ({ ...r, moved: i === 0 ? 1_000 : i === 1 ? -50_000 : null }));
  expect(biggestChanges(rows).map((r) => r.item.slug)).toEqual([board.rows[1].item.slug, board.rows[0].item.slug]);
});
