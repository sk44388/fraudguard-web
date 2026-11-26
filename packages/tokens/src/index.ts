export const color = {
  bg: "#0A111E",
  bgSunken: "#070C16",
  surface: "#0F1828",
  surfaceRaised: "#142035",
  line: "#1C2A42",
  lineStrong: "#283A59",
  text: "#E4EAF3",
  textMuted: "#97A4BA",
  textFaint: "#66748C",
  accent: "#4FC3DA",
  accentInk: "#06222A",
  accentSoft: "#11313B",
  low: "#58B48C",
  lowSoft: "#13291F",
  medium: "#E1A73E",
  mediumSoft: "#2E2410",
  high: "#E8634F",
  highSoft: "#331611",
  focus: "#9BE3F0",
} as const;

export const font = {
  sans: "'IBM Plex Sans', system-ui, sans-serif",
  mono: "'IBM Plex Mono', ui-monospace, monospace",
} as const;

export const radius = { sm: 3, md: 5, lg: 8 } as const;

export const space = [0, 4, 8, 12, 16, 20, 24, 32, 40, 56, 72] as const;

export type BandKey = "low" | "medium" | "high";

export const band: Record<BandKey, { fg: string; bg: string }> = {
  low: { fg: color.low, bg: color.lowSoft },
  medium: { fg: color.medium, bg: color.mediumSoft },
  high: { fg: color.high, bg: color.highSoft },
};
