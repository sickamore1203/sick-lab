import type { Brand, Tone } from "./types";

/* ───────────── colour math ───────────── */
export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "").trim();
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  return Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [0, 0, 0];
}
export const toHex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("").toUpperCase();
export function lum(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string) {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
export function mix(a: string, b: string, t: number) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
export function rgba(hex: string, a: number) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
export function saturation(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}
export const isHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v.trim());

/** Pick whichever of `options` reads best on `bg`. */
export function readable(bg: string, options: string[]) {
  return options.reduce((best, c) => (contrast(c, bg) > contrast(best, bg) ? c : best), options[0]);
}

/* ───────────── page themes ───────────── */
export type PageTheme = {
  tone: Tone;
  /** solid colour of the page (for a gradient page, its mid tone: what text sits on) */
  bg: string;
  /** CSS gradient painted over `bg`, when the brand uses gradient surfaces */
  bgImage?: string;
  fg: string;
  muted: string;
  line: string;
  surface: string;
  /** accent that reads on this background */
  accent: string;
  /** text colour on top of `accent` */
  onAccent: string;
  /** placeholder highlight */
  ph: string;
  dark: boolean;
};

/** Resolve the three page tones from a brand palette, guaranteeing legible text and accents. */
export function pageTheme(brand: Brand, tone: Tone): PageTheme {
  const { primary, secondary, accent, ink, paper } = brand.colors;
  const darkInk = lum(ink) < lum(paper) ? ink : paper;
  const lightPaper = lum(ink) < lum(paper) ? paper : ink;
  let bg: string;
  if (tone === "light") bg = lightPaper;
  else if (tone === "dark") bg = lum(darkInk) < 0.08 ? darkInk : mix(darkInk, "#000000", 0.6);
  else bg = primary;
  // a gradient brand page runs from the primary colour into the dark ink; text is set against its mid tone
  const gradient = tone === "brand" && brand.surface === "gradient" && contrast(primary, darkInk) > 1.6;
  if (gradient) bg = mix(primary, darkInk, 0.6);
  const fg = readable(bg, [darkInk, lightPaper, "#FFFFFF", "#0B0B0C"]);
  // the accent must stand out from the page; fall back through the palette
  const candidates = tone === "brand" ? [accent, secondary, fg] : [primary, accent, secondary, fg];
  const acc = candidates.find((c) => contrast(c, bg) >= 2.6 && Math.abs(lum(c) - lum(bg)) > 0.08) ?? fg;
  const onAccent = readable(acc, [darkInk, lightPaper, "#FFFFFF", "#0B0B0C"]);
  const dark = lum(bg) < 0.35;
  return {
    tone,
    bg,
    bgImage: gradient ? `linear-gradient(180deg, ${primary} 0%, ${mix(primary, darkInk, 0.55)} 52%, ${darkInk} 100%)` : undefined,
    fg,
    muted: mix(fg, bg, 0.38),
    line: mix(fg, bg, 0.82),
    surface: mix(bg, fg, dark ? 0.07 : 0.045),
    accent: acc,
    onAccent,
    ph: rgba(acc, dark ? 0.28 : 0.16),
    dark,
  };
}

/** Logo colour treatment for a background: keep as is, or knock out to white / black. */
export function logoFilter(bg: string, logoLum: number | null) {
  if (logoLum == null) return undefined;
  const bgDark = lum(bg) < 0.35;
  // dark or two-tone logos (a bright symbol beside a dark wordmark) go white on dark pages
  if (bgDark && logoLum < 0.45) return "brightness(0) invert(1)";
  if (!bgDark && logoLum > 0.75) return "brightness(0)";
  return undefined;
}
