import * as FileSystem from "expo-file-system/legacy";
import * as ImageManipulator from "expo-image-manipulator";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";

import type { VCardData } from "./vcard";

/**
 * Resolve a high-resolution PNG data URL from a react-native-qrcode-svg ref.
 *
 * The QR component's `toDataURL` returns a base64 PNG (without the
 * "data:image/png;base64," prefix). The caller must render the QR at a high
 * `size` prop to get a sharp image (we use a hidden 1024px QR for export).
 */
export function qrToBase64(qrRef: { toDataURL: (cb: (data: string) => void) => void } | null): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!qrRef) {
      reject(new Error("QR ref not ready"));
      return;
    }
    try {
      qrRef.toDataURL((data) => {
        if (data) resolve(data);
        else reject(new Error("Empty QR data"));
      });
    } catch (e) {
      reject(e);
    }
  });
}

function sanitize(name: string) {
  return (name || "AuraScan").replace(/[^A-Za-z0-9_-]+/g, "_").slice(0, 40) || "AuraScan";
}

function triggerWebDownload(dataUrl: string, filename: string) {
  if (typeof document === "undefined") return;
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

async function pngBase64ToJpegBase64(pngBase64: string): Promise<string> {
  if (Platform.OS === "web") {
    return await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("no canvas"));
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL("image/jpeg", 0.95).split(",")[1] ?? "");
      };
      img.onerror = () => reject(new Error("img decode"));
      img.src = `data:image/png;base64,${pngBase64}`;
    });
  }
  const tmp = `${FileSystem.cacheDirectory}qr_tmp_${Date.now()}.png`;
  await FileSystem.writeAsStringAsync(tmp, pngBase64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const result = await ImageManipulator.manipulateAsync(tmp, [], {
    compress: 0.95,
    format: ImageManipulator.SaveFormat.JPEG,
    base64: true,
  });
  return result.base64 ?? "";
}

/**
 * Save the QR PNG to a shareable file (or trigger browser download on web).
 */
export async function saveQrAsPng(pngBase64: string, name: string) {
  const filename = `${sanitize(name)}_QR.png`;
  if (Platform.OS === "web") {
    triggerWebDownload(`data:image/png;base64,${pngBase64}`, filename);
    return;
  }
  const uri = `${FileSystem.cacheDirectory}${filename}`;
  await FileSystem.writeAsStringAsync(uri, pngBase64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: "image/png",
      dialogTitle: filename,
      UTI: "public.png",
    });
  }
}

export async function saveQrAsJpg(pngBase64: string, name: string) {
  const filename = `${sanitize(name)}_QR.jpg`;
  const jpgBase64 = await pngBase64ToJpegBase64(pngBase64);
  if (Platform.OS === "web") {
    triggerWebDownload(`data:image/jpeg;base64,${jpgBase64}`, filename);
    return;
  }
  const uri = `${FileSystem.cacheDirectory}${filename}`;
  await FileSystem.writeAsStringAsync(uri, jpgBase64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: "image/jpeg",
      dialogTitle: filename,
      UTI: "public.jpeg",
    });
  }
}

function escapeHtml(s: string): string {
  return (s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildPdfHtml(opts: {
  pngBase64: string;
  title: string;
  vcard: VCardData | null;
  rawText?: string;
}): string {
  const { pngBase64, title, vcard, rawText } = opts;
  const detailRow = (label: string, value?: string) =>
    value
      ? `<tr><td class="lbl">${escapeHtml(label)}</td><td class="val">${escapeHtml(
          value
        )}</td></tr>`
      : "";

  const detailsTable = vcard
    ? `<table class="details">
         ${detailRow("Job Title", vcard.jobTitle)}
         ${detailRow("Company", vcard.companyName)}
         ${detailRow("Mobile", vcard.mobile)}
         ${detailRow("Office", vcard.officePhone)}
         ${detailRow("Email", vcard.email)}
         ${detailRow("Website", vcard.website)}
         ${detailRow("Address", vcard.address)}
       </table>`
    : rawText
    ? `<div class="raw">${escapeHtml(rawText)}</div>`
    : "";

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title)}</title>
<style>
  @page { size: A4; margin: 24mm; }
  * { box-sizing: border-box; }
  body {
    font-family: -apple-system, "Helvetica Neue", "Segoe UI", Roboto, sans-serif;
    color: #001233;
    background: linear-gradient(180deg, #ffffff 0%, #f5f7fa 100%);
    margin: 0;
    padding: 32px;
  }
  .card {
    max-width: 600px;
    margin: 0 auto;
    border: 2px solid #D4AF37;
    border-radius: 18px;
    padding: 36px 28px;
    background: #ffffff;
    box-shadow: 0 4px 24px rgba(0,18,51,0.08);
  }
  .brand {
    text-align: center;
    color: #D4AF37;
    letter-spacing: 6px;
    font-weight: 700;
    font-size: 14px;
    margin-bottom: 20px;
  }
  .qr-wrap {
    display: flex;
    justify-content: center;
    margin: 12px 0 24px;
  }
  .qr-wrap img {
    width: 240px;
    height: 240px;
    border: 8px solid #ffffff;
    box-shadow: 0 0 0 1px #D4AF37;
    border-radius: 8px;
  }
  h1 {
    text-align: center;
    color: #001233;
    font-size: 26px;
    margin: 0 0 6px;
    letter-spacing: 0.5px;
  }
  .org {
    text-align: center;
    color: #D4AF37;
    font-weight: 700;
    letter-spacing: 3px;
    font-size: 11px;
    margin-bottom: 20px;
  }
  .details {
    width: 100%;
    border-collapse: collapse;
    margin-top: 12px;
  }
  .details td {
    padding: 10px 4px;
    border-bottom: 1px solid #e9edf2;
    vertical-align: top;
    font-size: 13px;
  }
  .lbl {
    width: 110px;
    color: #6b7180;
    text-transform: uppercase;
    font-size: 10px;
    letter-spacing: 1.4px;
    font-weight: 700;
  }
  .val { color: #001233; font-weight: 500; }
  .raw {
    margin-top: 12px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    background: #f5f7fa;
    border: 1px solid #e9edf2;
    border-radius: 8px;
    padding: 14px;
    font-size: 12px;
    word-break: break-all;
  }
  .footer {
    text-align: center;
    color: #6b7180;
    font-size: 10px;
    letter-spacing: 2px;
    margin-top: 28px;
  }
</style>
</head>
<body>
  <div class="card">
    <div class="brand">AURA SCAN</div>
    <div class="qr-wrap">
      <img src="data:image/png;base64,${pngBase64}" alt="QR Code" />
    </div>
    <h1>${escapeHtml(title)}</h1>
    ${vcard?.companyName ? `<div class="org">${escapeHtml(vcard.companyName.toUpperCase())}</div>` : ""}
    ${detailsTable}
    <div class="footer">GENERATED WITH AURA SCAN</div>
  </div>
</body>
</html>`;
}

export async function exportVCardPdf(opts: {
  pngBase64: string;
  title: string;
  vcard: VCardData | null;
  rawText?: string;
}) {
  const html = buildPdfHtml(opts);
  const filename = `${sanitize(opts.title)}_vCard.pdf`;

  if (Platform.OS === "web") {
    // Use the browser print dialog as the closest cross-browser PDF export.
    const w = typeof window !== "undefined" ? window.open("", "_blank") : null;
    if (w) {
      w.document.open();
      w.document.write(html);
      w.document.close();
      setTimeout(() => {
        try {
          w.focus();
          w.print();
        } catch {
          /* ignore */
        }
      }, 400);
    }
    return;
  }

  const { uri } = await Print.printToFileAsync({ html });
  // Rename for a friendlier share filename.
  const target = `${FileSystem.cacheDirectory}${filename}`;
  try {
    await FileSystem.moveAsync({ from: uri, to: target });
  } catch {
    /* fallthrough — share original */
  }
  const finalUri = (await FileSystem.getInfoAsync(target)).exists ? target : uri;
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(finalUri, {
      mimeType: "application/pdf",
      dialogTitle: filename,
      UTI: "com.adobe.pdf",
    });
  }
}
