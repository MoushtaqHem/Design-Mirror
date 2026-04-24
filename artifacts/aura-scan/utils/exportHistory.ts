import { Platform } from "react-native";
import type { HistoryItem } from "@/context/HistoryContext";

export type ExportFormat = "json" | "csv";

export type ExportResult =
  | { ok: true; method: "download" | "shared" | "saved"; path?: string }
  | { ok: false; reason: "empty" | "cancelled" | "error"; message?: string };

const CSV_COLUMNS: (keyof HistoryItem)[] = [
  "id",
  "kind",
  "type",
  "title",
  "raw",
  "createdAt",
  "logoUri",
];

function csvEscape(value: unknown): string {
  if (value === undefined || value === null) return "";
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsv(items: HistoryItem[]): string {
  const header = CSV_COLUMNS.join(",");
  const rows = items.map((item) =>
    CSV_COLUMNS.map((col) => {
      if (col === "createdAt") {
        const ts = item.createdAt;
        return csvEscape(new Date(ts).toISOString());
      }
      if (col === "logoUri") {
        return csvEscape(item.logoUri ? "[embedded]" : "");
      }
      return csvEscape(item[col]);
    }).join(",")
  );
  return [header, ...rows].join("\r\n");
}

export function buildJson(items: HistoryItem[]): string {
  const payload = {
    app: "AURA SCAN",
    version: 1,
    exportedAt: new Date().toISOString(),
    count: items.length,
    items,
  };
  return JSON.stringify(payload, null, 2);
}

function fileName(format: ExportFormat): string {
  const stamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-")
    .replace("T", "_")
    .replace("Z", "");
  return `aura-scan-history_${stamp}.${format}`;
}

async function exportOnWeb(
  content: string,
  format: ExportFormat
): Promise<ExportResult> {
  try {
    const mime = format === "json" ? "application/json" : "text/csv";
    const blob = new Blob([content], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName(format);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return { ok: true, method: "download" };
  } catch (e) {
    return {
      ok: false,
      reason: "error",
      message: e instanceof Error ? e.message : String(e),
    };
  }
}

async function exportOnNative(
  content: string,
  format: ExportFormat
): Promise<ExportResult> {
  try {
    const FileSystem = await import("expo-file-system/legacy");
    const Sharing = await import("expo-sharing");
    const dir = FileSystem.cacheDirectory;
    if (!dir) {
      return { ok: false, reason: "error", message: "No cache directory" };
    }
    const path = `${dir}${fileName(format)}`;
    await FileSystem.writeAsStringAsync(path, content, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) {
      return { ok: true, method: "saved", path };
    }
    const mime = format === "json" ? "application/json" : "text/csv";
    await Sharing.shareAsync(path, {
      mimeType: mime,
      dialogTitle: "AURA SCAN — History",
      UTI: format === "json" ? "public.json" : "public.comma-separated-values-text",
    });
    return { ok: true, method: "shared", path };
  } catch (e) {
    return {
      ok: false,
      reason: "error",
      message: e instanceof Error ? e.message : String(e),
    };
  }
}

export async function exportHistory(
  items: HistoryItem[],
  format: ExportFormat
): Promise<ExportResult> {
  if (!items || items.length === 0) {
    return { ok: false, reason: "empty" };
  }
  const content = format === "json" ? buildJson(items) : buildCsv(items);
  if (Platform.OS === "web") return exportOnWeb(content, format);
  return exportOnNative(content, format);
}
