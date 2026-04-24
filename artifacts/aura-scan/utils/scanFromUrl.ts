import { Camera } from "expo-camera";
import * as FileSystem from "expo-file-system/legacy";
import { Platform } from "react-native";

export type ScanFromUrlResult =
  | { ok: true; data: string }
  | { ok: false; reason: "invalid" | "fetch" | "decode" | "noQr"; message?: string };

export function isValidImageUrl(url: string): boolean {
  return /^https?:\/\/.+/i.test(url.trim());
}

async function decodeOnWeb(url: string): Promise<ScanFromUrlResult> {
  if (typeof document === "undefined") {
    return { ok: false, reason: "decode" };
  }
  try {
    // Fetch as blob to bypass canvas tainting where the server allows it.
    const res = await fetch(url, { mode: "cors" });
    if (!res.ok) {
      return {
        ok: false,
        reason: "fetch",
        message: `HTTP ${res.status}`,
      };
    }
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    try {
      const img = new window.Image();
      img.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("image load failed"));
        img.src = objectUrl;
      });
      const maxSide = 1024;
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return { ok: false, reason: "decode" };
      ctx.drawImage(img, 0, 0, w, h);
      const imageData = ctx.getImageData(0, 0, w, h);
      const { default: jsQR } = await import("jsqr");
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      if (code?.data) return { ok: true, data: code.data };
      return { ok: false, reason: "noQr" };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch (e) {
    return {
      ok: false,
      reason: "fetch",
      message: e instanceof Error ? e.message : String(e),
    };
  }
}

async function decodeOnNative(url: string): Promise<ScanFromUrlResult> {
  // Download the image into the cache directory, then let expo-camera decode it.
  try {
    const ext = (url.split("?")[0].match(/\.([a-z0-9]{2,5})$/i)?.[1] || "png").toLowerCase();
    const target = `${FileSystem.cacheDirectory}qr-url-${Date.now()}.${ext}`;
    const { uri, status } = await FileSystem.downloadAsync(url, target);
    if (status >= 400) {
      return { ok: false, reason: "fetch", message: `HTTP ${status}` };
    }
    try {
      const results = await Camera.scanFromURLAsync(uri, ["qr"]);
      const first = results?.[0]?.data;
      if (first) return { ok: true, data: first };
      return { ok: false, reason: "noQr" };
    } catch (e) {
      return {
        ok: false,
        reason: "decode",
        message: e instanceof Error ? e.message : String(e),
      };
    } finally {
      FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
    }
  } catch (e) {
    return {
      ok: false,
      reason: "fetch",
      message: e instanceof Error ? e.message : String(e),
    };
  }
}

export async function scanQrFromUrl(url: string): Promise<ScanFromUrlResult> {
  const trimmed = url.trim();
  if (!isValidImageUrl(trimmed)) {
    return { ok: false, reason: "invalid" };
  }
  return Platform.OS === "web" ? decodeOnWeb(trimmed) : decodeOnNative(trimmed);
}
