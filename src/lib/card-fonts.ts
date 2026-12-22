import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const font = (name: string) => readFile(join(process.cwd(), "assets/fonts", name));
let loaded: Promise<[Buffer, Buffer]> | null = null;

export async function cardFonts() {
  loaded ??= Promise.all([font("Pretendard-Medium.otf"), font("Pretendard-Bold.otf")]);
  const [medium, bold] = await loaded;
  return [
    { name: "Pretendard", data: medium, weight: 500 as const },
    { name: "Pretendard", data: bold, weight: 700 as const },
  ];
}
