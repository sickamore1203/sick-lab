"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn, pad } from "@/lib/cn";
import { download } from "@/lib/export";
import {
  adFields,
  adFontsets,
  adFontUrl,
  adLayouts,
  adPalette,
  adPlatforms,
  adSizes,
  adThemes,
  adTopics,
  contrast,
  decodeMedia,
  defaultAdState,
  fileSlug,
  findSize,
  fontQueries,
  imageLuminance,
  normalizeAdState,
  ratioLabel,
  renderBanner,
  resolveLayout,
  type AdAssets,
  type AdField,
  type AdLayout,
  type AdSizeRef,
  type AdState,
  type LoadedMedia,
  type RenderResult,
} from "@/lib/render/adbanner";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Meta, Section, Segmented, Select, SliderRow, Tag, Toggle, ToggleRow } from "@/components/ui/primitives";
import { Shell, SwatchGrid, TileGrid } from "@/components/studio/Shell";
import { PresetsSection, Row, useToolState } from "@/components/studio/kit";

const TOOL = { name: "Ad Banner Creator", code: "EXP—07" };
const DRAFT_KEY = "sicklab.adbanner.draft";
const CHECKER = "repeating-conic-gradient(#e4e4de 0% 25%, #f8f8f4 0% 50%) 0 0 / 16px 16px";
const IAB_LIMIT = 150 * 1024;

const fieldMeta: Record<AdField, { label: string; hint: string; rows: number; max: number }> = {
  eyebrow: { label: "Eyebrow", hint: "Above title", rows: 1, max: 120 },
  title: { label: "Title", hint: "3–7 words", rows: 2, max: 200 },
  subtitle: { label: "Subtitle", hint: "One line", rows: 2, max: 120 },
  body: { label: "Body", hint: "Big frames", rows: 3, max: 600 },
  cta: { label: "Button", hint: "Call to action", rows: 1, max: 120 },
};

/* ─────────────── canvas that renders a banner at its on-screen resolution ─────────────── */
function BannerCanvas({ state, assets, tick, onResult, className, label }: { state: AdState; assets: AdAssets; tick: number; onResult?: (r: RenderResult) => void; className?: string; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(c);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const c = ref.current;
    if (!c || !box.w) return;
    const raf = requestAnimationFrame(() => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const pw = Math.max(1, Math.round(box.w * dpr));
      const ph = Math.max(1, Math.round(box.h * dpr));
      if (c.width !== pw) c.width = pw;
      if (c.height !== ph) c.height = ph;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(pw / state.w, 0, 0, ph / state.h, 0, 0);
      const r = renderBanner(ctx, state.w, state.h, state, assets);
      onResult?.(r);
    });
    return () => cancelAnimationFrame(raf);
  }, [state, assets, tick, box, onResult]);
  return <canvas ref={ref} role="img" aria-label={label} className={cn("block h-full w-full", className)} />;
}

function RatioGlyph({ w, h, size = 18 }: { w: number; h: number; size?: number }) {
  const s = size / Math.max(w, h);
  return (
    <span className="flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <span className="block border border-current" style={{ width: Math.max(3, w * s), height: Math.max(3, h * s) }} />
    </span>
  );
}

function LayoutIcon({ id }: { id: AdLayout }) {
  const paths: Record<AdLayout, ReactNode> = {
    auto: <path d="M9 13l3-3 3 2.5 3-2.5 4 4" />,
    overlay: (
      <>
        <rect x="1" y="2" width="24" height="16" fill="currentColor" opacity=".12" stroke="none" />
        <path d="M4 15h11M4 12h6" />
      </>
    ),
    split: (
      <>
        <rect x="1" y="2" width="11" height="16" fill="currentColor" opacity=".18" stroke="none" />
        <path d="M12 2v16M15 8h7M15 11h5" />
      </>
    ),
    band: (
      <>
        <rect x="1" y="2" width="24" height="9" fill="currentColor" opacity=".18" stroke="none" />
        <path d="M1 11h24M4 14.5h12" />
      </>
    ),
    card: (
      <>
        <rect x="14" y="5" width="8" height="10" fill="currentColor" opacity=".18" />
        <path d="M4 8h7M4 11h5" />
      </>
    ),
    type: (
      <>
        <rect x="18" y="4" width="5" height="5" fill="currentColor" opacity=".18" />
        <path d="M4 12h14M4 15.5h9" />
      </>
    ),
    wide: (
      <>
        <rect x="1" y="7" width="24" height="6" />
        <rect x="1" y="7" width="5" height="6" fill="currentColor" opacity=".18" stroke="none" />
        <path d="M8 10h9" />
        <rect x="19" y="8.6" width="4" height="2.8" fill="currentColor" stroke="none" />
      </>
    ),
    tall: (
      <>
        <rect x="9" y="1" width="8" height="18" />
        <rect x="9" y="1" width="8" height="7" fill="currentColor" opacity=".18" stroke="none" />
        <path d="M11 11h4M11 13.5h3" />
      </>
    ),
  };
  return (
    <span className="flex h-full w-full items-center justify-center text-ink">
      <svg viewBox="0 0 26 20" className="w-3/4" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
        {id !== "wide" && id !== "tall" && <rect x="1" y="2" width="24" height="16" />}
        {paths[id]}
      </svg>
    </span>
  );
}

function TextField({ value, onChange, rows, max, label, disabled }: { value: string; onChange: (v: string) => void; rows: number; max: number; label: string; disabled: boolean }) {
  const cls = cn("w-full border border-line bg-surface px-2 py-1.5 text-[13px] leading-snug outline-none focus:border-ink", disabled && "text-muted");
  return rows > 1 ? (
    <textarea value={value} rows={rows} maxLength={max} aria-label={label} onChange={(e) => onChange(e.target.value)} className={cn(cls, "resize-y")} />
  ) : (
    <input value={value} maxLength={max} aria-label={label} onChange={(e) => onChange(e.target.value)} className={cn(cls, "h-8")} />
  );
}

function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex h-8 flex-1 items-center gap-2 border border-line bg-surface px-1.5 focus-within:border-ink">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${label} colour`} className="h-5 w-5 shrink-0 cursor-pointer border-0 bg-transparent p-0" />
      <span className="flex min-w-0 flex-col leading-none">
        <span className="mono-label">{label}</span>
        <span className="font-mono text-[10px] text-ink uppercase">{value}</span>
      </span>
    </label>
  );
}

type Media = { image: LoadedMedia | null; logo: LoadedMedia | null; logoLum: number };
type ExportResult = { name: string; size: number; iab: boolean }[];

/* ═════════════════════════════ Studio ═════════════════════════════ */
export function AdBannerStudio() {
  const { p, set, patch, history } = useToolState<AdState>(defaultAdState);
  const [media, setMedia] = useState<Media>({ image: null, logo: null, logoLum: 0.5 });
  const [tick, setTick] = useState(0);
  const [result, setResult] = useState<RenderResult | null>(null);
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState<{ text: string; tone: "ok" | "err" } | null>(null);
  const [customW, setCustomW] = useState("");
  const [customH, setCustomH] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileImg = useRef<HTMLInputElement>(null);
  const fileLogo = useRef<HTMLInputElement>(null);
  const restored = useRef(false);
  const mediaRef = useRef(media);
  const kitState = useDeferredValue(p);

  const assets = useMemo<AdAssets>(() => ({ image: media.image, logo: media.logo, logoLuminance: media.logoLum }), [media]);
  const layout = resolveLayout(p);
  const sizeRef = findSize(p.sizeKey);
  const platform = adPlatforms.find((x) => x.id === p.plat) ?? adPlatforms[0];
  const pal = adPalette(p);
  const kit = adSizes.filter((s) => p.kit.includes(s.key));

  const say = useCallback((text: string, tone: "ok" | "err" = "ok") => setNotice({ text, tone }), []);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 3600);
    return () => clearTimeout(t);
  }, [notice]);

  /* restore + autosave the draft (images stay in memory only) */
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) patch(normalizeAdState(JSON.parse(raw)));
    } catch {}
  }, [patch]);
  useEffect(() => {
    if (!restored.current) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(p));
      } catch {}
    }, 300);
    return () => clearTimeout(t);
  }, [p]);

  /* web fonts for the banner fontsets; redraw when they arrive */
  useEffect(() => {
    let link = document.getElementById("sicklab-ad-fonts") as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement("link");
      link.id = "sicklab-ad-fonts";
      link.rel = "stylesheet";
      link.href = adFontUrl;
      document.head.appendChild(link);
    }
    const bump = () => setTick((t) => t + 1);
    link.addEventListener("load", bump);
    document.fonts?.addEventListener?.("loadingdone", bump);
    return () => {
      link?.removeEventListener("load", bump);
      document.fonts?.removeEventListener?.("loadingdone", bump);
    };
  }, []);
  useEffect(() => {
    let live = true;
    Promise.all(fontQueries(p.font).map((q) => document.fonts.load(q)))
      .catch(() => {})
      .then(() => live && setTick((t) => t + 1));
    return () => {
      live = false;
    };
  }, [p.font]);

  /* media */
  useEffect(() => {
    mediaRef.current = media;
  }, [media]);
  useEffect(
    () => () => {
      // revoke object URLs on unmount
      if (mediaRef.current.image) URL.revokeObjectURL(mediaRef.current.image.url);
      if (mediaRef.current.logo) URL.revokeObjectURL(mediaRef.current.logo.url);
    },
    [],
  );
  const upload = useCallback(
    async (file: File | null | undefined, kind: "image" | "logo") => {
      if (!file) return;
      try {
        const m = await decodeMedia(file);
        setMedia((prev) => {
          if (prev[kind]) URL.revokeObjectURL(prev[kind]!.url);
          return kind === "logo" ? { ...prev, logo: m, logoLum: imageLuminance(m) } : { ...prev, image: m };
        });
        // vector art reads best contained, not cropped
        if (kind === "image" && m.svg) patch({ fit: "contain" });
        if (kind === "logo" && p.logoPos === "inline" && (layout === "wide" || layout === "tall")) patch({ logoPos: "tr" });
        say(`${kind === "logo" ? "Logo" : "Image"} loaded · ${m.w}×${m.h}`);
      } catch (e) {
        say(e instanceof Error ? e.message : "This file can't be read", "err");
      }
    },
    [patch, say, p.logoPos, layout],
  );
  const removeMedia = (kind: "image" | "logo") =>
    setMedia((prev) => {
      if (prev[kind]) URL.revokeObjectURL(prev[kind]!.url);
      return { ...prev, [kind]: null };
    });

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") return;
      for (const item of Array.from(e.clipboardData?.items ?? []))
        if (item.type.startsWith("image/")) {
          e.preventDefault();
          upload(item.getAsFile(), "image");
          break;
        }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [upload]);

  /* size */
  const chooseSize = (s: AdSizeRef) => patch({ w: s.w, h: s.h, sizeKey: s.key, plat: s.plat });
  const applyCustom = () => {
    const w = Math.round(Number(customW));
    const h = Math.round(Number(customH));
    if (!(w >= 40 && h >= 40 && w <= 6000 && h <= 6000)) return say("Width and height must be 40–6000 px", "err");
    patch({ w, h, sizeKey: "custom" });
  };
  const toggleKit = (key: string) => set("kit", p.kit.includes(key) ? p.kit.filter((k) => k !== key) : [...p.kit, key]);

  const sizeName = sizeRef ? `${sizeRef.platName} · ${sizeRef.name}` : "Custom";
  const textContrast = contrast(pal.ink, pal.bg);
  const warn = result && (result.truncated || result.dropped.length) ? [result.truncated && "copy trimmed", result.dropped.length && `hidden: ${result.dropped.join(", ")}`].filter(Boolean).join(" · ") : null;

  return (
    <div
      className="relative h-full"
      onDragOver={(e) => {
        if (Array.from(e.dataTransfer.types).includes("Files")) {
          e.preventDefault();
          setDragOver(true);
        }
      }}
      onDragLeave={(e) => e.currentTarget === e.target && setDragOver(false)}
      onDrop={(e) => {
        const f = e.dataTransfer.files?.[0];
        setDragOver(false);
        if (f) {
          e.preventDefault();
          upload(f, "image");
        }
      }}
    >
      <Shell
        tool={TOOL}
        history={history}
        out={{ w: p.w, h: p.h }}
        mode={adLayouts.find((l) => l.id === layout)!.label}
        onExport={() => setExporting(true)}
        stageBg={p.transparentBg ? CHECKER : undefined}
        stageNote={sizeName}
        stage={<BannerCanvas state={p} assets={assets} tick={tick} onResult={setResult} label={`Banner preview — ${p.tx.title}`} />}
        status={[<span key="r">{ratioLabel(p.w, p.h)}</span>, <span key="f">{adFontsets.find((f) => f.id === p.font)!.name}</span>, <span key="k">Kit {pad(kit.length)}</span>]}
        bottomLeft={
          <div className="flex min-w-0 items-center gap-3">
            <Meta className="text-ink">{sizeName}</Meta>
            <Meta>
              {p.w}×{p.h} · {ratioLabel(p.w, p.h)}
            </Meta>
            {p.layout === "auto" && <Meta>Auto → {adLayouts.find((l) => l.id === layout)!.label}</Meta>}
            {warn && (
              <span className="flex items-center gap-1.5">
                <span className="h-[6px] w-[6px] bg-accent" />
                <Meta className="text-accent">{warn}</Meta>
              </span>
            )}
          </div>
        }
        below={
          kit.length > 0 && (
            <div className="flex h-[136px] shrink-0 items-stretch gap-3 overflow-x-auto border-t border-line bg-surface px-4 py-3">
              <div className="flex w-[92px] shrink-0 flex-col justify-between">
                <Meta className="text-ink">Size kit</Meta>
                <Meta>{pad(kit.length)} sizes</Meta>
                <Button size="sm" icon="download" onClick={() => setExporting(true)}>
                  ZIP
                </Button>
              </div>
              {kit.map((s) => {
                const sc = Math.min(132 / s.w, 84 / s.h);
                const active = s.w === p.w && s.h === p.h;
                return (
                  <button key={s.key} type="button" onClick={() => chooseSize(s)} title={`${s.platName} · ${s.name}`} className="group flex shrink-0 flex-col items-center justify-end gap-1.5">
                    <span className={cn("relative block border transition-colors", active ? "border-ink" : "border-line group-hover:border-muted")} style={{ width: s.w * sc + 2, height: s.h * sc + 2, background: p.transparentBg ? CHECKER : undefined }}>
                      <BannerCanvas state={{ ...kitState, w: s.w, h: s.h }} assets={assets} tick={tick} label={`${s.name} preview`} />
                      {active && <span className="absolute -top-[3px] -right-[3px] h-[5px] w-[5px] bg-accent" />}
                    </span>
                    <Meta className={active ? "text-ink" : undefined}>
                      {s.w}×{s.h}
                    </Meta>
                  </button>
                );
              })}
            </div>
          )
        }
        left={{
          title: "Content",
          code: "§A",
          content: (
            <>
              <Section title="Template" index={pad(adTopics.length)}>
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  {adTopics.map((t) => {
                    const sel = t.id === p.topic;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={sel}
                        onClick={() => patch({ topic: t.id, tx: { ...t.tx } })}
                        className={cn("relative flex h-9 items-center gap-2 border px-2 text-left transition-colors", sel ? "border-ink bg-subtle" : "border-line hover:border-muted")}
                      >
                        <span className="w-7 shrink-0 font-mono text-[10px] tracking-label text-muted">{t.tag}</span>
                        <span className="truncate text-[12px]">{t.name}</span>
                        {sel && <span className="absolute -top-[3px] -right-[3px] h-[5px] w-[5px] bg-accent" />}
                      </button>
                    );
                  })}
                </div>
                <Meta className="pt-1">Sets copy + code visual</Meta>
              </Section>

              <Section title="Copy" index="A.2">
                {adFields.map((k) => (
                  <div key={k} className="flex flex-col gap-1 border-b border-line py-2 last:border-b-0">
                    <div className="flex items-center gap-2">
                      <Toggle on={p.on[k]} onChange={(v) => set("on", { ...p.on, [k]: v })} label={`Show ${fieldMeta[k].label}`} />
                      <span className={cn("mono-label-lg", p.on[k] ? "text-ink" : "text-muted")}>{fieldMeta[k].label}</span>
                      <span className="flex-1" />
                      <span className="mono-label text-muted/80">{fieldMeta[k].hint}</span>
                    </div>
                    <TextField label={fieldMeta[k].label} value={p.tx[k]} rows={fieldMeta[k].rows} max={fieldMeta[k].max} disabled={!p.on[k]} onChange={(v) => set("tx", { ...p.tx, [k]: v })} />
                  </div>
                ))}
                <span className="mono-label pt-1">Eyebrow style</span>
                <Segmented full mono size="sm" value={p.eyebrowStyle} onChange={(v) => set("eyebrowStyle", v)} options={[{ value: "caps", label: "Caps" }, { value: "rule", label: "Rule" }, { value: "plain", label: "Plain" }]} />
                <span className="mono-label pt-1">Button style</span>
                <Segmented full mono size="sm" value={p.ctaStyle} onChange={(v) => set("ctaStyle", v)} options={[{ value: "solid", label: "Solid" }, { value: "outline", label: "Line" }, { value: "light", label: "Invert" }, { value: "link", label: "Link" }]} />
              </Section>

              <Section title="Visual" index="A.3">
                <input ref={fileImg} type="file" accept="image/*,.svg" hidden onChange={(e) => (upload(e.target.files?.[0], "image"), (e.target.value = ""))} />
                {media.image ? (
                  <div className="flex items-center gap-2.5 border border-line p-1.5">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local object URL */}
                    <img src={media.image.url} alt="" className="h-11 w-11 border border-line object-cover" />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[12px]">{media.image.name}</span>
                      <Meta>
                        {media.image.svg ? "SVG" : "Bitmap"} · {media.image.w}×{media.image.h}
                      </Meta>
                    </div>
                    <Button size="sm" variant="ghost" icon="upload" aria-label="Replace image" onClick={() => fileImg.current?.click()} />
                    <Button size="sm" variant="ghost" icon="x" aria-label="Remove image" onClick={() => removeMedia("image")} />
                  </div>
                ) : (
                  <button type="button" onClick={() => fileImg.current?.click()} className={cn("bg-hatch flex h-16 flex-col items-center justify-center gap-1 border border-dashed transition-colors", dragOver ? "border-accent" : "border-line hover:border-ink")}>
                    <span className="flex items-center gap-1.5 bg-surface px-1.5 py-[2px] text-[12px]">
                      <Icon name="upload" size={13} /> Drop, paste or choose an image
                    </span>
                    <span className="bg-surface px-1 font-mono text-[9px] tracking-label text-muted uppercase">PNG · JPG · WebP · SVG — up to 25 MB</span>
                  </button>
                )}
                {media.image ? (
                  <>
                    <Row label="Fit">
                      <Segmented full mono size="sm" value={p.fit} onChange={(v) => set("fit", v)} options={[{ value: "cover", label: "Fill" }, { value: "contain", label: "Fit inside" }]} />
                    </Row>
                    {p.fit === "cover" && (
                      <Row label="Focal point">
                        <div className="grid w-[66px] grid-cols-3 gap-[2px] border border-line p-[2px]">
                          {[0, 0.5, 1].flatMap((y) =>
                            [0, 0.5, 1].map((x) => {
                              const on = p.focus[0] === x && p.focus[1] === y;
                              return <button key={`${x}${y}`} type="button" aria-label={`Focal point ${x * 100}% ${y * 100}%`} aria-pressed={on} onClick={() => set("focus", [x, y])} className={cn("h-5 border", on ? "border-ink bg-ink" : "border-line hover:border-muted")} />;
                            }),
                          )}
                        </div>
                      </Row>
                    )}
                    <SliderRow label="Opacity" value={p.imgOpacity} min={10} max={100} onChange={(v) => set("imgOpacity", v)} unit="%" />
                    <SliderRow label="Scrim" value={p.scrim} min={0} max={90} onChange={(v) => set("scrim", v)} unit="%" />
                  </>
                ) : (
                  <Row label="Placeholder">
                    <Segmented full mono size="sm" value={p.visual} onChange={(v) => set("visual", v)} options={[{ value: "code", label: "Code" }, { value: "grid", label: "Tag" }, { value: "none", label: "None" }]} />
                  </Row>
                )}
              </Section>

              <Section title="Logo" index="A.4">
                <input ref={fileLogo} type="file" accept="image/*,.svg" hidden onChange={(e) => (upload(e.target.files?.[0], "logo"), (e.target.value = ""))} />
                <div className="flex items-center gap-2.5">
                  <span className="bg-hatch flex h-11 w-11 shrink-0 items-center justify-center border border-line">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local object URL */}
                    {media.logo && <img src={media.logo.url} alt="" className="max-h-9 max-w-9 object-contain" />}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[12px]">{media.logo ? media.logo.name : "No logo"}</span>
                    <Meta>{media.logo ? `${media.logo.w}×${media.logo.h}` : "Transparent PNG or SVG"}</Meta>
                  </div>
                  <Button size="sm" icon="upload" onClick={() => fileLogo.current?.click()}>
                    {media.logo ? "Replace" : "Upload"}
                  </Button>
                  {media.logo && <Button size="sm" variant="ghost" icon="x" aria-label="Remove logo" onClick={() => removeMedia("logo")} />}
                </div>
                {media.logo && (
                  <>
                    <Row label="Position">
                      <Select
                        value={p.logoPos}
                        onChange={(v) => set("logoPos", v)}
                        options={[
                          { value: "inline", label: "Above the text" },
                          { value: "tl", label: "Top left" },
                          { value: "tr", label: "Top right" },
                          { value: "bl", label: "Bottom left" },
                          { value: "br", label: "Bottom right" },
                        ]}
                      />
                    </Row>
                    {p.logoPos !== "inline" && (
                      <>
                        <SliderRow label="Logo size" value={p.logoSize} min={4} max={22} onChange={(v) => set("logoSize", v)} unit="%" />
                        <ToggleRow label="Backing plate" on={p.logoPlate} onChange={(v) => set("logoPlate", v)} hint="For busy images" />
                      </>
                    )}
                  </>
                )}
              </Section>

              <PresetsSection storageKey="sicklab.adbanner.presets" current={p} onLoad={(v) => patch(normalizeAdState(v))} describe={(v) => `${v.w}×${v.h}`} />
            </>
          ),
        }}
        right={{
          title: "Design",
          code: "§B",
          content: (
            <>
              <Section title="Size" index="B.1">
                <Select value={p.plat} onChange={(v) => set("plat", v)} options={adPlatforms.map((x) => ({ value: x.id, label: x.name, meta: pad(x.sizes.length) }))} />
                <ul className="flex flex-col pt-1">
                  {platform.sizes.map((s, i) => {
                    const ref = adSizes.find((x) => x.key === `${platform.id}:${i}`)!;
                    const sel = p.sizeKey === ref.key;
                    const inKit = p.kit.includes(ref.key);
                    return (
                      <li key={ref.key} className={cn("group flex h-8 items-center gap-2 border-b border-line last:border-b-0", sel && "bg-subtle")}>
                        <button type="button" aria-pressed={sel} onClick={() => chooseSize(ref)} className={cn("flex h-full min-w-0 flex-1 items-center gap-2 pl-1 text-left", sel ? "text-ink" : "text-muted hover:text-ink")}>
                          <RatioGlyph w={s.w} h={s.h} />
                          <span className="flex-1 truncate text-[12px] text-ink">{s.name}</span>
                          <span className="font-mono text-[10px] tracking-label">
                            {s.w}×{s.h}
                          </span>
                        </button>
                        <button type="button" aria-pressed={inKit} aria-label={`${inKit ? "Remove" : "Add"} ${s.name} ${inKit ? "from" : "to"} the size kit`} title={inKit ? "In size kit" : "Add to size kit"} onClick={() => toggleKit(ref.key)} className={cn("mr-1 flex h-5 w-5 items-center justify-center border transition-colors", inKit ? "border-ink bg-ink text-on-ink" : "border-line text-muted hover:border-ink hover:text-ink")}>
                          <Icon name={inKit ? "check" : "plus"} size={11} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <div className="flex items-center gap-1.5 pt-1.5">
                  <input inputMode="numeric" value={customW} placeholder={String(p.w)} onChange={(e) => setCustomW(e.target.value.replace(/\D/g, ""))} aria-label="Custom width" className="h-7 w-0 flex-1 border border-line bg-surface px-2 font-mono text-[11px] outline-none focus:border-ink" />
                  <span className="font-mono text-[11px] text-muted">×</span>
                  <input inputMode="numeric" value={customH} placeholder={String(p.h)} onChange={(e) => setCustomH(e.target.value.replace(/\D/g, ""))} onKeyDown={(e) => e.key === "Enter" && applyCustom()} aria-label="Custom height" className="h-7 w-0 flex-1 border border-line bg-surface px-2 font-mono text-[11px] outline-none focus:border-ink" />
                  <Button size="sm" onClick={applyCustom}>
                    Custom
                  </Button>
                </div>
              </Section>

              <Section title="Layout" index={p.layout === "auto" ? `Auto → ${adLayouts.find((l) => l.id === layout)!.label}` : "B.2"}>
                <TileGrid items={adLayouts} value={p.layout} onChange={(v) => set("layout", v)} cols={4} render={(id) => <LayoutIcon id={id} />} />
                {layout !== "overlay" && <ToggleRow label="Swap sides" on={p.swap} onChange={(v) => set("swap", v)} />}
                {layout === "split" && <SliderRow label="Visual share" value={Math.round(p.splitRatio * 100)} min={25} max={75} onChange={(v) => set("splitRatio", v / 100)} unit="%" />}
              </Section>

              <Section title="Colour" index="B.3">
                <SwatchGrid items={adThemes.map((t) => ({ id: t.id, name: t.name, colors: [t.bg, t.ink, t.acc] }))} value={p.custom.bg || p.custom.ink || p.custom.acc ? ("" as never) : p.theme} onChange={(v) => patch({ theme: v, custom: { bg: null, ink: null, acc: null } })} cols={5} />
                <div className="flex gap-1.5 pt-1.5">
                  <ColorInput label="Bg" value={pal.bg} onChange={(v) => set("custom", { ...p.custom, bg: v, ink: null })} />
                  <ColorInput label="Text" value={pal.ink} onChange={(v) => set("custom", { ...p.custom, ink: v })} />
                  <ColorInput label="Accent" value={pal.acc} onChange={(v) => set("custom", { ...p.custom, acc: v })} />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <Meta className={textContrast < 4.5 ? "text-accent" : undefined}>
                    Contrast {textContrast.toFixed(1)}:1 · {textContrast >= 7 ? "AAA" : textContrast >= 4.5 ? "AA" : textContrast >= 3 ? "AA large" : "Fail"}
                  </Meta>
                  {(p.custom.bg || p.custom.ink || p.custom.acc) && (
                    <button type="button" className="mono-label hover:text-ink" onClick={() => set("custom", { bg: null, ink: null, acc: null })}>
                      Reset colours
                    </button>
                  )}
                </div>
                <ToggleRow label="Gradient" on={p.grad} onChange={(v) => set("grad", v)} />
                <ToggleRow label="Transparent" on={p.transparentBg} onChange={(v) => set("transparentBg", v)} hint="PNG alpha" />
              </Section>

              <Section title="Type" index="B.4">
                <Select value={p.font} onChange={(v) => set("font", v)} options={adFontsets.map((f) => ({ value: f.id, label: f.name, meta: f.id === "geist" || f.id === "mono" ? "Lab" : "Google" }))} />
                <Row label="Align">
                  <Segmented full mono size="sm" value={p.align} onChange={(v) => set("align", v)} options={[{ value: "left", label: "Left" }, { value: "center", label: "Centre" }, { value: "right", label: "Right" }]} />
                </Row>
                <Row label="Position">
                  <Segmented full mono size="sm" value={p.valign} onChange={(v) => set("valign", v)} options={[{ value: "top", label: "Top" }, { value: "center", label: "Middle" }, { value: "bottom", label: "Bottom" }]} />
                </Row>
                <ToggleRow label="Uppercase title" on={p.upper} onChange={(v) => set("upper", v)} />
                <SliderRow label="Corner radius" value={p.radius} min={0} max={48} onChange={(v) => set("radius", v)} />
              </Section>

              <Section title="Size kit" index={pad(kit.length)}>
                <div className="flex flex-wrap gap-1 pt-1">
                  {kit.length === 0 && <Meta>Add sizes with + in B.1</Meta>}
                  {kit.map((s) => (
                    <button key={s.key} type="button" onClick={() => toggleKit(s.key)} title={`Remove ${s.platName} · ${s.name}`} className="group flex h-6 items-center gap-1 border border-line px-1.5 font-mono text-[10px] tracking-label hover:border-ink">
                      {s.w}×{s.h}
                      <Icon name="x" size={10} className="text-muted group-hover:text-ink" />
                    </button>
                  ))}
                </div>
                <div className="flex gap-1.5 pt-1.5">
                  <Button size="sm" icon="plus" onClick={() => set("kit", [...new Set([...p.kit, ...platform.sizes.map((_, i) => `${platform.id}:${i}`)])])}>
                    All {platform.name.split(" ")[0]}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => set("kit", [])} disabled={!kit.length}>
                    Clear
                  </Button>
                </div>
              </Section>
            </>
          ),
        }}
      >
        <ExportBanner open={exporting} onClose={() => setExporting(false)} state={p} assets={assets} kit={kit} />
      </Shell>

      {notice && (
        <div role="status" className={cn("pointer-events-none fixed bottom-14 left-1/2 z-50 -translate-x-1/2 border px-3 py-2 font-mono text-[11px] tracking-label uppercase", notice.tone === "err" ? "border-accent bg-surface text-accent" : "border-ink bg-ink text-on-ink")}>
          {notice.text}
        </div>
      )}
      {dragOver && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-ink/20">
          <span className="border border-ink bg-surface px-4 py-3 font-mono text-[12px] tracking-label uppercase">Drop to use as the visual</span>
        </div>
      )}
    </div>
  );
}

/* ═════════════════════════════ Export ═════════════════════════════ */
function toBlob(c: HTMLCanvasElement, type: string, q?: number) {
  return new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Encoding failed"))), type, q));
}

function ExportBanner({ open, onClose, state, assets, kit }: { open: boolean; onClose: () => void; state: AdState; assets: AdAssets; kit: AdSizeRef[] }) {
  const [scope, setScope] = useState<"current" | "kit">("current");
  const [format, setFormat] = useState<"png" | "jpg" | "webp">("png");
  const [scale, setScale] = useState<"1" | "2" | "3">("1");
  const [quality, setQuality] = useState(90);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const [done, setDone] = useState<ExportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);

  if (!open) return null;
  const prefix = fileSlug(name || state.tx.title || state.tx.eyebrow);
  const targets: { w: number; h: number; tag: string; iab: boolean }[] =
    scope === "kit" ? kit.map((s) => ({ w: s.w, h: s.h, tag: `${s.plat}-${fileSlug(s.name)}`, iab: s.plat === "gdn" })) : [{ w: state.w, h: state.h, tag: "", iab: state.sizeKey.startsWith("gdn") }];
  const k = Number(scale);
  const mime = format === "png" ? "image/png" : format === "jpg" ? "image/jpeg" : "image/webp";
  const alphaLost = state.transparentBg && format === "jpg";

  const run = async () => {
    setBusy({ done: 0, total: targets.length });
    setDone(null);
    setError(null);
    try {
      await Promise.race([Promise.all(fontQueries(state.font).map((q) => document.fonts.load(q))), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
      const files: { name: string; data: Blob; iab: boolean }[] = [];
      for (const [i, t] of targets.entries()) {
        const c = document.createElement("canvas");
        c.width = t.w * k;
        c.height = t.h * k;
        const ctx = c.getContext("2d")!;
        if (alphaLost) {
          ctx.fillStyle = adPalette(state).bg;
          ctx.fillRect(0, 0, c.width, c.height);
        }
        ctx.setTransform(k, 0, 0, k, 0, 0);
        renderBanner(ctx, t.w, t.h, state, assets);
        const blob = await toBlob(c, mime, format === "png" ? undefined : quality / 100);
        files.push({ name: `${prefix}${t.tag ? `-${t.tag}` : ""}-${t.w}x${t.h}${k > 1 ? `@${k}x` : ""}.${format}`, data: blob, iab: t.iab });
        setBusy({ done: i + 1, total: targets.length });
        await new Promise((r) => setTimeout(r, 0));
      }
      if (files.length === 1) download(files[0].data, files[0].name);
      else {
        const { zip } = await import("fflate");
        const entries: Record<string, [Uint8Array, { level: 0 }]> = {};
        for (const f of files) entries[f.name] = [new Uint8Array(await f.data.arrayBuffer()), { level: 0 }];
        entries[`${prefix}-settings.json`] = [new TextEncoder().encode(JSON.stringify(state, null, 2)), { level: 0 }];
        const data = await new Promise<Uint8Array>((res, rej) => zip(entries, (err, out) => (err ? rej(err) : res(out))));
        download(new Blob([data.slice()], { type: "application/zip" }), `${prefix}-ad-kit.zip`);
      }
      setDone(files.map((f) => ({ name: f.name, size: f.data.size, iab: f.iab })));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 p-6" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Export banners" className="crosshair flex max-h-full w-[560px] max-w-full flex-col border border-ink bg-surface">
        <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line px-4">
          <Icon name="download" size={16} />
          <span className="text-title text-[15px]">Export</span>
          <Tag tone="outline">{TOOL.code}</Tag>
          <span className="flex-1" />
          <Meta>No watermark · no limits</Meta>
          <Button variant="ghost" icon="x" aria-label="Close" onClick={onClose} disabled={!!busy} />
        </header>
        <div className="flex flex-col gap-3 overflow-y-auto p-4">
          <Row label="Scope">
            <Segmented
              full
              mono
              size="sm"
              value={scope}
              onChange={setScope}
              options={[
                { value: "current", label: `Current ${state.w}×${state.h}` },
                { value: "kit", label: `Size kit · ${pad(kit.length)}`, disabled: !kit.length },
              ]}
            />
          </Row>
          <Row label="Format">
            <Segmented full mono size="sm" value={format} onChange={setFormat} options={[{ value: "png", label: "PNG" }, { value: "jpg", label: "JPG" }, { value: "webp", label: "WebP" }]} />
          </Row>
          <Row label="Density">
            <Segmented full mono size="sm" value={scale} onChange={setScale} options={[{ value: "1", label: "1×" }, { value: "2", label: "2× Retina" }, { value: "3", label: "3×" }]} />
          </Row>
          {format !== "png" && <SliderRow label="Quality" value={quality} min={40} max={100} onChange={setQuality} unit="%" />}
          <Row label="File name">
            <input value={name} placeholder={prefix} onChange={(e) => setName(e.target.value)} aria-label="File name prefix" className="h-8 w-full border border-line bg-surface px-2 font-mono text-[12px] outline-none focus:border-ink" />
          </Row>
          {alphaLost && <Meta className="text-accent">JPG has no alpha — transparency is flattened onto the background colour</Meta>}
          {scale !== "1" && targets.some((t) => t.iab) && <Meta className="text-accent">IAB display slots expect 1× files — use 2× only where the network allows it</Meta>}

          <div className="border border-line">
            <div className="flex h-8 items-center justify-between border-b border-line px-2.5">
              <Meta className="text-ink">{targets.length === 1 ? "File" : `${pad(targets.length)} files · ZIP`}</Meta>
              <Meta>{format.toUpperCase()}</Meta>
            </div>
            <ul className="max-h-[180px] overflow-y-auto">
              {targets.map((t, i) => {
                const r = done?.[i];
                const over = r && t.iab && r.size > IAB_LIMIT;
                return (
                  <li key={i} className="flex h-7 items-center gap-2 border-b border-line px-2.5 last:border-b-0">
                    <RatioGlyph w={t.w} h={t.h} size={14} />
                    <span className="flex-1 truncate font-mono text-[10px] tracking-label">
                      {t.w * k}×{t.h * k}
                      {t.tag && <span className="text-muted"> · {t.tag}</span>}
                    </span>
                    {r && <span className={cn("font-mono text-[10px] tracking-label", over ? "text-accent" : "text-muted")}>{r.size > 1e6 ? `${(r.size / 1e6).toFixed(2)} MB` : `${Math.max(1, Math.round(r.size / 1024))} KB`}{over && " > 150 KB"}</span>}
                  </li>
                );
              })}
            </ul>
          </div>
          {busy && (
            <div className="flex flex-col gap-1">
              <div className="h-1.5 bg-subtle">
                <div className="h-full bg-ink transition-[width]" style={{ width: `${(busy.done / busy.total) * 100}%` }} />
              </div>
              <Meta>
                Rendering {pad(busy.done)} / {pad(busy.total)}
              </Meta>
            </div>
          )}
          {error && <Meta className="text-accent">Export failed — {error}</Meta>}
          {done && !busy && <Meta className="text-ink">Downloaded {done.length === 1 ? done[0].name : `${pad(done.length)} files as ZIP`}</Meta>}
        </div>
        <footer className="flex h-12 shrink-0 items-center gap-2 border-t border-line px-4">
          <Button variant="ghost" size="sm" onClick={() => download(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }), `${prefix}-settings.json`)}>
            Settings JSON
          </Button>
          <span className="flex-1" />
          <Button variant="secondary" onClick={onClose} disabled={!!busy}>
            Close
          </Button>
          <Button variant="primary" icon="download" onClick={run} disabled={!!busy || !targets.length}>
            {targets.length > 1 ? `Export ${targets.length} files` : `Export ${format.toUpperCase()}`}
          </Button>
        </footer>
      </div>
    </div>
  );
}
