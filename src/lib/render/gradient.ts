import { rng } from "@/lib/cn";
import { drawGrain } from "@/lib/export";

export type GradStyle = "mesh" | "aurora" | "silk" | "glow";
export type GradAspect = "16:9" | "4:3" | "1:1" | "4:5" | "9:16";

/** A colour point. x, y are fractions of the frame; size is the reach of its colour, in % of the frame. */
export type GradPoint = { x: number; y: number; color: string; size: number };

export type GradParams = {
  style: GradStyle;
  points: GradPoint[];
  /** the colour under and between the points */
  base: string;
  /** how much of the base shows between points (0 = points fill everything) */
  baseShow: number;
  softness: number;
  warp: number;
  detail: number;
  motion: number;
  speed: 1 | 2 | 3;
  saturation: number;
  brightness: number;
  grain: number;
  aspect: GradAspect;
  palette: string;
};

export const gradStyles: { id: GradStyle; label: string; note: string }[] = [
  { id: "mesh", label: "Mesh", note: "Soft colour fields that melt into each other" },
  { id: "aurora", label: "Aurora", note: "Long flowing bands of light" },
  { id: "silk", label: "Silk", note: "Folded, satin-like ribbons" },
  { id: "glow", label: "Glow", note: "Lights glowing out of the base colour" },
];

export const gradAspects: { id: GradAspect; w: number; h: number }[] = [
  { id: "16:9", w: 3840, h: 2160 },
  { id: "4:3", w: 3200, h: 2400 },
  { id: "1:1", w: 2880, h: 2880 },
  { id: "4:5", w: 2560, h: 3200 },
  { id: "9:16", w: 2160, h: 3840 },
];

type Palette = { id: string; name: string; base: string; colors: string[] };

/** Curated palettes. Each lays its colours out in the same well-balanced arrangement. */
export const gradPalettes: Palette[] = [
  { id: "aurora", name: "Aurora", base: "#0A0F2C", colors: ["#6E44FF", "#00D1FF", "#9CFFB4", "#FF5DA2", "#1B1464"] },
  { id: "peach", name: "Peach", base: "#FFE9DC", colors: ["#FF8A80", "#FF5E7E", "#FFC9A3", "#FFF4EA", "#FFB199"] },
  { id: "ocean", name: "Ocean", base: "#03172A", colors: ["#0077B6", "#00B4D8", "#90E0EF", "#023E8A", "#48CAE4"] },
  { id: "lilac", name: "Lilac", base: "#F4F0FF", colors: ["#B8A4F0", "#8B6CF6", "#F3A8F5", "#E0E7FF", "#C9B8FF"] },
  { id: "ember", name: "Ember", base: "#150804", colors: ["#FF4A1C", "#FF9F1C", "#FFD166", "#7A0C2E", "#FF6B3D"] },
  { id: "mint", name: "Mint", base: "#002223", colors: ["#56C8AD", "#16E19A", "#B6E7DB", "#0B5C55", "#E2F5F1"] },
  { id: "holo", name: "Holo", base: "#EEF2FF", colors: ["#FFB3E6", "#A8E2FF", "#FFF1A8", "#C8B6FF", "#B5FFE1"] },
  { id: "citrus", name: "Citrus", base: "#FFF7DD", colors: ["#FFD93D", "#FF9F43", "#8FD14F", "#00BFA6", "#FFE8A3"] },
  { id: "signal", name: "Signal", base: "#05051A", colors: ["#2F4BFF", "#B9CCFF", "#FF4A1C", "#1A1A6E", "#7D8CFF"] },
  { id: "mono", name: "Mono", base: "#0B0B0C", colors: ["#3A3A40", "#9A9AA2", "#E4E4E8", "#1E1E22", "#C4C4CA"] },
];

/** The arrangement every palette starts from: three large fields and two accents. */
const LAYOUT: Omit<GradPoint, "color">[] = [
  { x: 0.18, y: 0.22, size: 62 },
  { x: 0.82, y: 0.18, size: 56 },
  { x: 0.62, y: 0.78, size: 64 },
  { x: 0.2, y: 0.86, size: 46 },
  { x: 0.5, y: 0.46, size: 34 },
];

export function paletteParams(id: string): Pick<GradParams, "points" | "base" | "palette"> {
  const pal = gradPalettes.find((p) => p.id === id) ?? gradPalettes[0];
  return { palette: pal.id, base: pal.base, points: pal.colors.map((color, i) => ({ ...LAYOUT[i % LAYOUT.length], color })) };
}

export const defaultGradParams: GradParams = {
  style: "mesh",
  ...paletteParams("aurora"),
  baseShow: 10,
  softness: 60,
  warp: 35,
  detail: 40,
  motion: 40,
  speed: 1,
  saturation: 100,
  brightness: 100,
  grain: 8,
  aspect: "16:9",
};

/** New positions and sizes for the same colours. */
export function shufflePoints(points: GradPoint[], seed: number): GradPoint[] {
  const r = rng(seed);
  return points.map((p) => ({ ...p, x: 0.08 + r() * 0.84, y: 0.08 + r() * 0.84, size: Math.round(30 + r() * 40) }));
}

/* ───────────── colour (OKLab: blends stay vivid, never muddy) ───────────── */

type Lab = [number, number, number];
const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGam = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function hexToLab(hex: string): Lab {
  const n = parseInt(hex.replace("#", "").padEnd(6, "0").slice(0, 6), 16);
  const r = toLin(((n >> 16) & 255) / 255);
  const g = toLin(((n >> 8) & 255) / 255);
  const b = toLin((n & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

function labToRgb(L: number, A: number, B: number, out: Uint8ClampedArray, i: number) {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  out[i] = 255 * toGam(Math.max(0, Math.min(1, 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)));
  out[i + 1] = 255 * toGam(Math.max(0, Math.min(1, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s)));
  out[i + 2] = 255 * toGam(Math.max(0, Math.min(1, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)));
  out[i + 3] = 255;
}

/* ───────────── render ───────────── */

/** One full motion cycle, in seconds: exports of this length loop seamlessly. */
export const GRAD_LOOP = 12;

let field: HTMLCanvasElement | null = null;

/**
 * The colour field is computed on a small grid (smooth by nature) and scaled up with high-quality
 * filtering; grain on top, at full resolution, keeps 8-bit banding out of the large soft areas.
 */
export function drawGradient(ctx: CanvasRenderingContext2D, p: GradParams, w: number, h: number, t: number) {
  const gw = Math.round(Math.min(960, Math.max(160, w / 4)));
  const gh = Math.max(1, Math.round((gw * h) / w));
  field ??= document.createElement("canvas");
  if (field.width !== gw || field.height !== gh) {
    field.width = gw;
    field.height = gh;
  }
  const fctx = field.getContext("2d")!;
  const img = fctx.createImageData(gw, gh);
  const out = img.data;

  const ar = w / h;
  const phase = (2 * Math.PI * t * p.speed) / GRAD_LOOP;
  const move = (p.motion / 100) * 0.06;
  const base = hexToLab(p.base);
  const sat = p.saturation / 100;
  const bright = (p.brightness - 100) / 250;
  // reach of each colour: softness widens the blend between neighbours
  const soft = 0.22 + (p.softness / 100) * 0.42;
  const warp = (p.warp / 100) * (p.style === "silk" ? 0.16 : p.style === "aurora" ? 0.2 : 0.26);
  const freq = 1.2 + (p.detail / 100) * 5;
  const show = p.style === "glow" ? 0.35 + (p.baseShow / 100) * 2 : (p.baseShow / 100) * 0.6;

  // points drift on small closed orbits, so the loop is seamless
  const pts = p.points.map((q, i) => {
    const lab = hexToLab(q.color);
    const r = (q.size / 100) * soft;
    return {
      x: (q.x + move * Math.sin(phase + i * 1.9)) * ar,
      y: q.y + move * Math.cos(phase * (i % 2 ? 1 : -1) + i * 2.3),
      // aurora fields stretch sideways into bands
      ix: 1 / (r * r * (p.style === "aurora" ? 6 : p.style === "glow" ? 1.2 : 1)),
      iy: 1 / (r * r * (p.style === "aurora" ? 0.3 : p.style === "glow" ? 1.2 : 1)),
      L: lab[0],
      A: lab[1],
      B: lab[2],
    };
  });

  let i = 0;
  for (let yy = 0; yy < gh; yy++) {
    for (let xx = 0; xx < gw; xx++, i += 4) {
      let u = ((xx + 0.5) / gw) * ar;
      let v = (yy + 0.5) / gh;
      // domain warp: the space itself flows, which turns circles into organic shapes
      if (warp > 0) {
        const a = Math.sin(v * freq + phase + Math.sin(u * freq * 0.7 - phase));
        const b = Math.cos(u * freq * 0.9 - phase + Math.cos(v * freq * 1.3 + phase));
        u += warp * a;
        v += warp * (p.style === "aurora" ? 1.6 : 1) * b;
        if (p.style === "silk") {
          // a swirl whose twist ripples outward folds the colours into ribbons
          const dx = u - ar / 2;
          const dy = v - 0.5;
          const ang = warp * 9 * Math.sin(Math.hypot(dx, dy) * freq * 0.9 - phase);
          const cs = Math.cos(ang);
          const sn = Math.sin(ang);
          u = ar / 2 + dx * cs - dy * sn;
          v = 0.5 + dx * sn + dy * cs;
        }
      }
      let sw = 0;
      let L = 0;
      let A = 0;
      let B = 0;
      for (const q of pts) {
        const dx = u - q.x;
        const dy = v - q.y;
        const k = Math.exp(-(dx * dx * q.ix + dy * dy * q.iy));
        sw += k;
        L += k * q.L;
        A += k * q.A;
        B += k * q.B;
      }
      let cL = base[0];
      let cA = base[1];
      let cB = base[2];
      if (sw > 1e-6) {
        // how much the points cover this spot; the rest is base colour
        const cover = p.style === "glow" ? 1 - Math.exp(-sw / show) : sw / (sw + show + 1e-4);
        cL += (L / sw - cL) * cover;
        cA += (A / sw - cA) * cover;
        cB += (B / sw - cB) * cover;
      }
      if (p.style === "silk") {
        // satin sheen: soft highlights and shadows along the folds
        const f = Math.sin((u * 0.9 + v * 1.2) * freq * 1.1 + phase);
        cL += 0.08 * f * f * f;
      }
      if (p.style === "glow") {
        // light adds up where glows overlap
        cL += 0.06 * Math.max(0, sw - 1);
      }
      labToRgb(Math.max(0, cL + bright), cA * sat, cB * sat, out, i);
    }
  }
  fctx.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(field, 0, 0, w, h);
  ctx.restore();
  drawGrain(ctx, w, h, p.grain / 100);
}

/* ───────────── outputs ───────────── */

/** An approximate CSS version: one radial gradient per point over the base colour. */
export function gradientCss(p: GradParams) {
  const layers = p.points.map((q) => `radial-gradient(at ${Math.round(q.x * 100)}% ${Math.round(q.y * 100)}%, ${q.color} 0px, transparent ${Math.round(q.size * (0.6 + p.softness / 120))}%)`);
  return `background-color: ${p.base};\nbackground-image:\n  ${layers.join(",\n  ")};`;
}

/** Dominant colours of a picture and where they sit, as gradient points. */
export async function pointsFromImage(file: File): Promise<{ base: string; points: GradPoint[] } | null> {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return null;
  const S = 64;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = Math.max(1, Math.round((S * bmp.height) / bmp.width));
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(bmp, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height).data;
  const bins = new Map<number, { n: number; r: number; g: number; b: number; x: number; y: number }>();
  for (let yy = 0; yy < c.height; yy++)
    for (let xx = 0; xx < c.width; xx++) {
      const i = (yy * c.width + xx) * 4;
      const key = ((d[i] >> 5) << 6) | ((d[i + 1] >> 5) << 3) | (d[i + 2] >> 5);
      const e = bins.get(key) ?? { n: 0, r: 0, g: 0, b: 0, x: 0, y: 0 };
      e.n++;
      e.r += d[i];
      e.g += d[i + 1];
      e.b += d[i + 2];
      e.x += xx / c.width;
      e.y += yy / c.height;
      bins.set(key, e);
    }
  const hex = (e: { n: number; r: number; g: number; b: number }) => "#" + [e.r, e.g, e.b].map((v) => Math.round(v / e.n).toString(16).padStart(2, "0")).join("").toUpperCase();
  const sorted = [...bins.values()].sort((a, b) => b.n - a.n);
  if (!sorted.length) return null;
  // the commonest colour becomes the base; then up to five clearly different ones become points
  const picked: typeof sorted = [];
  for (const e of sorted.slice(1)) {
    const lab = hexToLab(hex(e));
    const far = [sorted[0], ...picked].every((o) => {
      const ol = hexToLab(hex(o));
      return Math.hypot(lab[0] - ol[0], lab[1] - ol[1], lab[2] - ol[2]) > 0.09;
    });
    if (far) picked.push(e);
    if (picked.length === 5) break;
  }
  const total = c.width * c.height;
  return {
    base: hex(sorted[0]),
    points: picked.map((e) => ({ x: e.x / e.n, y: e.y / e.n, color: hex(e), size: Math.round(Math.min(70, 32 + (e.n / total) * 160)) })),
  };
}
