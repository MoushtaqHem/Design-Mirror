import * as Contacts from "expo-contacts";
import { Platform } from "react-native";

import type { VCardData } from "./vcard";

export type SaveContactResult =
  | { ok: true; mode: "added" | "downloaded" }
  | { ok: false; reason: "permission" | "error"; message?: string };

function buildVCardFile(data: VCardData): string {
  const lines: string[] = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${data.lastName};${data.firstName};;;`,
    `FN:${`${data.firstName} ${data.lastName}`.trim()}`,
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

function safeFileName(name: string): string {
  return (name || "contact").replace(/[^a-z0-9_\-]+/gi, "_").slice(0, 60);
}

export async function saveContact(
  data: VCardData
): Promise<SaveContactResult> {
  const fullName = `${data.firstName} ${data.lastName}`.trim() || "Contact";

  // Web fallback — trigger a .vcf download the OS can hand off to Contacts apps.
  if (Platform.OS === "web") {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return { ok: false, reason: "error", message: "Unsupported environment" };
    }
    try {
      const vcf = buildVCardFile(data);
      const blob = new Blob([vcf], { type: "text/vcard;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${safeFileName(fullName)}.vcf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      return { ok: true, mode: "downloaded" };
    } catch (e) {
      return {
        ok: false,
        reason: "error",
        message: e instanceof Error ? e.message : String(e),
      };
    }
  }

  // Native: request permission and write directly to the address book.
  try {
    const perm = await Contacts.requestPermissionsAsync();
    if (perm.status !== Contacts.PermissionStatus.GRANTED) {
      return { ok: false, reason: "permission" };
    }

    const contact: Contacts.Contact = {
      contactType: Contacts.ContactTypes.Person,
      name: fullName,
      firstName: data.firstName || undefined,
      lastName: data.lastName || undefined,
      jobTitle: data.jobTitle || undefined,
      company: data.companyName || undefined,
      phoneNumbers: [
        ...(data.mobile
          ? [
              {
                label: Contacts.PhoneNumberLabel.Mobile,
                number: data.mobile,
                isPrimary: true,
              },
            ]
          : []),
        ...(data.officePhone
          ? [
              {
                label: Contacts.PhoneNumberLabel.Work,
                number: data.officePhone,
              },
            ]
          : []),
      ],
      emails: data.email
        ? [
            {
              label: Contacts.EmailLabel.Work,
              email: data.email,
              isPrimary: true,
            },
          ]
        : undefined,
      urlAddresses: data.website
        ? [{ label: Contacts.UrlLabel.Work, url: data.website }]
        : undefined,
      addresses: data.address
        ? [
            {
              label: Contacts.AddressLabel.Work,
              street: data.address,
              poBox: data.poBox || undefined,
            },
          ]
        : undefined,
    } as Contacts.Contact;

    await Contacts.addContactAsync(contact);
    return { ok: true, mode: "added" };
  } catch (e) {
    return {
      ok: false,
      reason: "error",
      message: e instanceof Error ? e.message : String(e),
    };
  }
}
