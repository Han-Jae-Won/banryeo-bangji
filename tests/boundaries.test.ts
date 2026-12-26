import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f)).map((f) => f.replaceAll("\\", "/"));
const importers = (part: string, except: string) => files.filter((f) => !f.startsWith(except) && new RegExp(`from "[^"]*${part}`).test(readFileSync(join("src", f), "utf8")));

describe("코드의 경계", () => {
  it("시험 중인 코드는 한 곳에서만 불러온다", () => {
    expect(importers("experiments/", "experiments/")).toEqual(["components/reply/step-finish.tsx"]);
  });
  it("네 가지 질문 흐름은 부장 체험을 불러오지 않는다", () => {
    const flow = /^(components\/(check|reply)|lib\/(verdict|reply)|app\/c|app\/check)\//;
    expect(importers("game/", "game/").filter((f) => flow.test(f))).toEqual([]);
  });
  it("질문 문구는 한 파일에만 있다", () => {
    const found = files.filter((f) => /"(지난주에도 그랬어\?|다른 AI도 그래\?|우리 지역에서도 알아줘\?|한쪽 글만 보고 하는 말 아냐\?)"/.test(readFileSync(join("src", f), "utf8")));
    expect(found).toEqual(["lib/verdict/questions.ts"]);
  });
});
