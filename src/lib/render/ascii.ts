import { drawGrain, fonts } from "@/lib/export";

export type AsciiMode = "rain" | "checkmate" | "wave" | "image";
export type AsciiCharset = "binary" | "lab" | "digits" | "ramp" | "custom";
export type AsciiPalette = "signal" | "terminal" | "paper" | "blueprint" | "orchid";

export type AsciiParams = {
  mode: AsciiMode;
  cell: number;
  charset: AsciiCharset;
  custom: string;
  speed: number;
  trail: number;
  density: number;
  flicker: number;
  contrast: number;
  glow: number;
  palette: AsciiPalette;
  invert: boolean;
  grain: number;
};

export const asciiModes: { id: AsciiMode; label: string }[] = [
  { id: "rain", label: "Rain" },
  { id: "checkmate", label: "Checkmate" },
  { id: "wave", label: "Wave" },
  { id: "image", label: "Image" },
];

export const asciiPalettes: { id: AsciiPalette; name: string; bg: string; fg: string; head: string; alt: string }[] = [
  { id: "signal", name: "Signal", bg: "#05051A", fg: "#B9CCFF", head: "#FFFFFF", alt: "#2F4BFF" },
  { id: "terminal", name: "Terminal", bg: "#0B0B0C", fg: "#76767A", head: "#FF4A1C", alt: "#F8F8F4" },
  { id: "paper", name: "Paper", bg: "#F8F8F4", fg: "#0B0B0C", head: "#FF4A1C", alt: "#76767A" },
  { id: "blueprint", name: "Blueprint", bg: "#2F4BFF", fg: "#B9CCFF", head: "#FFFFFF", alt: "#05051A" },
  { id: "orchid", name: "Orchid", bg: "#F4C4E8", fg: "#05051A", head: "#2F4BFF", alt: "#76767A" },
];

export const charsets: Record<Exclude<AsciiCharset, "custom">, string> = {
  binary: "01",
  lab: "SICKLAB/\\<>+-=*#",
  digits: "0123456789",
  ramp: " .:-=+*#%@",
};

export const defaultAsciiParams: AsciiParams = {
  mode: "rain",
  cell: 18,
  charset: "lab",
  custom: "SICK LAB",
  speed: 100,
  trail: 14,
  density: 70,
  flicker: 35,
  contrast: 60,
  glow: 40,
  palette: "signal",
  invert: false,
  grain: 8,
};

function hash(a: number, b: number, c = 0) {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

let glowLayer: HTMLCanvasElement | null = null;
let imgCache: { key: string; data: Float32Array } | null = null;
export type AsciiSource = { el: HTMLImageElement | HTMLCanvasElement; id: string };

function sampleImage(src: AsciiSource, cols: number, rows: number, cellAspect: number) {
  const img = src.el;
  const key = `${src.id}|${cols}|${rows}`;
  if (imgCache?.key === key) return imgCache.data;
  const c = document.createElement("canvas");
  c.width = cols;
  c.height = rows;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  // cover fit, accounting for non-square cells
  const iw = img.width;
  const ih = img.height;
  const gridAspect = (cols * 1) / (rows * cellAspect);
  let sw = iw;
  let sh = iw / gridAspect;
  if (sh > ih) {
    sh = ih;
    sw = ih * gridAspect;
  }
  ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, cols, rows);
  const px = ctx.getImageData(0, 0, cols, rows).data;
  const data = new Float32Array(cols * rows);
  for (let i = 0; i < cols * rows; i++) data[i] = (0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]) / 255;
  imgCache = { key, data };
  return data;
}

export function drawAscii(ctx: CanvasRenderingContext2D, p: AsciiParams, w: number, h: number, t: number, image?: AsciiSource | null) {
  const pal = asciiPalettes.find((x) => x.id === p.palette) ?? asciiPalettes[0];
  const bg = p.invert ? pal.fg : pal.bg;
  const fg = p.invert ? pal.bg : pal.fg;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const cw = Math.max(3, (p.cell * w) / 1920);
  const ch = cw * 1.35;
  const cols = Math.ceil(w / cw);
  const rows = Math.ceil(h / ch);
  const set = p.charset === "custom" ? p.custom.replace(/\s+/g, "") || "#" : charsets[p.charset];
  const ramp = p.charset === "ramp" ? charsets.ramp : null;
  ctx.font = `500 ${(ch * 0.78).toFixed(2)}px ${fonts.mono()}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const sp = p.speed / 100;
  const flickStep = Math.floor(t * (1 + (p.flicker / 100) * 18));
  const contrast = 0.4 + (p.contrast / 100) * 2.2;

  const glyph = (c: number, r: number, v: number, salt = 0) => {
    if (ramp) return ramp[Math.min(ramp.length - 1, Math.floor(v * ramp.length))];
    const f = hash(c, r, salt + (hash(c, r, 9) < p.flicker / 100 ? flickStep : 0));
    return set[Math.floor(f * set.length) % set.length];
  };
  const put = (txt: string, c: number, r: number, color: string, a: number) => {
    if (a <= 0.02 || txt === " ") return;
    ctx.globalAlpha = Math.min(1, a);
    ctx.fillStyle = color;
    ctx.fillText(txt, c * cw + cw / 2, r * ch + ch / 2);
  };

  const heads: [number, number, string][] = [];

  if (p.mode === "rain") {
    const trail = Math.max(2, p.trail);
    for (let c = 0; c < cols; c++) {
      if (hash(c, 1) > p.density / 100) continue;
      const vel = (6 + hash(c, 2) * 14) * sp;
      const span = rows + trail + Math.floor(hash(c, 3) * rows * 0.6);
      const head = (t * vel + hash(c, 4) * span) % span;
      for (let r = 0; r < rows; r++) {
        const d = head - r;
        if (d < 0 || d > trail) {
          if (hash(c, r, 7) < 0.04) put(glyph(c, r, 0.1), c, r, fg, 0.08);
          continue;
        }
        const v = 1 - d / trail;
        if (d < 1) heads.push([c, r, glyph(c, r, 1, 3)]);
        else put(glyph(c, r, v), c, r, fg, Math.pow(v, 1 / contrast));
      }
    }
  } else if (p.mode === "checkmate") {
    const cx = cols / 2;
    const cy = rows / 2;
    const block = Math.max(2, Math.round(8 - (p.density / 100) * 6));
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const bx = Math.floor(c / block);
        const by = Math.floor(r / (block * 0.75));
        const parity = (bx + by) % 2;
        const dist = Math.hypot((c - cx) / cols, ((r - cy) / rows) * (rows / cols) * 1.35);
        const wave = 0.5 + 0.5 * Math.sin(dist * (10 + p.trail) - t * sp * 2.2);
        const v = parity ? wave : 1 - wave;
        const a = Math.pow(v, contrast);
        if (v > 0.93) heads.push([c, r, glyph(c, r, v)]);
        else put(glyph(c, r, v), c, r, parity ? fg : pal.alt, 0.15 + a * 0.85);
      }
  } else if (p.mode === "wave") {
    const k = 0.08 + (p.density / 100) * 0.2;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const f = Math.sin(c * k + t * sp) + Math.sin(r * k * 1.6 - t * sp * 1.3) + Math.sin((c + r) * k * 0.6 + t * sp * 0.7);
        const v = Math.max(0, Math.min(1, (f + 3) / 6));
        const a = Math.pow(v, contrast);
        if (v > 0.9) heads.push([c, r, glyph(c, r, v)]);
        else put(glyph(c, r, v), c, r, fg, a);
      }
  } else {
    if (image) {
      const lum = sampleImage(image, cols, rows, 1.35);
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const base = lum[r * cols + c];
          const shimmer = 0.06 * Math.sin(c * 0.3 + r * 0.2 + t * sp * 2) * (p.flicker / 100);
          let v = Math.max(0, Math.min(1, base + shimmer));
          if (p.invert) v = 1 - v;
          v = Math.pow(v, contrast * 1.4);
          if (v < (1 - p.density / 100) * 0.5) continue;
          if (v > 0.82) heads.push([c, r, glyph(c, r, v)]);
          else put(glyph(c, r, v), c, r, fg, 0.12 + v * 0.88);
        }
    } else {
      ctx.globalAlpha = 1;
      ctx.fillStyle = fg;
      ctx.font = `500 ${(w / 40).toFixed(1)}px ${fonts.mono()}`;
      ctx.fillText("DROP AN IMAGE · OR USE UPLOAD", w / 2, h / 2);
    }
  }

  if (heads.length) {
    if (p.glow > 0) {
      // one blurred blit instead of per-glyph shadows
      if (!glowLayer) glowLayer = document.createElement("canvas");
      if (glowLayer.width !== w || glowLayer.height !== h) {
        glowLayer.width = w;
        glowLayer.height = h;
      }
      const g = glowLayer.getContext("2d")!;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, w, h);
      g.font = ctx.font;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = pal.head;
      for (const [c, r, ch2] of heads) g.fillText(ch2, c * cw + cw / 2, r * ch + ch / 2);
      ctx.globalAlpha = 0.5 + (p.glow / 100) * 0.5;
      ctx.filter = `blur(${((p.glow / 100) * cw * 0.6).toFixed(1)}px)`;
      ctx.drawImage(glowLayer, 0, 0);
      ctx.filter = "none";
    }
    for (const [c, r, g] of heads) put(g, c, r, pal.head, 1);
  }
  ctx.restore();
  drawGrain(ctx, w, h, (p.grain / 100) * 0.35);
}
