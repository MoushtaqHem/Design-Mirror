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

  const value = useMemo(
    () => ({ items, add, remove, clear }),
    [items, add, remove, clear]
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
