import type { TextStyle } from "react-native";

let currentLang: "en" | "ar" = "en";

export function setFontLang(lang: "en" | "ar") {
  currentLang = lang;
}

export function getFontLang() {
  return currentLang;
}

const interToCairo: Record<string, string> = {
  Inter_400Regular: "Cairo_400Regular",
  Inter_500Medium: "Cairo_500Medium",
  Inter_600SemiBold: "Cairo_600SemiBold",
  Inter_700Bold: "Cairo_700Bold",
};

export function mapFont(family?: string): string | undefined {
  if (currentLang !== "ar" || !family) return family;
  return interToCairo[family] ?? family;
}

export function mapStyle(style: any): any {
  if (currentLang !== "ar" || !style) return style;
  if (Array.isArray(style)) return style.map(mapStyle);
  if (typeof style !== "object") return style;
  const s = style as TextStyle;
  if (s.fontFamily && interToCairo[s.fontFamily as string]) {
    return { ...s, fontFamily: interToCairo[s.fontFamily as string] };
  }
  return style;
}
