const palette = {
  royalDeep: "#001233",
  royalBase: "#001640",
  royalSurface: "#0A1F4D",
  royalSurfaceHigh: "#13295C",
  royalSurfaceHigher: "#1B3370",

  gold: "#F2CA50",
  goldDeep: "#D4AF37",
  goldBright: "#FFE088",
  goldGlow: "rgba(242, 202, 80, 0.18)",

  glassFill: "rgba(255, 255, 255, 0.04)",
  glassFillStrong: "rgba(255, 255, 255, 0.08)",
  glassStroke: "rgba(242, 202, 80, 0.18)",
  glassStrokeSoft: "rgba(255, 255, 255, 0.08)",

  text: "#F4F4F9",
  textMuted: "#A8B0C5",
  textSubtle: "#6B7592",
  textGold: "#F2CA50",

  danger: "#FF6B6B",
  success: "#5BD0A0",
};

const colors = {
  light: {
    text: palette.text,
    tint: palette.gold,
    background: palette.royalBase,
    foreground: palette.text,
    card: palette.royalSurface,
    cardForeground: palette.text,
    primary: palette.gold,
    primaryForeground: palette.royalDeep,
    secondary: palette.royalSurfaceHigh,
    secondaryForeground: palette.text,
    muted: palette.royalSurface,
    mutedForeground: palette.textMuted,
    accent: palette.gold,
    accentForeground: palette.royalDeep,
    destructive: palette.danger,
    destructiveForeground: palette.text,
    border: palette.glassStroke,
    input: palette.glassStrokeSoft,

    // Brand-specific tokens
    royalDeep: palette.royalDeep,
    royalBase: palette.royalBase,
    royalSurface: palette.royalSurface,
    royalSurfaceHigh: palette.royalSurfaceHigh,
    royalSurfaceHigher: palette.royalSurfaceHigher,
    gold: palette.gold,
    goldDeep: palette.goldDeep,
    goldBright: palette.goldBright,
    goldGlow: palette.goldGlow,
    glassFill: palette.glassFill,
    glassFillStrong: palette.glassFillStrong,
    glassStroke: palette.glassStroke,
    glassStrokeSoft: palette.glassStrokeSoft,
    textMuted: palette.textMuted,
    textSubtle: palette.textSubtle,
    textGold: palette.textGold,
    success: palette.success,
  },
  radius: 16,
};

export default colors;
