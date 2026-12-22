/** 이 브라우저에만 남기는 목록. 계약 달력과 비교견적함이 함께 쓴다. */
export function localList<T extends { id: string }>(key: string, valid: (v: T) => boolean, order: (a: T, b: T) => number) {
  const event = `${key}-changed`;
  const none: T[] = [];
  let cache: { raw: string | null; list: T[] } = { raw: null, list: none };

  function read(): T[] {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== cache.raw) {
        const parsed: unknown = raw ? JSON.parse(raw) : [];
        cache = { raw, list: Array.isArray(parsed) ? parsed.filter((v) => v && valid(v)) : none };
      }
      return cache.list;
    } catch {
      return none;
    }
  }
  function write(list: T[]): boolean {
    try {
      localStorage.setItem(key, JSON.stringify([...list].sort(order)));
      window.dispatchEvent(new Event(event));
      return true;
    } catch {
      return false;
    }
  }
  return {
    read,
    none: () => none,
    add: (v: T) => write([...read().filter((x) => x.id !== v.id), v]),
    remove: (id: string) => write(read().filter((x) => x.id !== id)),
    subscribe(onChange: () => void) {
      window.addEventListener(event, onChange);
      window.addEventListener("storage", onChange);
      return () => { window.removeEventListener(event, onChange); window.removeEventListener("storage", onChange); };
    },
  };
}
