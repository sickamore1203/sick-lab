"use client";

import { findFont, kitFonts, nearestFont } from "./fonts";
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

/** when the source has one colour, the accent is a deeper or lighter shade of it — never a hue the brand doesn't use */
function rotateFrom(hex: string) {
  return lum(hex) > 0.3 ? mix(hex, "#000000", 0.45) : mix(hex, "#FFFFFF", 0.55);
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
  const tagline = sig.kind === "website" && sig.headline && sig.headline.length <= 80 && sig.headline !== name ? sig.headline : sig.tagline || base.tagline;
  return normalizeBrand({
    ...base,
    name,
    mark: monogram(name),
    tagline,
    description: desc || base.description,
    industry: sig.industry || base.industry,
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

async function openPdf(file: File) {
  const pdfjs = await import("pdfjs-dist");
  const g = globalThis as { pdfjsWorker?: unknown };
  if (!g.pdfjsWorker) g.pdfjsWorker = await import("pdfjs-dist/build/pdf.worker.min.mjs");
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), fontExtraProperties: true });
  return { task, doc: await task.promise };
}

/** Words that name the document rather than the company. */
const GENERIC = /\b(brand|guide|guides|guideline|guidelines|book|books|manual|identity|style|styleguide|edition|version|mini|visual|system|toolkit|logo|playbook|deck|v\d+)\b/i;
const isGeneric = (s: string) => !s.trim() || s.trim().split(/\s+/).every((w) => GENERIC.test(w) || /^[\d.\-–—/|·]+$/.test(w));

/** The company behind a brand book whose cover only says "Brand Guideline". */
function nameFrom(text: string, fileName: string) {
  const votes = new Map<string, number>();
  const vote = (n: string | undefined, w: number) => {
    const v = (n ?? "").replace(/[’']s$/, "").trim();
    if (v && v.length <= 40 && !isGeneric(v)) votes.set(v, (votes.get(v) ?? 0) + w);
  };
  for (const m of text.matchAll(/([A-Z][\w&.+-]*(?: [A-Z][\w&.+-]*){0,2})[’']?s? (?:Brand (?:Guidelines?|Book|Guide|Identity|Manual|Standards)|Style ?Guide|Visual Identity|Identity Guidelines?)/g)) vote(m[1], 3);
  for (const m of text.matchAll(/What is ([A-Z][\w&.+-]*(?: [A-Z][\w&.+-]*)?)\?/g)) vote(m[1], 3);
  for (const m of text.matchAll(/(?:^|[.!?]\s+)([A-Z][\w&.+-]+) (?:is|helps|secures|makes|builds|gives|connects|brings|lets)\b/g)) vote(m[1], 1);
  const fromFile = fileName.replace(/\.pdf$/i, "").split(/[\s_\-.]+/).filter((w) => w && !GENERIC.test(w) && !/^\d+$/.test(w)).join(" ");
  vote(fromFile.replace(/^\w/, (c) => c.toUpperCase()), 2);
  return [...votes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}

/** What the company does, as a brand book states it ("What is X?", "In one line: …", its field). */
const FIELDS: [RegExp, string][] = [
  [/\b(secur\w*|threats?|cyber\w*|breach\w*|malware|phishing|vulnerab\w*|encrypt\w*|firewall|zero[- ]trust|data leak\w*)\b/gi, "Cybersecurity"],
  [/\b(payments?|banking|fintech|lending|wallets?|invest\w*|crypto\w*)\b/gi, "Fintech"],
  [/\b(patients?|clinic\w*|health\w*|medical|care ?givers?|pharma\w*)\b/gi, "Healthcare"],
  [/\b(students?|learn\w*|courses?|teachers?|educat\w*)\b/gi, "Education"],
  [/\b(shop\w*|retail\w*|e-?commerce|checkout|store)\b/gi, "Commerce"],
  [/\b(logistics|shipping|freight|supply[- ]chain|fleet)\b/gi, "Logistics"],
];
function aboutFrom(text: string, name: string) {
  const flat = text.replace(/\s+/g, " ");
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const sentence = name ? flat.match(new RegExp(`\\b${esc} (?:is|are|secures|helps|makes|builds|gives|connects|brings|lets|protects|provides|turns)\\b[^.!?]{8,220}[.!?]`))?.[0] : undefined;
  const line = flat.match(/\b(?:In one line|Tagline|Slogan|Positioning)\s*[:–—-]\s*([^.!?]{4,80})[.!?]?/i)?.[1]?.trim();
  const scores = FIELDS.map(([re, label]) => ({ label, n: flat.match(re)?.length ?? 0 })).sort((a, b) => b.n - a.n);
  let industry = scores[0].n >= 4 && scores[0].n >= 2 * scores[1].n ? scores[0].label : "";
  if (industry === "Cybersecurity" && /\b(GenAI|AI|LLMs?|agents?)\b/.test(flat) && /\b(AI|GenAI) security|security for (?:your )?(?:Gen)?AI|secur\w* (?:[a-z]+ ){0,3}AI\b/i.test(flat)) industry = "AI security";
  return { description: sentence ?? "", tagline: line ?? "", industry };
}

/** Brand fonts the book names in its text, most mentioned first (only ones the kits can use). */
function namedFonts(text: string) {
  const counts = new Map<string, number>();
  for (const f of kitFonts) {
    const n = text.match(new RegExp(`\\b${f.name.replace(/ /g, "\\s+")}\\b`, "g"))?.length ?? 0;
    if (n) counts.set(f.name, n);
  }
  // commercial faces named in the book map to their closest free equivalent
  for (const m of text.matchAll(/\b([A-Z][A-Za-z]+(?: [A-Z][A-Za-z]+)?)(?=[: ]+(?:[^.]{0,60})?(?:typeface|font|font family|Regular|Bold)\b)/g)) {
    const near = nearestFont(m[1], "heading");
    if (near && near !== "Inter" && !findFont(m[1])) counts.set(near, (counts.get(near) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([f]) => f);
}

/** Pages worth showing the AI: the cover, then logo, colour, type and imagery pages. */
function pickShots(texts: string[], max: number) {
  const topics = [/logo|lockup|wordmark|symbol|logomark/i, /colou?r|palette|#[0-9a-f]{6}|pantone/i, /typeface|typography|font/i, /key visual|illustration|graphic|imagery|photograph|pattern|iconograph|3d/i, /in use|application|mockup|touchpoint|social|website|landing/i];
  const picked = new Set<number>([1]);
  for (const re of topics) {
    const hits = texts.map((t, i) => (re.test(t) ? i + 1 : 0)).filter(Boolean);
    for (const p of hits.slice(0, 2)) if (picked.size < max) picked.add(p);
  }
  for (let p = 1; p <= texts.length && picked.size < max; p++) picked.add(p);
  return picked;
}

/** Text, palette, fonts, the cover headline and page renders of a brand book — parsed in the browser. */
export async function readPdf(file: File, onProgress?: (msg: string) => void): Promise<SourceSignals> {
  const { task, doc } = await openPdf(file);
  const pages = Math.min(doc.numPages, 24);
  const texts: string[] = [];
  const items: TextItem[][] = [];
  for (let p = 1; p <= pages; p++) {
    const content = await (await doc.getPage(p)).getTextContent();
    const its = content.items.filter((i): i is TextItem & typeof i => "str" in i);
    items.push(its);
    texts.push(its.map((i) => i.str).join(" ").replace(/\s+/g, " "));
  }
  const shotPages = pickShots(texts, 12);
  const colors = new Map<string, { w: number; named?: string }>();
  const fontNames = new Map<string, number>();
  const shots: { page: number; url: string }[] = [];
  let headline = "";
  let headFontId = "";
  let headFont = "";
  {
    const big = [...items[0]].filter((i) => i.str.trim().length > 1).sort((a, b) => Math.abs(b.transform[3]) - Math.abs(a.transform[3]));
    const size = Math.abs(big[0]?.transform[3] ?? 0);
    headFontId = big[0]?.fontName ?? "";
    headline = big.filter((i) => Math.abs(i.transform[3]) >= size * 0.92).map((i) => i.str.trim()).join(" ").slice(0, 80);
  }
  for (let p = 1; p <= pages; p++) {
    if (p > 12 && !shotPages.has(p)) continue;
    onProgress?.(`Reading page ${p} of ${pages}…`);
    const page = await doc.getPage(p);
    // one render per page: it feeds the colour count and the picture the AI looks at
    const base = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale: 1024 / Math.max(base.width, base.height) });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(vp.width);
    canvas.height = Math.ceil(vp.height);
    await page.render({ canvas, viewport: vp }).promise;
    if (p <= 12) countPixels(canvas, colors);
    if (shotPages.has(p)) shots.push({ page: p, url: canvas.toDataURL("image/jpeg", 0.72) });
    for (const name of new Set(items[p - 1].map((i) => i.fontName))) {
      try {
        const f = page.commonObjs.get(name) as { name?: string } | undefined;
        const real = f?.name?.replace(/^[A-Z]{6}\+/, "").replace(/[-,](Regular|Bold|Medium|Light|Book|SemiBold|Semibold|Black|Italic|Heavy|Thin|ExtraBold|Roman).*$/i, "").replace(/([a-z])([A-Z])/g, "$1 $2");
        if (real) fontNames.set(real, (fontNames.get(real) ?? 0) + items[p - 1].filter((i) => i.fontName === name).length);
        if (real && p === 1 && name === headFontId) headFont = real;
      } catch {
        /* fonts not loaded for this page */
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
  // rendered pixels land a shade off the printed value: count them toward the stated colour they belong to
  const stated = [...colors.entries()].filter(([, c]) => c.named === "stated").map(([h]) => h);
  for (const [hex, c] of [...colors.entries()]) {
    if (c.named) continue;
    const home = stated.map((h) => ({ h, d: distance(h, hex) })).sort((x, y) => x.d - y.d)[0];
    if (home && home.d < 14) {
      colors.get(home.h)!.w += c.w;
      colors.delete(hex);
    }
  }
  await task.destroy();
  // a cover that only says "Brand Guideline" (or draws the name as artwork) doesn't name the brand
  if (isGeneric(headline)) headline = nameFrom(text, file.name) || headline;
  // fonts the book names beat the fonts it happens to be typeset in
  const named = /typeface|typography|font/i.test(text) ? namedFonts(text) : [];
  const about = aboutFrom(text, headline);
  return {
    kind: "pdf",
    ...about,
    title: file.name.replace(/\.pdf$/i, ""),
    headline,
    colors: [...colors.entries()].map(([hex, c]) => ({ hex, weight: c.w, named: c.named })).sort((a, b) => b.weight - a.weight).slice(0, 18),
    fonts: named.length ? named.slice(0, 2) : [...new Set([headFont, ...[...fontNames.entries()].sort((a, b) => b[1] - a[1]).map(([f]) => f)].filter(Boolean))].slice(0, 6),
    text,
    shots: shots.sort((a, b) => a.page - b.page),
  };
}

/** A region of a page, in thousandths of the page's width and height. */
export type PageBox = { page: number; x: number; y: number; w: number; h: number };

/**
 * Cut a logo or an illustration out of a brand book page. The region is rendered sharp, then a
 * flat background is removed: everywhere for a logo (its counters too), only where it touches the
 * edge for an illustration (so its light highlights survive). Returns null when nothing clean comes out.
 */
export async function cropPdf(file: File, box: PageBox, kind: "logo" | "visual"): Promise<{ url: string; cutout: boolean } | null> {
  const { task, doc } = await openPdf(file);
  try {
    if (box.page < 1 || box.page > doc.numPages) return null;
    const page = await doc.getPage(box.page);
    const base = page.getViewport({ scale: 1 });
    // the AI's box is approximate: snap it to the whole artwork it points at
    const fit = await snapBox(page, box, kind);
    const pad = Math.max(fit.x1 - fit.x0, fit.y1 - fit.y0) * (kind === "logo" ? 0.06 : 0.03);
    const x0 = Math.max(0, fit.x0 - pad) * base.width;
    const y0 = Math.max(0, fit.y0 - pad) * base.height;
    const x1 = Math.min(1, fit.x1 + pad) * base.width;
    const y1 = Math.min(1, fit.y1 + pad) * base.height;
    if (x1 - x0 < 4 || y1 - y0 < 4) return null;
    const scale = Math.min(8, Math.max(1, (kind === "logo" ? 1400 : 1800) / Math.max(x1 - x0, y1 - y0)));
    const vp = page.getViewport({ scale, offsetX: -x0 * scale, offsetY: -y0 * scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round((x1 - x0) * scale);
    canvas.height = Math.round((y1 - y0) * scale);
    await page.render({ canvas, viewport: vp }).promise;
    return kind === "logo" ? cutLogo(canvas) : cutVisual(canvas);
  } catch {
    return null;
  } finally {
    await task.destroy();
  }
}

/**
 * Turn a rough box into the bounds of the artwork it points at, as fractions of the page. The page is
 * split into shapes that stand out from the background around the box; every shape the box touches
 * is kept whole (so a box that cuts an object in half still gets all of it), then nearby parts of the
 * same artwork join in: large pieces for an illustration, the letters beside a symbol for a logo.
 * Captions, labels and panels stay out. Falls back to the box itself when the background isn't plain.
 */
async function snapBox(page: Awaited<ReturnType<Awaited<ReturnType<typeof openPdf>>["doc"]["getPage"]>>, box: PageBox, kind: "logo" | "visual") {
  const asIs = { x0: box.x / 1000, y0: box.y / 1000, x1: (box.x + box.w) / 1000, y1: (box.y + box.h) / 1000 };
  const base = page.getViewport({ scale: 1 });
  const s = 1200 / Math.max(base.width, base.height);
  const canvas = document.createElement("canvas");
  const W = (canvas.width = Math.round(base.width * s));
  const H = (canvas.height = Math.round(base.height * s));
  await page.render({ canvas, viewport: page.getViewport({ scale: s }) }).promise;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const d = ctx.getImageData(0, 0, W, H).data;
  const clampX = (v: number) => Math.max(0, Math.min(W - 1, Math.round(v)));
  const clampY = (v: number) => Math.max(0, Math.min(H - 1, Math.round(v)));
  const bx0 = clampX(asIs.x0 * W);
  const by0 = clampY(asIs.y0 * H);
  const bx1 = clampX(asIs.x1 * W);
  const by1 = clampY(asIs.y1 * H);
  if (bx1 - bx0 < 3 || by1 - by0 < 3) return asIs;
  // the background: what most of a ring just around the box shares
  const m = Math.round(Math.max(bx1 - bx0, by1 - by0) * 0.04) + 2;
  const rx0 = clampX(bx0 - m);
  const ry0 = clampY(by0 - m);
  const rx1 = clampX(bx1 + m);
  const ry1 = clampY(by1 + m);
  const ring = ctx.getImageData(rx0, ry0, rx1 - rx0 + 1, ry1 - ry0 + 1);
  const { rgb, share } = borderColor(ring.data, ring.width, ring.height);
  if (share < 0.5) return asIs;
  const fg = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p++) fg[p] = Math.hypot(d[p * 4] - rgb[0], d[p * 4 + 1] - rgb[1], d[p * 4 + 2] - rgb[2]) > 26 ? 1 : 0;
  // connected shapes (8-neighbour), with their bounds, size and how much of them lies in the box
  const label = new Int32Array(W * H).fill(-1);
  const parts: { x0: number; y0: number; x1: number; y1: number; n: number; inBox: number }[] = [];
  const stack: number[] = [];
  for (let p0 = 0; p0 < W * H; p0++) {
    if (!fg[p0] || label[p0] >= 0) continue;
    const c = { x0: W, y0: H, x1: 0, y1: 0, n: 0, inBox: 0 };
    const id = parts.length;
    label[p0] = id;
    stack.push(p0);
    while (stack.length) {
      const p = stack.pop()!;
      const x = p % W;
      const y = (p - x) / W;
      c.n++;
      if (x >= bx0 && x <= bx1 && y >= by0 && y <= by1) c.inBox++;
      if (x < c.x0) c.x0 = x;
      if (x > c.x1) c.x1 = x;
      if (y < c.y0) c.y0 = y;
      if (y > c.y1) c.y1 = y;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const q = ny * W + nx;
          if (fg[q] && label[q] < 0) {
            label[q] = id;
            stack.push(q);
          }
        }
    }
    parts.push(c);
  }
  const boxArea = (bx1 - bx0 + 1) * (by1 - by0 + 1);
  const area = (c: { x0: number; y0: number; x1: number; y1: number }) => (c.x1 - c.x0 + 1) * (c.y1 - c.y0 + 1);
  // a panel or frame that merely overlaps the box is not the artwork
  const isBackdrop = (c: (typeof parts)[number]) => area(c) > W * H * 0.6 || (area(c) > boxArea * 4 && c.inBox < c.n * 0.08);
  const chosen = new Set<number>();
  parts.forEach((c, i) => {
    if (c.inBox >= Math.max(4, boxArea * 0.0015) && !isBackdrop(c)) chosen.add(i);
  });
  if (!chosen.size) return asIs;
  const union = () => {
    const u = { x0: W, y0: H, x1: 0, y1: 0, n: 0 };
    for (const i of chosen) {
      const c = parts[i];
      u.x0 = Math.min(u.x0, c.x0);
      u.y0 = Math.min(u.y0, c.y0);
      u.x1 = Math.max(u.x1, c.x1);
      u.y1 = Math.max(u.y1, c.y1);
      u.n = Math.max(u.n, c.n);
    }
    return u;
  };
  const gap = (a: { x0: number; y0: number; x1: number; y1: number }, b: { x0: number; y0: number; x1: number; y1: number }) =>
    Math.max(0, a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1);
  for (let grew = true, rounds = 0; grew && rounds < 8; rounds++) {
    grew = false;
    const u = union();
    const uh = u.y1 - u.y0 + 1;
    parts.forEach((c, i) => {
      if (chosen.has(i) || isBackdrop(c) || c.n < 3) return;
      const joins =
        kind === "visual"
          ? c.n >= u.n * 0.12 && gap(c, u) <= Math.max(W, H) * 0.05
          : // letters beside the symbol: same line, close by, not taller than the lockup
            Math.min(c.y1, u.y1) - Math.max(c.y0, u.y0) >= (c.y1 - c.y0 + 1) * 0.6 && gap(c, u) <= uh * 0.6 && c.y1 - c.y0 <= uh * 1.3;
      if (joins) {
        chosen.add(i);
        grew = true;
      }
    });
  }
  const u = union();
  return { x0: u.x0 / W, y0: u.y0 / H, x1: (u.x1 + 1) / W, y1: (u.y1 + 1) / H };
}

/** The colour most of the border shares, and how much of the border it covers. */
function borderColor(d: Uint8ClampedArray, w: number, h: number) {
  const counts = new Map<number, { n: number; r: number; g: number; b: number }>();
  let total = 0;
  const add = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    const key = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
    const c = counts.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    c.n++;
    c.r += d[i];
    c.g += d[i + 1];
    c.b += d[i + 2];
    counts.set(key, c);
    total++;
  };
  for (let x = 0; x < w; x += 2) {
    add(x, 0);
    add(x, h - 1);
  }
  for (let y = 0; y < h; y += 2) {
    add(0, y);
    add(w - 1, y);
  }
  const top = [...counts.values()].sort((a, b) => b.n - a.n)[0];
  const rgb = [top.r / top.n, top.g / top.n, top.b / top.n];
  // share of border pixels close to that colour (not just in the same bucket)
  let near = 0;
  for (let x = 0; x < w; x += 2)
    for (const y of [0, h - 1]) {
      const i = (y * w + x) * 4;
      if (Math.hypot(d[i] - rgb[0], d[i + 1] - rgb[1], d[i + 2] - rgb[2]) < 18) near++;
    }
  for (let y = 0; y < h; y += 2)
    for (const x of [0, w - 1]) {
      const i = (y * w + x) * 4;
      if (Math.hypot(d[i] - rgb[0], d[i + 1] - rgb[1], d[i + 2] - rgb[2]) < 18) near++;
    }
  return { rgb, share: near / total };
}

function cutLogo(canvas: HTMLCanvasElement) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const { rgb, share } = borderColor(d, w, h);
  // a logo sitting on a photo or a busy panel can't be lifted cleanly
  if (share < 0.6) return null;
  for (let i = 0; i < d.length; i += 4) {
    const dist = Math.hypot(d[i] - rgb[0], d[i + 1] - rgb[1], d[i + 2] - rgb[2]);
    d[i + 3] = Math.round(255 * Math.min(1, Math.max(0, (dist - 14) / 36)));
    // un-blend the background from soft edge pixels
    if (d[i + 3] > 0 && d[i + 3] < 255) {
      const a = d[i + 3] / 255;
      for (let k = 0; k < 3; k++) d[i + k] = Math.max(0, Math.min(255, (d[i + k] - rgb[k] * (1 - a)) / a));
    }
  }
  return finish(ctx, img, 900, true);
}

function cutVisual(canvas: HTMLCanvasElement) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const { rgb, share } = borderColor(d, w, h);
  // not on a plain background (a photo, a full-bleed render): keep it as a picture
  if (share < 0.75) return finish(ctx, img, 1600, false);
  const orig = new Uint8ClampedArray(d);
  const dist = (p: number) => Math.hypot(d[p * 4] - rgb[0], d[p * 4 + 1] - rgb[1], d[p * 4 + 2] - rgb[2]);
  // flood the background in from the edges
  const bg = new Uint8Array(w * h);
  const stack: number[] = [];
  const seed = (p: number) => {
    if (!bg[p] && dist(p) < 16) {
      bg[p] = 1;
      stack.push(p);
    }
  };
  for (let x = 0; x < w; x++) {
    seed(x);
    seed((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    seed(y * w);
    seed(y * w + w - 1);
  }
  while (stack.length) {
    const p = stack.pop()!;
    const x = p % w;
    if (x > 0) seed(p - 1);
    if (x < w - 1) seed(p + 1);
    if (p >= w) seed(p - w);
    if (p < w * (h - 1)) seed(p + w);
  }
  if (cutByFrame(bg, w, h)) {
    // the object runs into a panel edge (a cropped hero shot): a cut-out would show the straight cut, keep the picture
    d.set(orig);
    return finish(ctx, img, 1600, false);
  }
  for (let p = 0; p < w * h; p++) {
    if (bg[p]) d[p * 4 + 3] = 0;
    else {
      // feather the rim: pixels next to the background that are still close to it fade out
      const x = p % w;
      const edge = (x > 0 && bg[p - 1]) || (x < w - 1 && bg[p + 1]) || (p >= w && bg[p - w]) || (p < w * (h - 1) && bg[p + w]);
      if (edge) d[p * 4 + 3] = Math.round(255 * Math.min(1, Math.max(0.25, (dist(p) - 8) / 40)));
    }
  }
  return finish(ctx, img, 1600, true);
}

/** True when the artwork meets the edge of its own bounds along a long straight run, i.e. a frame cuts it. */
function cutByFrame(bg: Uint8Array, w: number, h: number) {
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (!bg[y * w + x]) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) return false;
  const run = (n: number, at: (i: number) => boolean) => {
    let best = 0;
    let cur = 0;
    for (let i = 0; i < n; i++) {
      cur = at(i) ? cur + 1 : 0;
      best = Math.max(best, cur);
    }
    return best / n;
  };
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  const edges = [
    run(bw, (i) => !bg[y0 * w + x0 + i]),
    run(bw, (i) => !bg[y1 * w + x0 + i]),
    run(bh, (i) => !bg[(y0 + i) * w + x0]),
    run(bh, (i) => !bg[(y0 + i) * w + x1]),
  ];
  return Math.max(...edges) > 0.3;
}

/** Trim to the visible pixels, scale down and encode small enough to store. */
function finish(ctx: CanvasRenderingContext2D, img: ImageData, maxSide: number, alpha: boolean) {
  const { width: w, height: h, data: d } = img;
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  if (alpha) {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (d[(y * w + x) * 4 + 3] > 24) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    // nothing left, or nothing removed: not a clean cut-out
    if (x1 < 0 || (x1 - x0) * (y1 - y0) < w * h * 0.004) return null;
  } else [x0, y0, x1, y1] = [0, 0, w - 1, h - 1];
  ctx.putImageData(img, 0, 0);
  const m = alpha ? Math.round(Math.max(x1 - x0, y1 - y0) * 0.02) : 0;
  const sx = Math.max(0, x0 - m);
  const sy = Math.max(0, y0 - m);
  const sw = Math.min(w, x1 + m + 1) - sx;
  const sh = Math.min(h, y1 + m + 1) - sy;
  for (let side = maxSide; side >= 300; side = Math.round(side * 0.75)) {
    const s = Math.min(1, side / Math.max(sw, sh));
    const out = document.createElement("canvas");
    out.width = Math.max(1, Math.round(sw * s));
    out.height = Math.max(1, Math.round(sh * s));
    const o = out.getContext("2d")!;
    o.imageSmoothingQuality = "high";
    o.drawImage(ctx.canvas, sx, sy, sw, sh, 0, 0, out.width, out.height);
    // WebP keeps transparency at a fraction of PNG's size (browsers without it hand back PNG)
    const url = alpha ? out.toDataURL("image/webp", 0.9) : out.toDataURL("image/jpeg", 0.86);
    if (url.length < (maxSide <= 900 ? 1_400_000 : 2_800_000)) return { url, cutout: alpha };
  }
  return null;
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
