"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn, pad } from "@/lib/cn";
import { download, ExportCancelled, renderGif, renderImage, renderSequence, renderVideo, slug, videoSupport, type DrawFn, type VideoFormat } from "@/lib/export";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Meta, Pip, Segmented, SliderRow, Tag, ToggleRow } from "@/components/ui/primitives";

export type ExportTab = "image" | "video" | "sequence" | "gif" | "source" | "settings";

export type SourceItem = { id: string; label: string; meta: string; description: string; run: () => Promise<void> | void };

type Props = {
  open: boolean;
  onClose: () => void;
  tool: { name: string; code: string };
  /** base output size (the "4K" size) */
  base: { w: number; h: number };
  draw: DrawFn;
  hasOverlay?: boolean;
  loop?: number;
  source?: { label: string; items: SourceItem[] };
  tabs?: ExportTab[];
  defaultName?: string;
};

type Job = { label: string; done: number; total: number } | null;
type Result = { name: string; size: number } | null;

const fmtBytes = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(2)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);

function sized(base: { w: number; h: number }, short: number) {
  const s = short / Math.min(base.w, base.h);
  return { w: Math.round((base.w * s) / 2) * 2, h: Math.round((base.h * s) / 2) * 2 };
}

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div className="flex flex-col gap-1.5 border-b border-line py-3 first:pt-0 last:border-b-0">
      <div className="flex items-center justify-between">
        <span className="mono-label">{label}</span>
        {hint && <span className="mono-label text-muted/80">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

export function ExportDialog({ open, onClose, tool, base, draw, hasOverlay = false, loop = 4, source, tabs = ["image", "video", "sequence", "gif", "settings"], defaultName }: Props) {
  const allTabs: ExportTab[] = source && !tabs.includes("source") ? [...tabs.filter((t) => t !== "settings"), "source", "settings"] : tabs;
  const [tab, setTab] = useState<ExportTab>(allTabs[0]);
  const [name, setName] = useState(defaultName ?? `sick-lab-${slug(tool.name)}`);
  const [overlay, setOverlay] = useState(true);
  const [quality, setQuality] = useState<"draft" | "high" | "max">("high");
  // image
  const [imgSize, setImgSize] = useState("2160");
  const [imgFormat, setImgFormat] = useState<"png" | "jpg" | "webp">("png");
  const [frame, setFrame] = useState(1.2);
  // video
  const [vidSize, setVidSize] = useState("1080");
  const [fps, setFps] = useState("30");
  const [duration, setDuration] = useState(Math.max(2, Math.round(loop * 2)));
  const [vFormat, setVFormat] = useState<VideoFormat>("mp4");
  const [support, setSupport] = useState<Record<VideoFormat, boolean> | null>(null);
  // sequence
  const [seqSize, setSeqSize] = useState("1080");
  const [seqFps, setSeqFps] = useState("24");
  const [seqDur, setSeqDur] = useState(Math.max(1, Math.round(loop)));
  // gif
  const [gifW, setGifW] = useState("480");
  const [gifFps, setGifFps] = useState("15");
  const [gifDur, setGifDur] = useState(Math.min(6, Math.max(2, Math.round(loop))));
  const [gifColors, setGifColors] = useState(128);

  const [job, setJob] = useState<Job>(null);
  const [result, setResult] = useState<Result>(null);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const dialog = useRef<HTMLDivElement>(null);

  const opts = useMemo(() => ({ overlay: hasOverlay && overlay }), [hasOverlay, overlay]);

  useEffect(() => {
    if (!open || support) return;
    let alive = true;
    videoSupport().then((s) => {
      if (!alive) return;
      setSupport(s);
      if (!s.mp4 && s.webm) setVFormat("webm");
    });
    return () => {
      alive = false;
    };
  }, [open, support]);

  useEffect(() => {
    if (!open) return;
    dialog.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !abort.current) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // live preview: static frame on Image tab, animated elsewhere
  useEffect(() => {
    if (!open) return;
    const c = preview.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const r = c.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.max(1, Math.round(r.width * dpr));
    c.height = Math.max(1, Math.round(r.height * dpr));
    if (tab === "image") {
      draw(ctx, c.width, c.height, frame, opts);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const loopFn = (now: number) => {
      draw(ctx, c.width, c.height, (now - t0) / 1000, opts);
      raf = requestAnimationFrame(loopFn);
    };
    raf = requestAnimationFrame(loopFn);
    return () => cancelAnimationFrame(raf);
  }, [open, tab, draw, frame, opts]);

  if (!open) return null;

  const imageDims = sized(base, Number(imgSize));
  const videoDims = sized(base, Number(vidSize));
  const seqDims = sized(base, Number(seqSize));
  const gifDims = { w: Number(gifW), h: Math.round((Number(gifW) * base.h) / base.w / 2) * 2 };
  const bitrate = Math.round({ draft: 4e6, high: 12e6, max: 30e6 }[quality] * (Number(vidSize) / 1080) ** 1.4);

  const summary: Record<ExportTab, string> = {
    image: `${imageDims.w} × ${imageDims.h} · ${imgFormat.toUpperCase()}`,
    video: `${videoDims.w} × ${videoDims.h} · ${fps} fps · ${duration}s · ${vFormat.toUpperCase()}`,
    sequence: `${seqDims.w} × ${seqDims.h} · ${Math.round(Number(seqFps) * seqDur)} frames · ZIP`,
    gif: `${gifDims.w} × ${gifDims.h} · ${gifFps} fps · ${gifDur}s · GIF`,
    source: source?.label ?? "Source",
    settings: `${name}`,
  };
  const ext: Record<ExportTab, string> = { image: imgFormat, video: vFormat, sequence: "zip", gif: "gif", source: "", settings: "" };

  const run = async () => {
    const ctl = new AbortController();
    abort.current = ctl;
    setError(null);
    setResult(null);
    const progress = (done: number, total: number, label?: string) => setJob({ label: label ?? "Rendering", done, total });
    try {
      let blob: Blob;
      setJob({ label: "Preparing", done: 0, total: 1 });
      await new Promise((r) => setTimeout(r, 30));
      if (tab === "image") blob = await renderImage(draw, imageDims.w, imageDims.h, frame, opts, imgFormat);
      else if (tab === "video") blob = await renderVideo(draw, { ...videoDims, fps: Number(fps), duration, format: vFormat, bitrate, opts }, progress, ctl.signal);
      else if (tab === "sequence") blob = await renderSequence(draw, { ...seqDims, fps: Number(seqFps), duration: seqDur, name: slug(name), opts }, progress, ctl.signal);
      else blob = await renderGif(draw, { ...gifDims, fps: Number(gifFps), duration: gifDur, colors: gifColors, loop: true, opts }, progress, ctl.signal);
      const file = `${slug(name)}.${ext[tab]}`;
      download(blob, file);
      setResult({ name: file, size: blob.size });
    } catch (e) {
      if (!(e instanceof ExportCancelled)) setError(e instanceof Error ? e.message : String(e));
    } finally {
      abort.current = null;
      setJob(null);
    }
  };

  const busy = !!job;
  const pct = job ? Math.round((job.done / Math.max(1, job.total)) * 100) : 0;
  const canRun = tab !== "source" && tab !== "settings" && !(tab === "video" && support && !support[vFormat]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 p-6" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Export ${tool.name}`} className="crosshair flex max-h-full w-[880px] max-w-full flex-col border border-ink bg-surface outline-none">
        <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line px-4">
          <Icon name="download" size={16} />
          <span className="text-title text-[15px]">Export</span>
          <Tag tone="outline">{tool.code}</Tag>
          <Meta>Fig. 03 — Output</Meta>
          <span className="flex-1" />
          <Meta>No watermark · no limits</Meta>
          <Button variant="ghost" size="sm" icon="x" aria-label="Close export" onClick={onClose} disabled={busy} />
        </header>

        <div className="border-b border-line px-4 py-3">
          <Segmented<ExportTab> full mono value={tab} onChange={(v) => { setTab(v); setResult(null); setError(null); }} options={allTabs.map((t) => ({ value: t, label: t === "source" ? (source?.label ?? "Source") : t, disabled: busy }))} ariaLabel="Export format" />
        </div>

        <div className="flex min-h-0 flex-1">
          <div className="bg-dots flex w-[45%] shrink-0 flex-col items-center justify-center gap-3 border-r border-line bg-canvas-wrap p-6">
            <div className="relative w-full" style={{ aspectRatio: `${base.w} / ${base.h}`, maxHeight: 360, maxWidth: (360 * base.w) / base.h }}>
              <canvas ref={preview} className="absolute inset-0 h-full w-full border border-ink/30" aria-label="Export preview" />
              <span className="absolute top-1.5 left-1.5 bg-surface px-1 py-[2px] font-mono text-[9px] tracking-label uppercase">{tab === "image" ? `t = ${frame.toFixed(1)}s` : "Live"}</span>
            </div>
            <div className="flex w-full justify-between">
              <Meta>{tool.name}</Meta>
              <Meta className="text-ink">{summary[tab]}</Meta>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            {tab === "image" && (
              <>
                <Field label="Resolution" hint={`${imageDims.w} × ${imageDims.h}`}>
                  <Segmented full mono size="sm" value={imgSize} onChange={setImgSize} options={[{ value: "1080", label: "HD" }, { value: "2160", label: "4K" }, { value: "3240", label: "6K" }]} />
                </Field>
                <Field label="Format">
                  <Segmented full mono size="sm" value={imgFormat} onChange={setImgFormat} options={[{ value: "png", label: "PNG" }, { value: "jpg", label: "JPG" }, { value: "webp", label: "WebP" }]} />
                </Field>
                <Field label="Frame" hint="Scrub to pick the still">
                  <SliderRow label="Time" value={frame} min={0} max={Math.max(4, loop * 2)} step={0.1} onChange={setFrame} format={(v) => v.toFixed(1)} unit="s" />
                </Field>
              </>
            )}
            {tab === "video" && (
              <>
                <Field label="Format" hint={support ? (support.mp4 ? "WebCodecs · offline" : "Fallback recorder") : "Checking…"}>
                  <Segmented full mono size="sm" value={vFormat} onChange={setVFormat} options={[{ value: "mp4", label: "MP4 · H.264", disabled: support ? !support.mp4 : false }, { value: "webm", label: "WebM · VP9", disabled: support ? !support.webm : false }]} />
                </Field>
                <Field label="Resolution" hint={`${videoDims.w} × ${videoDims.h}`}>
                  <Segmented full mono size="sm" value={vidSize} onChange={setVidSize} options={[{ value: "720", label: "720p" }, { value: "1080", label: "1080p" }, { value: "1440", label: "1440p" }, { value: "2160", label: "4K" }]} />
                </Field>
                <Field label="Frame rate">
                  <Segmented full mono size="sm" value={fps} onChange={setFps} options={[{ value: "24", label: "24" }, { value: "30", label: "30" }, { value: "60", label: "60" }]} />
                </Field>
                <Field label="Duration" hint={`Loop ≈ ${loop.toFixed(1)}s`}>
                  <SliderRow label="Length" value={duration} min={1} max={30} onChange={setDuration} unit="s" />
                </Field>
              </>
            )}
            {tab === "sequence" && (
              <>
                <Field label="Resolution" hint={`${seqDims.w} × ${seqDims.h}`}>
                  <Segmented full mono size="sm" value={seqSize} onChange={setSeqSize} options={[{ value: "720", label: "720p" }, { value: "1080", label: "1080p" }, { value: "2160", label: "4K" }]} />
                </Field>
                <Field label="Frame rate">
                  <Segmented full mono size="sm" value={seqFps} onChange={setSeqFps} options={[{ value: "12", label: "12" }, { value: "24", label: "24" }, { value: "30", label: "30" }]} />
                </Field>
                <Field label="Duration" hint={`${Math.round(Number(seqFps) * seqDur)} PNG frames`}>
                  <SliderRow label="Length" value={seqDur} min={1} max={12} onChange={setSeqDur} unit="s" />
                </Field>
              </>
            )}
            {tab === "gif" && (
              <>
                <Field label="Width" hint={`${gifDims.w} × ${gifDims.h}`}>
                  <Segmented full mono size="sm" value={gifW} onChange={setGifW} options={["360", "480", "640", "800"].map((v) => ({ value: v, label: v }))} />
                </Field>
                <Field label="Frame rate">
                  <Segmented full mono size="sm" value={gifFps} onChange={setGifFps} options={["10", "15", "20", "25"].map((v) => ({ value: v, label: v }))} />
                </Field>
                <Field label="Timing">
                  <SliderRow label="Length" value={gifDur} min={1} max={10} onChange={setGifDur} unit="s" />
                  <SliderRow label="Colours" value={gifColors} min={16} max={256} step={16} onChange={setGifColors} />
                </Field>
              </>
            )}
            {tab === "source" && source && (
              <ul className="flex flex-col gap-3">
                {source.items.map((it) => (
                  <li key={it.id} className="flex items-center gap-3 border border-line p-3">
                    <span className="flex h-10 w-12 items-center justify-center border border-line bg-hatch font-mono text-[10px] tracking-label uppercase">{it.meta}</span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-title text-[14px]">{it.label}</span>
                      <span className="text-[12px] text-muted">{it.description}</span>
                    </span>
                    <Button size="sm" icon="download" onClick={async () => { try { await it.run(); setResult({ name: it.label, size: 0 }); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } }}>
                      Get
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            {tab === "settings" && (
              <>
                <Field label="File name">
                  <label className="flex h-8 items-center gap-2 border border-line bg-surface px-2.5 focus-within:border-ink">
                    <input value={name} onChange={(e) => setName(e.target.value)} aria-label="File name" className="min-w-0 flex-1 bg-transparent text-[13px] outline-none" />
                    <span className="mono-label">.ext</span>
                  </label>
                </Field>
                <Field label="Content">
                  {hasOverlay ? <ToggleRow label="Include text overlay" on={overlay} onChange={setOverlay} /> : <Meta>This tool has no overlay layer.</Meta>}
                </Field>
                <Field label="Video quality" hint={`${(bitrate / 1e6).toFixed(1)} Mbps @ ${vidSize}p`}>
                  <Segmented full mono size="sm" value={quality} onChange={setQuality} options={[{ value: "draft", label: "Draft" }, { value: "high", label: "High" }, { value: "max", label: "Max" }]} />
                </Field>
              </>
            )}
          </div>
        </div>

        <footer className="flex h-14 shrink-0 items-center gap-3 border-t border-line px-4">
          {busy ? (
            <div className="flex flex-1 items-center gap-3">
              <Pip blink />
              <span className="mono-label w-20 text-ink">{job!.label}</span>
              <div className="relative h-2 flex-1 bg-subtle">
                <div className="absolute inset-y-0 left-0 bg-ink" style={{ width: `${pct}%` }} />
              </div>
              <span className="mono-label w-24 text-right tabular-nums">
                {pad(job!.done, 3)} / {pad(job!.total, 3)}
              </span>
            </div>
          ) : error ? (
            <span className="flex flex-1 items-center gap-2 text-[13px] text-accent">
              <Icon name="x" size={14} /> {error}
            </span>
          ) : result ? (
            <span className="flex flex-1 items-center gap-2 text-[13px]">
              <Icon name="check" size={14} /> Saved <span className="font-mono text-[12px]">{result.name}</span>
              {result.size > 0 && <Meta>{fmtBytes(result.size)}</Meta>}
            </span>
          ) : (
            <span className="flex flex-1 items-center gap-2">
              <Meta>{tab === "source" || tab === "settings" ? "Choose a format tab to render" : `${slug(name)}.${ext[tab]}`}</Meta>
            </span>
          )}
          {busy ? (
            <Button onClick={() => abort.current?.abort()} disabled={tab === "image"}>
              Cancel
            </Button>
          ) : (
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
          )}
          <Button variant="primary" icon="download" disabled={busy || !canRun} onClick={run} className={cn(!canRun && "opacity-40")}>
            {tab === "video" ? "Render video" : tab === "gif" ? "Render GIF" : tab === "sequence" ? "Render frames" : "Download"}
          </Button>
        </footer>
      </div>
    </div>
  );
}
