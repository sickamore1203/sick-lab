"use client";

/**
 * Sick Lab export engine.
 * Every tool exposes one pure-ish draw function: draw(ctx, w, h, t, opts) → paints frame at time t (seconds).
 * The engine renders that at any resolution, offline (frame-accurate, faster than real time when possible).
 */

export type DrawOptions = { overlay: boolean; transparent?: boolean };
export type DrawFn = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, opts: DrawOptions) => void;

export type Progress = (done: number, total: number, label?: string) => void;

export class ExportCancelled extends Error {
  constructor() {
    super("Export cancelled");
  }
}

export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function slug(name: string) {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "sick-lab";
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: false });
  if (!ctx) throw new Error("Canvas 2D unavailable");
  return { canvas: c, ctx };
}

const tick = () => new Promise<void>((r) => setTimeout(r, 0));

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Encoding failed"))), type, quality));
}

/* ───────────── Image ───────────── */
export async function renderImage(draw: DrawFn, w: number, h: number, t: number, opts: DrawOptions, format: "png" | "jpg" | "webp", quality = 0.92) {
  const { canvas, ctx } = makeCanvas(w, h);
  draw(ctx, w, h, t, opts);
  const mime = format === "png" ? "image/png" : format === "jpg" ? "image/jpeg" : "image/webp";
  return toBlob(canvas, mime, quality);
}

/* ───────────── Video (WebCodecs via mediabunny, MediaRecorder fallback) ───────────── */
export type VideoFormat = "mp4" | "webm";

export async function videoSupport(): Promise<Record<VideoFormat, boolean>> {
  if (typeof window === "undefined") return { mp4: false, webm: false };
  try {
    const mb = await import("mediabunny");
    const [mp4, webm] = await Promise.all([
      mb.getFirstEncodableVideoCodec(["avc", "hevc", "av1"], { width: 1280, height: 720 }),
      mb.getFirstEncodableVideoCodec(["vp9", "vp8", "av1"], { width: 1280, height: 720 }),
    ]);
    const mr = typeof MediaRecorder !== "undefined";
    return { mp4: !!mp4 || (mr && MediaRecorder.isTypeSupported("video/mp4")), webm: !!webm || (mr && MediaRecorder.isTypeSupported("video/webm")) };
  } catch {
    const mr = typeof MediaRecorder !== "undefined";
    return { mp4: mr && MediaRecorder.isTypeSupported("video/mp4"), webm: mr && MediaRecorder.isTypeSupported("video/webm") };
  }
}

export async function renderVideo(
  draw: DrawFn,
  o: { w: number; h: number; fps: number; duration: number; format: VideoFormat; bitrate: number; opts: DrawOptions; start?: number },
  onProgress: Progress,
  signal: AbortSignal,
): Promise<Blob> {
  // H.264 needs even dimensions.
  const w = o.w - (o.w % 2);
  const h = o.h - (o.h % 2);
  const { canvas, ctx } = makeCanvas(w, h);
  const total = Math.max(1, Math.round(o.fps * o.duration));
  const start = o.start ?? 0;
  const mb = await import("mediabunny");
  const codec = await mb.getFirstEncodableVideoCodec(o.format === "mp4" ? ["avc", "hevc", "av1"] : ["vp9", "vp8", "av1"], { width: w, height: h, bitrate: Math.round(o.bitrate) });

  if (codec) {
    const output = new mb.Output({
      format: o.format === "mp4" ? new mb.Mp4OutputFormat({ fastStart: "in-memory" }) : new mb.WebMOutputFormat(),
      target: new mb.BufferTarget(),
    });
    const source = new mb.CanvasSource(canvas, { codec, bitrate: Math.round(o.bitrate), keyFrameInterval: 2 });
    output.addVideoTrack(source, { frameRate: o.fps });
    await output.start();
    for (let i = 0; i < total; i++) {
      if (signal.aborted) {
        await output.cancel();
        throw new ExportCancelled();
      }
      draw(ctx, w, h, start + i / o.fps, o.opts);
      await source.add(i / o.fps, 1 / o.fps);
      onProgress(i + 1, total, "Encoding");
      if (i % 4 === 0) await tick();
    }
    await output.finalize();
    const buf = output.target.buffer;
    if (!buf) throw new Error("Empty video buffer");
    return new Blob([buf], { type: o.format === "mp4" ? "video/mp4" : "video/webm" });
  }

  // Fallback: real-time MediaRecorder capture.
  const mime = o.format === "mp4" ? "video/mp4" : "video/webm";
  if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported(mime)) throw new Error(`${o.format.toUpperCase()} is not supported in this browser`);
  const stream = canvas.captureStream(o.fps);
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: Math.round(o.bitrate) });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<void>((r) => (rec.onstop = () => r()));
  rec.start();
  const t0 = performance.now();
  await new Promise<void>((resolve) => {
    const loop = () => {
      const t = (performance.now() - t0) / 1000;
      if (signal.aborted || t >= o.duration) return resolve();
      draw(ctx, w, h, start + t, o.opts);
      onProgress(Math.min(total, Math.round(t * o.fps)), total, "Recording");
      requestAnimationFrame(loop);
    };
    loop();
  });
  rec.stop();
  await done;
  stream.getTracks().forEach((tr) => tr.stop());
  if (signal.aborted) throw new ExportCancelled();
  return new Blob(chunks, { type: mime });
}

/* ───────────── GIF ───────────── */
export async function renderGif(
  draw: DrawFn,
  o: { w: number; h: number; fps: number; duration: number; colors: number; loop: boolean; opts: DrawOptions },
  onProgress: Progress,
  signal: AbortSignal,
) {
  const { GIFEncoder, quantize, applyPalette } = await import("gifenc");
  const { ctx } = makeCanvas(o.w, o.h);
  const total = Math.max(1, Math.round(o.fps * o.duration));
  const gif = GIFEncoder();
  const delay = Math.round(1000 / o.fps);
  for (let i = 0; i < total; i++) {
    if (signal.aborted) throw new ExportCancelled();
    draw(ctx, o.w, o.h, i / o.fps, { ...o.opts, transparent: false });
    const { data } = ctx.getImageData(0, 0, o.w, o.h);
    const palette = quantize(data, o.colors, { format: "rgb565" });
    const index = applyPalette(data, palette, "rgb565");
    gif.writeFrame(index, o.w, o.h, { palette, delay, repeat: o.loop ? 0 : -1 });
    onProgress(i + 1, total, "Quantising");
    await tick();
  }
  gif.finish();
  return new Blob([gif.bytes().slice()], { type: "image/gif" });
}

/* ───────────── PNG sequence (zip) ───────────── */
export async function renderSequence(
  draw: DrawFn,
  o: { w: number; h: number; fps: number; duration: number; name: string; opts: DrawOptions },
  onProgress: Progress,
  signal: AbortSignal,
) {
  const { zip } = await import("fflate");
  const { canvas, ctx } = makeCanvas(o.w, o.h);
  const total = Math.max(1, Math.round(o.fps * o.duration));
  const files: Record<string, [Uint8Array, { level: 0 }]> = {};
  const digits = String(total).length < 4 ? 4 : String(total).length;
  for (let i = 0; i < total; i++) {
    if (signal.aborted) throw new ExportCancelled();
    draw(ctx, o.w, o.h, i / o.fps, o.opts);
    const blob = await toBlob(canvas, "image/png");
    files[`${o.name}_${String(i).padStart(digits, "0")}.png`] = [new Uint8Array(await blob.arrayBuffer()), { level: 0 }];
    onProgress(i + 1, total, "Frames");
  }
  onProgress(total, total, "Zipping");
  const data = await new Promise<Uint8Array>((res, rej) => zip(files, (err, out) => (err ? rej(err) : res(out))));
  return new Blob([data.slice()], { type: "application/zip" });
}

/* ───────────── Helpers shared by renderers ───────────── */
export function cssVar(name: string, fallback: string) {
  if (typeof document === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

export const fonts = {
  sans: () => cssVar("--font-geist-sans", "ui-sans-serif, system-ui, sans-serif"),
  mono: () => cssVar("--font-geist-mono", "ui-monospace, monospace"),
};

let grainCache: HTMLCanvasElement | null = null;
/** Deterministic monochrome noise tile, shared by all renderers. */
export function grainTile() {
  if (grainCache) return grainCache;
  const s = 256;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(s, s);
  let a = 0x9e3779b9;
  for (let i = 0; i < s * s; i++) {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const v = (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 255;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  grainCache = c;
  return c;
}

export function drawGrain(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number) {
  if (amount <= 0) return;
  const tile = grainTile();
  ctx.save();
  ctx.globalAlpha = amount;
  ctx.globalCompositeOperation = "overlay";
  const scale = Math.max(1, w / 1200);
  const pat = ctx.createPattern(tile, "repeat");
  if (pat) {
    pat.setTransform(new DOMMatrix().scale(scale, scale));
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

export const filterSupported = () => typeof document !== "undefined" && "filter" in (document.createElement("canvas").getContext("2d") ?? {});
