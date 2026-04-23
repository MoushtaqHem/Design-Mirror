export interface VCardData {
  firstName: string;
  lastName: string;
  jobTitle?: string;
  mobile?: string;
  officePhone?: string;
  email?: string;
  companyName?: string;
  website?: string;
  address?: string;
  poBox?: string;
}

export function buildVCard(data: VCardData): string {
  const lines: string[] = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${data.lastName};${data.firstName};;;`,
    `FN:${data.firstName} ${data.lastName}`.trim(),
  ];
  if (data.jobTitle) lines.push(`TITLE:${data.jobTitle}`);
  if (data.companyName) lines.push(`ORG:${data.companyName}`);
  if (data.mobile) lines.push(`TEL;TYPE=CELL:${data.mobile}`);
  if (data.officePhone) lines.push(`TEL;TYPE=WORK,VOICE:${data.officePhone}`);
  if (data.email) lines.push(`EMAIL:${data.email}`);
  if (data.website) lines.push(`URL:${data.website}`);
  if (data.address) {
    const addr = data.poBox ? `${data.address}, ${data.poBox}` : data.address;
    lines.push(`ADR;TYPE=WORK:;;${addr};;;;`);
  }
  lines.push("END:VCARD");
  return lines.join("\n");
}

export function parseVCard(raw: string): VCardData | null {
  if (!/BEGIN:VCARD/i.test(raw)) return null;
  const get = (key: string) => {
    const m = raw.match(new RegExp(`^${key}[^:]*:(.+)$`, "im"));
    return m?.[1]?.trim();
  };
  const fn = get("FN") ?? "";
  const [firstName = "", lastName = ""] = fn.split(/\s+/);
  return {
    firstName,
    lastName,
    jobTitle: get("TITLE"),
    companyName: get("ORG"),
    mobile: raw.match(/TEL[^:]*CELL[^:]*:(.+)/i)?.[1]?.trim(),
    officePhone: raw.match(/TEL[^:]*WORK[^:]*:(.+)/i)?.[1]?.trim(),
    email: get("EMAIL"),
    website: get("URL"),
    address: raw.match(/ADR[^:]*:;;([^;]+)/i)?.[1]?.trim(),
  };
}

export function detectQrType(raw: string):
  | "vcard"
  | "url"
  | "wifi"
  | "email"
  | "phone"
  | "text" {
  if (/^BEGIN:VCARD/i.test(raw)) return "vcard";
  if (/^WIFI:/i.test(raw)) return "wifi";
  if (/^mailto:/i.test(raw) || /^[^\s]+@[^\s]+\.[^\s]+$/.test(raw))
    return "email";
  if (/^tel:/i.test(raw)) return "phone";
  if (/^https?:\/\//i.test(raw)) return "url";
  return "text";
}

export function summarizeQr(raw: string): { type: string; title: string } {
  const type = detectQrType(raw);
  if (type === "vcard") {
    const v = parseVCard(raw);
    return {
      type: "vcard",
      title: v ? `${v.firstName} ${v.lastName}`.trim() || "vCard" : "vCard",
    };
  }
  if (type === "wifi") {
    const m = raw.match(/S:([^;]+)/i);
    return { type: "wifi", title: m?.[1] ?? "Wi-Fi Network" };
  }
  if (type === "email") return { type: "email", title: raw.replace(/^mailto:/i, "") };
  if (type === "phone") return { type: "phone", title: raw.replace(/^tel:/i, "") };
  if (type === "url") return { type: "url", title: raw };
  return { type: "text", title: raw.slice(0, 60) };
}

export function formatHistoryDate(ts: number, todayLabel: string): string {
  const d = new Date(ts);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const time = `${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes()
  ).padStart(2, "0")}`;
  if (isToday) return `${todayLabel} • ${time}`;
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${months[d.getMonth()]} ${d.getDate()} • ${time}`;
}
