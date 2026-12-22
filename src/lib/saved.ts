import type { CaseRef } from "./labels";
import type { Outcome } from "./verdict/types";

export interface SavedDraft extends CaseRef { title: string; week: string; outcome: Outcome }

const KEY = "banryeo:drafts";
const EVENT = "banryeo:drafts-changed";
const MAX = 5;
const NONE: SavedDraft[] = [];

let cache: { raw: string | null; drafts: SavedDraft[] } = { raw: null, drafts: NONE };

/** 저장소가 막힌 브라우저에서도 나머지 기능은 그대로 돌아가야 한다. */
export function readDrafts(): SavedDraft[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw !== cache.raw) {
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      cache = { raw, drafts: Array.isArray(parsed) ? parsed : NONE };
    }
    return cache.drafts;
  } catch {
    return NONE;
  }
}
export const noDrafts = () => NONE;

const same = (a: CaseRef, b: CaseRef) => a.category === b.category && a.region === b.region && a.vendor === b.vendor;
export const findDraft = (ref: CaseRef, drafts = readDrafts()) => drafts.find((d) => same(d, ref));

function write(drafts: SavedDraft[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(drafts.slice(0, MAX)));
    window.dispatchEvent(new Event(EVENT));
  } catch { /* 저장하지 못해도 화면은 그대로 쓴다 */ }
}
export const saveDraft = (draft: SavedDraft) => write([draft, ...readDrafts().filter((d) => !same(d, draft))]);
export const removeDraft = (ref: CaseRef) => write(readDrafts().filter((d) => !same(d, ref)));

export function subscribeDrafts(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
