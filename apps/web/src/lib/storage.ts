/** localStorage that never throws (private mode, blocked storage, SSR). */
export const storage = {
  get(key: string): string | null {
    try {
      return typeof window === "undefined" ? null : window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      /* storage is optional */
    }
  },
  remove(key: string): void {
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* storage is optional */
    }
  },
  keys(): string[] {
    try {
      return Object.keys(window.localStorage);
    } catch {
      return [];
    }
  },
};

/** Tiny store for useSyncExternalStore: one listener set per key. */
export function createStoredValue<T>(key: string, parse: (raw: string) => T | null) {
  const listeners = new Set<() => void>();
  let cache: { raw: string | null; value: T | null } | null = null;

  const emit = () => listeners.forEach((l) => l());

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      const onStorage = (e: StorageEvent) => {
        if (e.key === key || e.key === null) listener();
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
      };
    },
    getSnapshot(): T | null {
      const raw = storage.get(key);
      if (!cache || cache.raw !== raw) {
        let value: T | null = null;
        try {
          value = raw === null ? null : parse(raw);
        } catch {
          value = null;
        }
        cache = { raw, value };
      }
      return cache.value;
    },
    set(value: T | null) {
      if (value === null) storage.remove(key);
      else storage.set(key, JSON.stringify(value));
      emit();
    },
  };
}
