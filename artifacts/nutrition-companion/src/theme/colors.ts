/** Brand palette. Components read these through `theme`, never as raw hex. */
export const colors = {
  forest: "#1F4D3A",
  forestDeep: "#143628",
  forestSoft: "#2F6B52",
  mint: "#CFEBDD",
  mintSoft: "#E8F4EC",
  mintAccent: "#7FC8A9",

  background: "#FAF7F1",
  surface: "#FFFFFF",
  surfaceAlt: "#F3EFE6",
  border: "#E9E4D8",

  text: "#232826",
  textMuted: "#6B736F",
  textSubtle: "#9AA19C",
  onPrimary: "#FFFFFF",
  onPrimaryMuted: "rgba(255,255,255,0.72)",
  onPrimarySurface: "rgba(255,255,255,0.14)",
  onPrimaryTrack: "rgba(255,255,255,0.18)",
  scrim: "rgba(20,54,40,0.45)",

  protein: "#1F4D3A",
  carbs: "#D9A441",
  fat: "#D4775C",
  water: "#5FA8C4",

  warning: "#B7791F",
  warningSoft: "#FBF1DC",
  danger: "#B4493A",
  dangerSoft: "#F9E7E3",
} as const;

export type ColorName = keyof typeof colors;
