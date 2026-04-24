import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type HistoryKind = "scanned" | "generated";
export type HistoryType = "url" | "vcard" | "wifi" | "text" | "email" | "phone";

export interface HistoryItem {
  id: string;
  kind: HistoryKind;
  type: HistoryType;
  title: string;
  raw: string;
  createdAt: number;
  /** Optional logo image embedded in the centre of the QR (data URI). */
  logoUri?: string;
}

interface HistoryContextValue {
  items: HistoryItem[];
  add: (item: Omit<HistoryItem, "id" | "createdAt">) => Promise<HistoryItem>;
  remove: (id: string) => Promise<void>;
  clear: () => Promise<void>;
  importMany: (incoming: HistoryItem[]) => Promise<{ added: number; skipped: number }>;
}

const STORAGE_KEY = "@aura_scan/history_v1";

const HistoryContext = createContext<HistoryContextValue | null>(null);

export function HistoryProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<HistoryItem[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        try {
          const parsed = JSON.parse(raw) as HistoryItem[];
          if (Array.isArray(parsed)) setItems(parsed);
        } catch {
          // ignore parse errors
        }
      })
      .catch(() => {});
  }, []);

  const persist = useCallback(async (next: HistoryItem[]) => {
    setItems(next);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const add = useCallback(
    async (item: Omit<HistoryItem, "id" | "createdAt">) => {
      const newItem: HistoryItem = {
        ...item,
        id:
          Date.now().toString() + Math.random().toString(36).substring(2, 9),
        createdAt: Date.now(),
      };
      await persist([newItem, ...items]);
      return newItem;
    },
    [items, persist]
  );

  const remove = useCallback(
    async (id: string) => {
      await persist(items.filter((i) => i.id !== id));
    },
    [items, persist]
  );

  const clear = useCallback(async () => {
    await persist([]);
  }, [persist]);

  const importMany = useCallback(
    async (incoming: HistoryItem[]) => {
      const existingIds = new Set(items.map((i) => i.id));
      const existingFingerprints = new Set(
        items.map((i) => `${i.kind}|${i.type}|${i.raw}`)
      );
      const additions: HistoryItem[] = [];
      let skipped = 0;
      for (const inc of incoming) {
        const fp = `${inc.kind}|${inc.type}|${inc.raw}`;
        if (existingIds.has(inc.id) || existingFingerprints.has(fp)) {
          skipped += 1;
          continue;
        }
        existingIds.add(inc.id);
        existingFingerprints.add(fp);
        additions.push(inc);
      }
      if (additions.length === 0) {
        return { added: 0, skipped };
      }
      const merged = [...additions, ...items].sort(
        (a, b) => b.createdAt - a.createdAt
      );
      await persist(merged);
      return { added: additions.length, skipped };
    },
    [items, persist]
  );

  const value = useMemo(
    () => ({ items, add, remove, clear, importMany }),
    [items, add, remove, clear, importMany]
  );

  return (
    <HistoryContext.Provider value={value}>{children}</HistoryContext.Provider>
  );
}

export function useHistory() {
  const ctx = useContext(HistoryContext);
  if (!ctx) throw new Error("useHistory must be used within HistoryProvider");
  return ctx;
}
