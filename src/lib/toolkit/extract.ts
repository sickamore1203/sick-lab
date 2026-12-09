"use client";

import { nearestFont } from "./fonts";
import { contrast, hexToRgb, lum, mix, saturation, toHex } from "./theme";
import { monogram, normalizeBrand } from "./defaults";
import type { Brand, SourceSignals } from "./types";

/* Turning raw signals (a website, a brand book PDF) into a brand — without AI. */

function hue(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (!d) return 0;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}
const hueGap = (a: string, b: string) => {
  const d = Math.abs(hue(a) - hue(b));
  return Math.min(d, 360 - d);
};
const distance = (a: string, b: string) => {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
};

/** primary / secondary / accent / ink / paper from a weighted palette. */
export function paletteFrom(colors: SourceSignals["colors"], fallback: Brand["colors"]): Brand["colors"] {
  const chroma = colors.filter((c) => saturation(c.hex) > 0.28 && lum(c.hex) > 0.015 && lum(c.hex) < 0.8);
  const named = chroma.find((c) => c.named && /theme|primary|brand|main/.test(c.named));
  const primary = (named ?? chroma[0])?.hex ?? fallback.primary;
  const others = chroma.filter((c) => distance(c.hex, primary) > 60);
  const accent = [...others].sort((a, b) => hueGap(b.hex, primary) * Math.sqrt(b.weight) - hueGap(a.hex, primary) * Math.sqrt(a.weight))[0]?.hex;
  const secondary = others.find((c) => c.hex !== accent)?.hex ?? mix(primary, "#FFFFFF", 0.65);
  const neutrals = colors.filter((c) => saturation(c.hex) <= 0.28 || lum(c.hex) < 0.015 || lum(c.hex) > 0.8);
  const ink = neutrals.filter((c) => lum(c.hex) < 0.04).sort((a, b) => b.weight - a.weight)[0]?.hex ?? "#111214";
  const paper = neutrals.filter((c) => lum(c.hex) > 0.82).sort((a, b) => b.weight - a.weight)[0]?.hex ?? "#FAFAF7";
  return {
    primary,
    secondary,
    accent: accent && contrast(accent, primary) > 1.3 ? accent : rotateFrom(primary),
    ink,
    paper,
  };
}

/** a warm/cool counterpoint when the source only has one colour */
function rotateFrom(hex: string) {
  const [r, g, b] = hexToRgb(hex);
  return toHex(255 - r * 0.4, 140 + (g - 128) * 0.2, 60 + b * 0.15);
}

const titleName = (s?: string) => (s ?? "").split(/\s[|–—:·-]\s|\s[|]\s?/)[0]?.trim() ?? "";

export function brandFromSignals(sig: SourceSignals, base: Brand): Brand {
  const host = sig.url ? new URL(sig.url).hostname.replace(/^www\./, "") : "";
  const fromHost = host ? host.split(".")[0].replace(/^\w/, (c) => c.toUpperCase()) : "";
  const name = ((sig.kind === "pdf" ? sig.headline : sig.siteName || titleName(sig.title)) || fromHost || base.name).trim().slice(0, 60);
  // a different company: drop the previous brand's words, keep nothing that could leak into the new copy
  if (name.toLowerCase() !== base.name.toLowerCase())
    base = { ...base, tagline: "", description: "", industry: "", audience: "", voice: "", notes: "", website: "", email: "", logo: null, logoLum: null, image: null };
  const fonts = sig.fonts.map((f, i) => nearestFont(f, i === 0 ? "heading" : "body")).filter(Boolean) as string[];
  const desc = sig.description || "";
  const tagline = sig.kind === "website" && sig.headline && sig.headline.length <= 80 && sig.headline !== name ? sig.headline : base.tagline;
  return normalizeBrand({
    ...base,
    name,
    mark: monogram(name),
    tagline,
    description: desc || base.description,
    website: host || base.website,
    colors: sig.colors.length ? paletteFrom(sig.colors, base.colors) : base.colors,
    fonts: { heading: fonts[0] ?? base.fonts.heading, body: fonts[1] ?? fonts[0] ?? base.fonts.body },
    logo: sig.logo ?? base.logo,
    image: sig.image ?? base.image,
  });
}

/** Average lightness of the opaque pixels of an image (0–1). */
export async function imageLum(src: string): Promise<number | null> {
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    await img.decode();
    const w = 64;
    const h = Math.max(1, Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * w)) || 64;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    let sum = 0;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) continue;
      sum += lum(toHex(d[i], d[i + 1], d[i + 2]));
      n++;
    }
    // a fully opaque square (a photo or a boxed logo) shouldn't be knocked out
    if (!n || n > d.length / 4 - 4) return null;
    return Math.sqrt(sum / n);
  } catch {
    return null;
  }
}

/** Read an image file as a data URL, downscaling large bitmaps. */
export async function fileToDataUrl(file: File, maxSide = 1600): Promise<string> {
  const raw = await new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(file);
  });
  if (file.type === "image/svg+xml" || file.type === "image/gif") return raw;
  const img = new Image();
  img.src = raw;
  await img.decode();
  const s = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  if (s === 1 && raw.length < 1_200_000) return raw;
  const c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * s);
  c.height = Math.round(img.naturalHeight * s);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return file.type === "image/png" ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", 0.86);
}

/* ───────────── brand book PDF ───────────── */

type TextItem = { str: string; transform: number[]; fontName: string };

/** Text, palette, fonts and the cover headline of a brand book — parsed in the browser. */
export async function readPdf(file: File, onProgress?: (msg: string) => void): Promise<SourceSignals> {
  const pdfjs = await import("pdfjs-dist");
  const g = globalThis as { pdfjsWorker?: unknown };
  if (!g.pdfjsWorker) g.pdfjsWorker = await import("pdfjs-dist/build/pdf.worker.min.mjs");
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), fontExtraProperties: true });
  const doc = await task.promise;
  const pages = Math.min(doc.numPages, 24);
  const texts: string[] = [];
  const colors = new Map<string, { w: number; named?: string }>();
  const fontNames = new Map<string, number>();
  let headline = "";
  let headFontId = "";
  let headFont = "";
  for (let p = 1; p <= pages; p++) {
    onProgress?.(`Reading page ${p} of ${pages}…`);
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const items = content.items.filter((i): i is TextItem & typeof i => "str" in i);
    texts.push(items.map((i) => i.str).join(" ").replace(/\s+/g, " "));
    if (p === 1) {
      const big = [...items].filter((i) => i.str.trim().length > 1).sort((a, b) => Math.abs(b.transform[3]) - Math.abs(a.transform[3]));
      const size = Math.abs(big[0]?.transform[3] ?? 0);
      headFontId = big[0]?.fontName ?? "";
      headline = big.filter((i) => Math.abs(i.transform[3]) >= size * 0.92).map((i) => i.str.trim()).join(" ").slice(0, 80);
    }
    // colour swatches: render small and count flat colours
    if (p <= 10) {
      const vp = page.getViewport({ scale: 0.45 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(vp.width);
      canvas.height = Math.ceil(vp.height);
      await page.render({ canvas, viewport: vp }).promise;
      countPixels(canvas, colors);
      for (const name of new Set(items.map((i) => i.fontName))) {
        try {
          const f = page.commonObjs.get(name) as { name?: string } | undefined;
          const real = f?.name?.replace(/^[A-Z]{6}\+/, "").replace(/[-,](Regular|Bold|Medium|Light|Book|SemiBold|Semibold|Black|Italic|Heavy|Thin|ExtraBold|Roman).*$/i, "").replace(/([a-z])([A-Z])/g, "$1 $2");
          if (real) fontNames.set(real, (fontNames.get(real) ?? 0) + items.filter((i) => i.fontName === name).length);
          if (real && p === 1 && name === headFontId) headFont = real;
        } catch {
          /* fonts not loaded for this page */
        }
      }
    }
    page.cleanup();
  }
  const text = texts.join("\n").slice(0, 30000);
  // hex codes printed in the book are the strongest signal of all
  for (const m of text.matchAll(/#([0-9a-f]{6})\b/gi)) {
    const h = "#" + m[1].toUpperCase();
    const c = colors.get(h) ?? { w: 0 };
    c.w += 5000;
    c.named ??= "stated";
    colors.set(h, c);
  }
  await task.destroy();
  return {
    kind: "pdf",
    title: file.name.replace(/\.pdf$/i, ""),
    headline,
    colors: [...colors.entries()].map(([hex, c]) => ({ hex, weight: c.w, named: c.named })).sort((a, b) => b.weight - a.weight).slice(0, 18),
    // the cover headline's face leads (heading), then the most used face (body)
    fonts: [...new Set([headFont, ...[...fontNames.entries()].sort((a, b) => b[1] - a[1]).map(([f]) => f)].filter(Boolean))].slice(0, 6),
    text,
  };
}

function countPixels(canvas: HTMLCanvasElement, out: Map<string, { w: number; named?: string }>) {
  const d = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i < d.length; i += 16) {
    const key = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3);
    const b = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    b.n++;
    b.r += d[i];
    b.g += d[i + 1];
    b.b += d[i + 2];
    buckets.set(key, b);
  }
  const total = d.length / 16;
  for (const b of buckets.values()) {
    if (b.n / total < 0.004) continue;
    const hex = toHex(b.r / b.n, b.g / b.n, b.b / b.n);
    const c = out.get(hex) ?? { w: 0 };
    c.w += Math.round((b.n / total) * 1000);
    out.set(hex, c);
  }
}

/** One text block for the AI from whatever the source gave us. */
export function sourceText(sig: SourceSignals | null, extra = "") {
  if (!sig) return extra;
  return [
    sig.kind === "website" ? `Website: ${sig.url}` : sig.kind === "pdf" ? `Brand book: ${sig.title}` : "",
    sig.title && `Title: ${sig.title}`,
    sig.siteName && `Site name: ${sig.siteName}`,
    sig.description && `Meta description: ${sig.description}`,
    sig.headline && `Main headline: ${sig.headline}`,
    sig.colors.length && `Measured palette (most used first): ${sig.colors.slice(0, 12).map((c) => c.hex + (c.named ? ` (${c.named})` : "")).join(", ")}`,
    sig.fonts.length && `Detected fonts: ${sig.fonts.join(", ")}`,
    sig.text && `Text:\n${sig.text}`,
    extra,
  ]
    .filter(Boolean)
    .join("\n");
}
