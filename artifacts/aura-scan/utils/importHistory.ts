import { Platform } from "react-native";
import type { HistoryItem, HistoryKind, HistoryType } from "@/context/HistoryContext";

const VALID_TYPES: HistoryType[] = ["url", "vcard", "wifi", "text", "email", "phone"];
const VALID_KINDS: HistoryKind[] = ["scanned", "generated"];

export type ImportResult =
  | {
      ok: true;
      added: number;
      skipped: number;
      total: number;
    }
  | {
      ok: false;
      reason: "cancelled" | "invalidJson" | "noItems" | "error";
      message?: string;
    };

function sanitize(raw: unknown): HistoryItem | null {
  if (!raw || typeof raw !== "object") return null;
  const it = raw as Record<string, unknown>;
  const type = it.type;
  const kind = it.kind;
  if (typeof type !== "string" || !VALID_TYPES.includes(type as HistoryType)) return null;
  if (typeof kind !== "string" || !VALID_KINDS.includes(kind as HistoryKind)) return null;
  if (typeof it.raw !== "string" || it.raw.length === 0) return null;
  const title = typeof it.title === "string" && it.title.length > 0 ? it.title : it.raw.slice(0, 40);
  const createdAt =
    typeof it.createdAt === "number"
      ? it.createdAt
      : typeof it.createdAt === "string"
        ? Date.parse(it.createdAt) || Date.now()
        : Date.now();
  const id =
    typeof it.id === "string" && it.id.length > 0
      ? it.id
      : `${createdAt}_${Math.random().toString(36).slice(2, 9)}`;
  const logoUri =
    typeof it.logoUri === "string" && it.logoUri.startsWith("data:")
      ? (it.logoUri as string)
      : undefined;
  return {
    id,
    kind: kind as HistoryKind,
    type: type as HistoryType,
    title,
    raw: it.raw as string,
    createdAt,
    ...(logoUri ? { logoUri } : {}),
  };
}

export function parseImportPayload(text: string): HistoryItem[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  let arr: unknown[] | null = null;
  if (Array.isArray(parsed)) {
    arr = parsed;
  } else if (
    parsed &&
    typeof parsed === "object" &&
    Array.isArray((parsed as { items?: unknown }).items)
  ) {
    arr = (parsed as { items: unknown[] }).items;
  }
  if (!arr) return null;
  const cleaned: HistoryItem[] = [];
  for (const item of arr) {
    const ok = sanitize(item);
    if (ok) cleaned.push(ok);
  }
  return cleaned;
}

async function readWebFile(): Promise<string | null> {
  return new Promise((resolve) => {
    if (typeof document === "undefined") {
      resolve(null);
      return;
    }
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json,.json";
    let settled = false;
    const settle = (val: string | null) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        settle(null);
        return;
      }
      try {
        const text = await file.text();
        settle(text);
      } catch {
        settle(null);
      }
    };
    window.addEventListener(
      "focus",
      () => setTimeout(() => settle(null), 800),
      { once: true }
    );
    input.click();
  });
}

async function readNativeFile(): Promise<string | null> {
  const DocumentPicker = await import("expo-document-picker");
  const result = await DocumentPicker.getDocumentAsync({
    type: ["application/json", "text/plain", "*/*"],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled) return null;
  const asset = result.assets?.[0];
  if (!asset) return null;
  const FileSystem = await import("expo-file-system/legacy");
  try {
    const text = await FileSystem.readAsStringAsync(asset.uri, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    return text;
  } catch {
    return null;
  }
}

export async function pickAndParseHistoryFile(): Promise<
  | { ok: true; items: HistoryItem[] }
  | { ok: false; reason: "cancelled" | "invalidJson" | "noItems" | "error"; message?: string }
> {
  try {
    const text =
      Platform.OS === "web" ? await readWebFile() : await readNativeFile();
    if (text === null) return { ok: false, reason: "cancelled" };
    const parsed = parseImportPayload(text);
    if (parsed === null) return { ok: false, reason: "invalidJson" };
    if (parsed.length === 0) return { ok: false, reason: "noItems" };
    return { ok: true, items: parsed };
  } catch (e) {
    return {
      ok: false,
      reason: "error",
      message: e instanceof Error ? e.message : String(e),
    };
  }
}
