export type WifiAuth = "WPA" | "WEP" | "nopass";

export interface WifiData {
  ssid: string;
  password: string;
  auth: WifiAuth;
  hidden: boolean;
}

function escapeWifi(value: string): string {
  return value.replace(/([\\;,":])/g, "\\$1");
}

export function buildWifi(data: WifiData): string {
  const ssid = escapeWifi(data.ssid);
  const auth = data.auth;
  const parts = [`WIFI:T:${auth}`, `S:${ssid}`];
  if (auth !== "nopass" && data.password) {
    parts.push(`P:${escapeWifi(data.password)}`);
  }
  if (data.hidden) parts.push("H:true");
  return parts.join(";") + ";;";
}

export function parseWifi(raw: string): WifiData | null {
  if (!/^WIFI:/i.test(raw)) return null;
  const body = raw.replace(/^WIFI:/i, "").replace(/;;\s*$/, "");
  const fields: Record<string, string> = {};
  let key = "";
  let val = "";
  let readingKey = true;
  let escaped = false;
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (escaped) {
      val += c;
      escaped = false;
      continue;
    }
    if (c === "\\") {
      escaped = true;
      continue;
    }
    if (readingKey) {
      if (c === ":") {
        readingKey = false;
        val = "";
      } else {
        key += c;
      }
    } else {
      if (c === ";") {
        fields[key.toUpperCase()] = val;
        key = "";
        val = "";
        readingKey = true;
      } else {
        val += c;
      }
    }
  }
  if (key && !readingKey) fields[key.toUpperCase()] = val;
  const auth = (fields.T || "nopass").toUpperCase();
  return {
    ssid: fields.S || "",
    password: fields.P || "",
    auth: (auth === "WPA" || auth === "WEP" ? auth : "nopass") as WifiAuth,
    hidden: /^true$/i.test(fields.H || ""),
  };
}
