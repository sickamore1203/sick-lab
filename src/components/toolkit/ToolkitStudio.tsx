"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn, pad } from "@/lib/cn";
import { ai, aiStatus, ApiError, readSite, setPass, textBrand, type AiStatus } from "@/lib/toolkit/client";
import { draftCopy, gaps as findGaps, newProject, normalizeBrand, normalizeComingSoon, normalizeLinkedIn, normalizeOnePager, normalizeProject, normalizeSlide, sampleBrands, uid, type Gap } from "@/lib/toolkit/defaults";
import { brandFromSignals, fileToDataUrl, imageLum, readPdf, sourceText } from "@/lib/toolkit/extract";
import { googleFontsUrl, kitFonts } from "@/lib/toolkit/fonts";
import { kits, slideTypes, type Brand, type ComingSoon, type Item, type KitId, type LinkedIn, type LinkedInPost, type OnePager, type Project, type Slide, type SourceSignals, type Tone } from "@/lib/toolkit/types";
import { Button } from "@/components/ui/Button";
import { Meta, Section, Segmented, Select, SliderRow, Tag } from "@/components/ui/primitives";
import { Shell } from "@/components/studio/Shell";
import { useToolState } from "@/components/studio/kit";
import { GapsCtx } from "./base";
import { slideTypeLabels } from "./deck";
import { ExportKit } from "./ExportKit";
import { ColorField, Field, ItemsEditor, type ItemShape } from "./fields";
import { kitPages, type Page } from "./pages";

const TOOL = { name: "Stealth Support Toolkit", code: "EXP—08" };
const DRAFT_KEY = "sicklab.toolkit.draft";
const START = newProject(sampleBrands[0]);

const itemShapes: Partial<Record<Slide["type"], { shape: ItemShape; max: number; title: string }>> = {
  agenda: { shape: { label: "Section" }, max: 6, title: "Sections" },
  problem: { shape: { label: "Pain point", value: "No.", text: "Consequence" }, max: 4, title: "Pain points" },
  solution: { shape: { label: "Pillar", text: "Detail" }, max: 4, title: "Pillars" },
  product: { shape: { label: "Feature", text: "Detail" }, max: 4, title: "Features" },
  how: { shape: { label: "Step", value: "No.", text: "Detail" }, max: 4, title: "Steps" },
  market: { shape: { label: "Tier", value: "Size", text: "Definition" }, max: 3, title: "Market tiers" },
  traction: { shape: { label: "Metric", value: "Number", text: "Context" }, max: 4, title: "Metrics" },
  business: { shape: { label: "Plan", value: "Price", text: "Who it’s for" }, max: 3, title: "Plans" },
  competition: { shape: { label: "Company", value: "x,y 0–100" }, max: 5, title: "Players (you first)" },
  team: { shape: { label: "Name", value: "Role", text: "Background" }, max: 4, title: "People" },
  roadmap: { shape: { label: "Milestone", value: "When", text: "Detail" }, max: 5, title: "Milestones" },
  ask: { shape: { label: "Use of funds", value: "Share" }, max: 4, title: "Use of funds" },
};
const noteLabel: Partial<Record<Slide["type"], string>> = { cover: "Presenter line", competition: "Axes · x | y", quote: "Attribution" };

type Source = "website" | "pdf" | "describe";
type Busy = { label: string; kits?: Partial<Record<KitId, "run" | "ok" | "err">> } | null;

/* ─────────── a page drawn at full size, scaled to its box ─────────── */
function Scaled({ w, h, children }: { w: number; h: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [s, setS] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setS(Math.min(el.clientWidth / w, el.clientHeight / h));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [w, h]);
  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden">
      <div style={{ width: w, height: h, transform: `scale(${s})`, transformOrigin: "0 0", visibility: s ? "visible" : "hidden" }}>{children}</div>
    </div>
  );
}

function Thumb({ pg, active, gaps, onClick }: { pg: Page; active: boolean; gaps: number; onClick: () => void }) {
  const H = 78;
  const sc = Math.min(H / pg.h, 150 / pg.w);
  return (
    <button type="button" onClick={onClick} title={pg.label} className="group flex shrink-0 flex-col items-start justify-end gap-1.5">
      <span className={cn("relative block overflow-hidden border transition-colors", active ? "border-ink" : "border-line group-hover:border-muted")} style={{ width: pg.w * sc + 2, height: pg.h * sc + 2 }}>
        <span className="pointer-events-none block" style={{ width: pg.w, height: pg.h, transform: `scale(${sc})`, transformOrigin: "0 0" }}>
          {pg.node}
        </span>
        {gaps > 0 && <span className="absolute top-1 right-1 bg-accent px-1 font-mono text-[9px] leading-[14px] text-white">{gaps}</span>}
      </span>
      <Meta className={cn("max-w-[150px] truncate", active && "text-ink")}>{pg.label}</Meta>
    </button>
  );
}

export function ToolkitStudio() {
  const { p, set, patch, history } = useToolState<Project>(START);
  const [sel, setSel] = useState<{ kit: KitId; i: number }>({ kit: "deck", i: 0 });
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [pass, setPassInput] = useState("");
  const [source, setSource] = useState<Source>("website");
  const [url, setUrl] = useState("");
  const [pdf, setPdf] = useState<File | null>(null);
  const [brief, setBrief] = useState("");
  const [signals, setSignals] = useState<SourceSignals | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [notice, setNotice] = useState<{ text: string; tone: "ok" | "err" } | null>(null);
  const [instruction, setInstruction] = useState("");
  const [showGaps, setShowGaps] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [fontTick, setFontTick] = useState(0);
  const restored = useRef(false);
  const pdfInput = useRef<HTMLInputElement>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const jsonInput = useRef<HTMLInputElement>(null);

  const brand = p.brand;
  const pages = useMemo(() => kitPages(p, sel.kit), [p, sel.kit]);
  const i = Math.min(sel.i, pages.length - 1);
  const page = pages[Math.max(0, i)];
  const gapList = useMemo(() => findGaps(p), [p]);
  const aiOn = !!status?.enabled && status.ok;

  const say = useCallback((text: string, tone: "ok" | "err" = "ok") => setNotice({ text, tone }), []);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 4200);
    return () => clearTimeout(t);
  }, [notice]);

  /* restore + autosave */
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) patch(normalizeProject(JSON.parse(raw)));
    } catch {}
  }, [patch]);
  useEffect(() => {
    if (!restored.current) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(p));
      } catch {
        try {
          localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...p, brand: { ...p.brand, image: null } }));
        } catch {}
      }
    }, 400);
    return () => clearTimeout(t);
  }, [p]);

  /* AI availability */
  const refreshStatus = useCallback(() => {
    aiStatus()
      .then(setStatus)
      .catch(() => setStatus({ enabled: false, model: null, locked: false, ok: false }));
  }, []);
  useEffect(() => refreshStatus(), [refreshStatus]);

  /* brand fonts; re-fit text when they arrive */
  const fontUrl = googleFontsUrl([brand.fonts.heading, brand.fonts.body]);
  useEffect(() => {
    if (!fontUrl) return;
    let link = document.getElementById("sicklab-kit-fonts") as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement("link");
      link.id = "sicklab-kit-fonts";
      link.rel = "stylesheet";
      document.head.appendChild(link);
    }
    link.href = fontUrl;
    const bump = () => setFontTick((t) => t + 1);
    link.addEventListener("load", bump);
    document.fonts?.addEventListener?.("loadingdone", bump);
    return () => {
      link?.removeEventListener("load", bump);
      document.fonts?.removeEventListener?.("loadingdone", bump);
    };
  }, [fontUrl]);

  /* ─────────── edits ─────────── */
  const setBrand = (v: Partial<Brand>) => set("brand", { ...brand, ...v });
  const setColor = (k: keyof Brand["colors"], v: string) => set("brand", { ...brand, colors: { ...brand.colors, [k]: v } });
  const setSlide = (idx: number, v: Partial<Slide>) => set("deck", p.deck.map((s, j) => (j === idx ? { ...s, ...v } : s)));
  const setOne = (v: Partial<OnePager>) => set("onePager", { ...p.onePager, ...v });
  const setCs = (v: Partial<ComingSoon>) => set("comingSoon", { ...p.comingSoon, ...v });
  const setLi = (v: Partial<LinkedIn>) => set("linkedin", { ...p.linkedin, ...v });
  const setPost = (k: "announce" | "stat" | "quote", v: Partial<LinkedInPost>) => set("linkedin", { ...p.linkedin, [k]: { ...p.linkedin[k], ...v } });

  const go = (kit: KitId, idx = 0) => setSel({ kit, i: idx });

  const moveSlide = (from: number, to: number) => {
    if (to < 0 || to >= p.deck.length) return;
    const d = [...p.deck];
    const [s] = d.splice(from, 1);
    d.splice(to, 0, s);
    patch({ deck: d });
    setSel({ kit: "deck", i: to });
  };
  const addSlide = (type: Slide["type"] = "solution") => {
    if (p.deck.length >= 20) return say("A deck holds up to 20 slides", "err");
    const s = normalizeSlide({ type, title: "[[Slide title]]", items: itemShapes[type] ? [{ label: "[[Point]]", value: "", text: "" }] : [] });
    const d = [...p.deck];
    d.splice(i + 1, 0, s);
    patch({ deck: d });
    setSel({ kit: "deck", i: i + 1 });
  };
  const removeSlide = () => {
    if (p.deck.length <= 1) return;
    patch({ deck: p.deck.filter((_, j) => j !== i) });
    setSel({ kit: "deck", i: Math.max(0, i - 1) });
  };
  const duplicateSlide = () => {
    if (p.deck.length >= 20) return say("A deck holds up to 20 slides", "err");
    const d = [...p.deck];
    d.splice(i + 1, 0, { ...p.deck[i], id: uid() });
    patch({ deck: d });
    setSel({ kit: "deck", i: i + 1 });
  };

  /* ─────────── uploads ─────────── */
  const uploadLogo = async (f?: File | null) => {
    if (!f) return;
    try {
      const logo = await fileToDataUrl(f, 800);
      setBrand({ logo, logoLum: await imageLum(logo) });
      say("Logo added");
    } catch {
      say("That image can’t be read", "err");
    }
  };
  const uploadImage = async (f?: File | null) => {
    if (!f) return;
    try {
      setBrand({ image: await fileToDataUrl(f, 1800) });
      say("Image added");
    } catch {
      say("That image can’t be read", "err");
    }
  };
  const importJson = async (f?: File | null) => {
    if (!f) return;
    try {
      const proj = normalizeProject(JSON.parse(await f.text()));
      patch(proj);
      setSel({ kit: "deck", i: 0 });
      say(`Loaded ${proj.brand.name}`);
    } catch {
      say("That file isn’t a brand file", "err");
    }
  };

  /* ─────────── AI ─────────── */
  const aiError = (e: unknown) => {
    if (e instanceof ApiError && e.code === "locked") refreshStatus();
    return e instanceof Error ? e.message : "Something went wrong";
  };

  /** Read the chosen source, build the brand (heuristics, then AI if on), then write all four kits. */
  const build = async (writeKits: boolean) => {
    let b = brand;
    let sig = signals;
    try {
      if (source === "website") {
        if (!url.trim()) throw new Error("Add a website address first");
        setBusy({ label: "Reading website…" });
        sig = await readSite(url.trim());
        b = brandFromSignals(sig, b);
      } else if (source === "pdf") {
        if (!pdf) throw new Error("Choose a brand book PDF first");
        sig = await readPdf(pdf, (m) => setBusy({ label: m }));
        b = brandFromSignals(sig, b);
      } else {
        if (!brief.trim()) throw new Error("Describe the brand first");
        sig = null;
        if (!aiOn) b = normalizeBrand({ ...b, description: brief.trim() });
      }
      setSignals(sig);
      if (b.logo && b.logo !== brand.logo) b = { ...b, logoLum: await imageLum(b.logo) };
      if (aiOn) {
        setBusy({ label: "AI is reading the brand…" });
        const src = sourceText(sig, source === "describe" ? `Brief from the user:\n${brief.trim()}` : "");
        const r = await ai<{ brand: Partial<Brand> & { facts?: string } }>({ action: "brand", brand: textBrand(b), source: src });
        const facts = (r.brand.facts ?? "").trim();
        const notes = facts && !b.notes.includes(facts.slice(0, 40)) ? [b.notes.trim(), facts].filter(Boolean).join("\n") : b.notes;
        b = normalizeBrand({ ...b, ...r.brand, notes, logo: b.logo, logoLum: b.logoLum, image: b.image, language: b.language, website: b.website || r.brand.website, mark: undefined });
      }
      set("brand", b);
      say(`Brand ready · ${b.name}`);
      if (writeKits) await writeAll(b);
      else setBusy(null);
    } catch (e) {
      setBusy(null);
      say(aiError(e), "err");
    }
  };

  const applyKit = (kit: KitId, content: unknown, into: Project) => {
    if (kit === "deck") {
      const slides = (content as { slides?: unknown[] }).slides ?? [];
      return { ...into, deck: slides.length ? slides.slice(0, 20).map(normalizeSlide) : into.deck };
    }
    if (kit === "onePager") return { ...into, onePager: normalizeOnePager(content) };
    if (kit === "comingSoon") return { ...into, comingSoon: normalizeComingSoon(content) };
    return { ...into, linkedin: normalizeLinkedIn(content) };
  };

  const writeAll = async (b: Brand) => {
    if (!aiOn) {
      patch({ brand: b, ...draftCopy(b) });
      setBusy(null);
      setSel({ kit: "deck", i: 0 });
      return say("Draft written from the brand form — AI is off, so facts are left as gaps");
    }
    const state: NonNullable<Busy>["kits"] = { deck: "run", onePager: "run", comingSoon: "run", linkedin: "run" };
    setBusy({ label: "AI is writing the kits…", kits: { ...state } });
    let acc: Project = { ...p, brand: b };
    const failed: string[] = [];
    await Promise.all(
      kits.map(async (k) => {
        try {
          const r = await ai<{ content: unknown }>({ action: "copy", kit: k.id, brand: textBrand(b) });
          acc = applyKit(k.id, r.content, acc);
          patch({ [k.id]: acc[k.id] } as Partial<Project>);
          state[k.id] = "ok";
        } catch (e) {
          state[k.id] = "err";
          failed.push(`${k.short}: ${aiError(e)}`);
        }
        setBusy({ label: "AI is writing the kits…", kits: { ...state } });
      }),
    );
    setBusy(null);
    setSel((s) => ({ ...s, i: 0 }));
    if (failed.length) say(failed.join(" · "), "err");
    else say("All four kits written — check “To fill in”");
  };

  const writeKit = async () => {
    if (!aiOn) {
      const d = draftCopy(brand);
      patch({ [sel.kit]: d[sel.kit] } as Partial<Project>);
      return say("Draft reset from the brand form");
    }
    setBusy({ label: `AI is writing the ${kits.find((k) => k.id === sel.kit)!.label.toLowerCase()}…` });
    try {
      const r = await ai<{ content: unknown }>({ action: "copy", kit: sel.kit, brand: textBrand(brand) });
      patch({ [sel.kit]: applyKit(sel.kit, r.content, p)[sel.kit] } as Partial<Project>);
      if (sel.kit === "deck") setSel({ kit: "deck", i: 0 });
      say("Rewritten");
    } catch (e) {
      say(aiError(e), "err");
    } finally {
      setBusy(null);
    }
  };

  const revise = async (scope: "page" | "kit") => {
    if (!instruction.trim()) return say("Tell the AI what to change", "err");
    const slide = sel.kit === "deck" && scope === "page";
    setBusy({ label: "AI is revising…" });
    try {
      const r = await ai<{ content: unknown }>({
        action: "revise",
        kit: sel.kit,
        brand: textBrand(brand),
        instruction,
        ...(slide ? { slide: p.deck[i], outline: p.deck.map((s) => `${s.type}: ${s.title}`) } : { current: sel.kit === "deck" ? { slides: p.deck } : p[sel.kit] }),
      });
      if (slide) setSlide(i, { ...normalizeSlide(r.content), id: p.deck[i].id });
      else patch({ [sel.kit]: applyKit(sel.kit, r.content, p)[sel.kit] } as Partial<Project>);
      setInstruction("");
      say("Revised");
    } catch (e) {
      say(aiError(e), "err");
    } finally {
      setBusy(null);
    }
  };

  /* ─────────── panels ─────────── */
  const gapsOn = (kit: KitId, idx: number) => gapList.filter((g) => g.kit === kit && g.page === idx).length;
  const kitGaps = (kit: KitId) => gapList.filter((g) => g.kit === kit).length;

  const left = (
    <>
      <Section title="Source" index="01">
        <Segmented
          full
          size="sm"
          value={source}
          onChange={setSource}
          options={[
            { value: "website", label: "Website" },
            { value: "pdf", label: "Brand book" },
            { value: "describe", label: "Describe" },
          ]}
        />
        {source === "website" && <Field label="Website" value={url} onChange={setUrl} placeholder="company.com" max={300} />}
        {source === "pdf" && (
          <div className="flex items-center gap-2 py-1">
            <Button size="sm" variant="secondary" icon="upload" onClick={() => pdfInput.current?.click()}>
              Choose PDF
            </Button>
            <Meta className="min-w-0 truncate">{pdf ? pdf.name : "Read in your browser"}</Meta>
            <input ref={pdfInput} type="file" accept="application/pdf" hidden onChange={(e) => setPdf(e.target.files?.[0] ?? null)} />
          </div>
        )}
        {source === "describe" && <Field label="Brief" rows={5} max={4000} value={brief} onChange={setBrief} placeholder="What the company does, for whom, what makes it different, any facts you want used…" />}
        <div className="flex gap-1.5 pt-1">
          <Button variant="primary" size="sm" icon="sparkles" className="flex-1" disabled={!!busy} onClick={() => build(true)}>
            Build kits
          </Button>
          <Button variant="secondary" size="sm" disabled={!!busy} onClick={() => build(false)} title="Update the brand only; keep the copy">
            Brand only
          </Button>
        </div>
        <Meta className="pt-1 normal-case tracking-normal">{aiOn ? "AI reads the source, sets up the brand and writes all four kits. Missing facts become gaps to fill in." : "AI is off: the source sets colours, fonts and logo; copy is drafted from the brand form with gaps for every fact."}</Meta>
      </Section>

      <Section title="Identity" index="02">
        <Field label="Name" value={brand.name} onChange={(v) => setBrand({ name: v })} max={60} />
        <Field label="Tagline" value={brand.tagline} onChange={(v) => setBrand({ tagline: v })} max={140} />
        <Field label="What it does" rows={3} value={brand.description} onChange={(v) => setBrand({ description: v })} max={900} />
        <Field label="Industry" value={brand.industry} onChange={(v) => setBrand({ industry: v })} max={80} />
        <Field label="Audience" value={brand.audience} onChange={(v) => setBrand({ audience: v })} max={200} />
        <Field label="Voice" value={brand.voice} onChange={(v) => setBrand({ voice: v })} max={140} />
        <div className="grid grid-cols-2 gap-1.5">
          <Field label="Website" value={brand.website} onChange={(v) => setBrand({ website: v })} max={200} />
          <Field label="Email" value={brand.email} onChange={(v) => setBrand({ email: v })} max={120} />
        </div>
        <div className="flex items-center justify-between py-1">
          <span className="mono-label">Copy language</span>
          <Segmented
            size="sm"
            value={brand.language}
            onChange={(v) => setBrand({ language: v })}
            options={[
              { value: "English", label: "English" },
              { value: "Vietnamese", label: "Tiếng Việt" },
            ]}
          />
        </div>
      </Section>

      <Section title="Facts" index="03">
        <Field label="Facts the AI may use" hint="metrics, team, dates" rows={5} max={6000} value={brand.notes} onChange={(v) => setBrand({ notes: v })} placeholder={"e.g.\n40 pilot customers\nFounded 2025 in Hà Nội\nCEO: …"} />
        <Meta className="normal-case tracking-normal">The AI never invents numbers or names. Anything not written here becomes a [[gap]].</Meta>
      </Section>

      <Section title="Logo & image" index="04">
        <div className="flex items-center gap-2 py-1">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center border border-line bg-bg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {brand.logo ? <img src={brand.logo} alt="" className="max-h-10 max-w-10 object-contain" /> : <span className="font-mono text-[13px]">{brand.mark}</span>}
          </span>
          <div className="flex flex-1 flex-wrap gap-1">
            <Button size="sm" variant="secondary" icon="upload" onClick={() => logoInput.current?.click()}>
              Logo
            </Button>
            {brand.logo && (
              <Button size="sm" variant="ghost" onClick={() => setBrand({ logo: null, logoLum: null })}>
                Remove
              </Button>
            )}
          </div>
          <input ref={logoInput} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden onChange={(e) => uploadLogo(e.target.files?.[0])} />
        </div>
        <div className="flex items-center gap-2 py-1">
          <span className="block h-12 w-12 shrink-0 border border-line bg-bg bg-cover bg-center" style={brand.image ? { backgroundImage: `url(${brand.image})` } : undefined} />
          <div className="flex flex-1 flex-wrap gap-1">
            <Button size="sm" variant="secondary" icon="upload" onClick={() => imageInput.current?.click()}>
              Image
            </Button>
            {brand.image && (
              <Button size="sm" variant="ghost" onClick={() => setBrand({ image: null })}>
                Remove
              </Button>
            )}
          </div>
          <input ref={imageInput} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => uploadImage(e.target.files?.[0])} />
        </div>
        <Field label="Monogram" hint="used without a logo" value={brand.mark} onChange={(v) => setBrand({ mark: v.slice(0, 3) })} max={3} />
      </Section>

      <Section title="Colours" index="05">
        <div className="grid grid-cols-2 gap-1.5 py-1">
          {(["primary", "secondary", "accent", "ink", "paper"] as const).map((k) => (
            <ColorField key={k} label={k} value={brand.colors[k]} onChange={(v) => setColor(k, v)} />
          ))}
        </div>
      </Section>

      <Section title="Type" index="06">
        <div className="flex items-center justify-between gap-2 py-1">
          <span className="mono-label">Headings</span>
          <Select value={brand.fonts.heading} onChange={(v) => setBrand({ fonts: { ...brand.fonts, heading: v } })} options={kitFonts.map((f) => ({ value: f.name, label: f.name, meta: f.style }))} width={170} />
        </div>
        <div className="flex items-center justify-between gap-2 py-1">
          <span className="mono-label">Body</span>
          <Select value={brand.fonts.body} onChange={(v) => setBrand({ fonts: { ...brand.fonts, body: v } })} options={kitFonts.map((f) => ({ value: f.name, label: f.name, meta: f.style }))} width={170} />
        </div>
        <SliderRow label="Corner radius" value={brand.radius} min={0} max={32} unit="px" onChange={(v) => setBrand({ radius: v })} />
      </Section>

      <Section title="Project" index="07" defaultOpen={false}>
        <span className="mono-label pt-1">Sample brands</span>
        <div className="grid grid-cols-2 gap-1.5 py-1">
          {sampleBrands.map((s) => (
            <Button
              key={s.name}
              size="sm"
              variant="secondary"
              onClick={() => {
                patch(newProject(s));
                setSel({ kit: "deck", i: 0 });
              }}
            >
              {s.name}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5 py-1">
          <Button size="sm" variant="secondary" icon="upload" onClick={() => jsonInput.current?.click()}>
            Open brand file
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              patch(newProject(normalizeBrand({})));
              setSel({ kit: "deck", i: 0 });
            }}
          >
            Blank
          </Button>
          <input ref={jsonInput} type="file" accept="application/json,.json" hidden onChange={(e) => importJson(e.target.files?.[0])} />
        </div>
      </Section>

      <Section title="AI" index="08">
        <div className="flex items-center justify-between py-1">
          <Meta className="text-ink">{status == null ? "Checking…" : status.enabled ? (status.ok ? "Connected" : "Locked") : "Not configured"}</Meta>
          {status?.model && <Meta>{status.model}</Meta>}
        </div>
        {status?.locked && !status.ok && (
          <div className="flex gap-1.5 py-1">
            <input type="password" value={pass} onChange={(e) => setPassInput(e.target.value)} placeholder="Toolkit password" aria-label="Toolkit password" className="h-8 min-w-0 flex-1 border border-line bg-surface px-2 text-[13px] outline-none focus:border-ink" />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setPass(pass);
                setPassInput("");
                refreshStatus();
              }}
            >
              Unlock
            </Button>
          </div>
        )}
        {status && !status.enabled && <Meta className="normal-case tracking-normal">Add ANTHROPIC_API_KEY to the deployment’s environment to turn on writing and revising. Everything else works without it.</Meta>}
      </Section>
    </>
  );

  /* right panel: the selected page */
  const deckEditor = () => {
    const s = p.deck[i];
    if (!s) return null;
    const shape = itemShapes[s.type];
    return (
      <>
        <Section title={`Slide ${pad(i + 1)}`} index={`/${pad(p.deck.length)}`}>
          <div className="flex items-center justify-between gap-2 py-1">
            <span className="mono-label">Layout</span>
            <Select value={s.type} onChange={(v) => setSlide(i, { type: v })} options={slideTypes.map((t) => ({ value: t, label: slideTypeLabels[t] }))} width={170} />
          </div>
          <div className="flex items-center justify-between gap-2 py-1">
            <span className="mono-label">Tone</span>
            <Segmented
              size="sm"
              value={s.tone}
              onChange={(v: Tone) => setSlide(i, { tone: v })}
              options={[
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
                { value: "brand", label: "Brand" },
              ]}
            />
          </div>
          <div className="flex flex-wrap gap-1 py-1">
            <Button size="sm" variant="ghost" disabled={!i} onClick={() => moveSlide(i, i - 1)}>
              ← Move
            </Button>
            <Button size="sm" variant="ghost" disabled={i >= p.deck.length - 1} onClick={() => moveSlide(i, i + 1)}>
              Move →
            </Button>
            <Button size="sm" variant="ghost" onClick={duplicateSlide}>
              Duplicate
            </Button>
            <Button size="sm" variant="ghost" disabled={p.deck.length <= 1} onClick={removeSlide}>
              Delete
            </Button>
          </div>
        </Section>
        <Section title="Copy" index="B1">
          <Field label="Eyebrow" value={s.eyebrow} onChange={(v) => setSlide(i, { eyebrow: v })} max={60} />
          <Field label={s.type === "quote" ? "Quote" : "Title"} rows={2} value={s.title} onChange={(v) => setSlide(i, { title: v })} max={160} />
          {s.type !== "quote" && <Field label="Body" rows={3} value={s.body} onChange={(v) => setSlide(i, { body: v })} max={600} />}
          <Field label={noteLabel[s.type] ?? "Speaker note"} value={s.note} onChange={(v) => setSlide(i, { note: v })} max={160} />
          {shape && <ItemsEditor title={shape.title} shape={shape.shape} max={shape.max} items={s.items} onChange={(v) => setSlide(i, { items: v })} />}
        </Section>
      </>
    );
  };

  const items = (title: string, list: Item[], onChange: (v: Item[]) => void, shape: ItemShape, max: number) => <ItemsEditor title={title} items={list} onChange={onChange} shape={shape} max={max} />;

  const kitEditor = () => {
    if (sel.kit === "deck") return deckEditor();
    if (sel.kit === "onePager") {
      const d = p.onePager;
      return (
        <Section title="One-pager" index="B1">
          <Field label="Eyebrow" value={d.eyebrow} onChange={(v) => setOne({ eyebrow: v })} max={60} />
          <Field label="Headline" rows={2} value={d.headline} onChange={(v) => setOne({ headline: v })} max={140} />
          <Field label="Summary" rows={3} value={d.summary} onChange={(v) => setOne({ summary: v })} max={500} />
          <Field label="Problem" rows={3} value={d.problem} onChange={(v) => setOne({ problem: v })} max={420} />
          <Field label="Solution" rows={3} value={d.solution} onChange={(v) => setOne({ solution: v })} max={420} />
          {items("Features", d.features, (v) => setOne({ features: v }), { label: "Feature", text: "Benefit" }, 4)}
          {items("Stats", d.stats, (v) => setOne({ stats: v }), { label: "Metric", value: "Number" }, 3)}
          <Field label="Quote" rows={2} value={d.quote} onChange={(v) => setOne({ quote: v })} max={280} />
          <div className="grid grid-cols-2 gap-1.5">
            <Field label="Name" value={d.quoteName} onChange={(v) => setOne({ quoteName: v })} max={60} />
            <Field label="Role" value={d.quoteRole} onChange={(v) => setOne({ quoteRole: v })} max={80} />
          </div>
          <Field label="Contact line" value={d.cta} onChange={(v) => setOne({ cta: v })} max={140} />
        </Section>
      );
    }
    if (sel.kit === "comingSoon") {
      const d = p.comingSoon;
      return (
        <Section title="Coming soon" index="B1">
          <Field label="Eyebrow" value={d.eyebrow} onChange={(v) => setCs({ eyebrow: v })} max={60} />
          <Field label="Headline" rows={2} value={d.headline} onChange={(v) => setCs({ headline: v })} max={120} />
          <Field label="Sub-line" rows={3} value={d.sub} onChange={(v) => setCs({ sub: v })} max={260} />
          <div className="grid grid-cols-2 gap-1.5">
            <Field label="Launch" value={d.launch} onChange={(v) => setCs({ launch: v })} max={60} />
            <Field label="Button" value={d.cta} onChange={(v) => setCs({ cta: v })} max={40} />
          </div>
          <Field label="Under the form" value={d.note} onChange={(v) => setCs({ note: v })} max={160} />
          {items("Benefits", d.features, (v) => setCs({ features: v }), { label: "Benefit", value: "No.", text: "One line" }, 3)}
        </Section>
      );
    }
    const li = p.linkedin;
    const post = i === 4 || i === 7 ? "announce" : i === 5 ? "stat" : i === 6 ? "quote" : null;
    return (
      <>
        <Section title="Banners" index="B1" defaultOpen={i <= 1 || i === 8}>
          <Field label="Headline" rows={2} value={li.headline} onChange={(v) => setLi({ headline: v })} max={100} />
          <Field label="Tagline" value={li.tagline} onChange={(v) => setLi({ tagline: v })} max={140} />
          {(i === 2 || i === 3) && <Meta className="normal-case tracking-normal">Avatars use the logo and monogram from the Brand panel.</Meta>}
        </Section>
        {post && (
          <Section title={`Post · ${post}`} index="B2">
            <Field label={post === "quote" ? "Quote" : "Title"} rows={2} value={li[post].title} onChange={(v) => setPost(post, { title: v })} max={140} />
            {post === "stat" && <Field label="Number" value={li.stat.value} onChange={(v) => setPost("stat", { value: v })} max={40} />}
            <Field label={post === "quote" ? "Attribution" : "Supporting line"} rows={2} value={li[post].body} onChange={(v) => setPost(post, { body: v })} max={300} />
            <Field label="Caption" hint={`${li[post].caption.length}/1300`} rows={6} value={li[post].caption} onChange={(v) => setPost(post, { caption: v })} max={1300} />
            <Button size="sm" variant="secondary" onClick={() => navigator.clipboard?.writeText(li[post].caption.replace(/\[\[([^\]]+)\]\]/g, "$1")).then(() => say("Caption copied"))}>
              Copy caption
            </Button>
          </Section>
        )}
      </>
    );
  };

  const kitLabel = kits.find((k) => k.id === sel.kit)!;
  const right = (
    <>
      <Section title="AI" index="B0">
        <Button size="sm" variant="secondary" icon="sparkles" disabled={!!busy} onClick={writeKit} className="w-full">
          {aiOn ? `Rewrite the ${kitLabel.short.toLowerCase()}` : `Reset ${kitLabel.short.toLowerCase()} draft`}
        </Button>
        {aiOn && (
          <>
            <Field label="Ask for a change" rows={3} max={2000} value={instruction} onChange={setInstruction} placeholder={sel.kit === "deck" ? "e.g. Make this a team slide · Shorter title · Turn the points into a 3-step process" : "e.g. Warmer tone · Focus on security · Shorter headline"} />
            <div className="flex gap-1.5">
              {sel.kit === "deck" && (
                <Button size="sm" variant="primary" className="flex-1" disabled={!!busy} onClick={() => revise("page")}>
                  Revise slide
                </Button>
              )}
              <Button size="sm" variant={sel.kit === "deck" ? "secondary" : "primary"} className="flex-1" disabled={!!busy} onClick={() => revise("kit")}>
                Revise {sel.kit === "deck" ? "deck" : kitLabel.short.toLowerCase()}
              </Button>
            </div>
          </>
        )}
      </Section>
      {kitEditor()}
      <GapsSection gaps={gapList} show={showGaps} onShow={setShowGaps} onGo={(g) => go(g.kit, g.page)} />
    </>
  );

  const below = (
    <div className="flex h-[150px] shrink-0 items-stretch gap-3 overflow-x-auto border-t border-line bg-surface px-4 py-3">
      <div className="flex w-[150px] shrink-0 flex-col justify-between gap-1">
        {kits.map((k) => (
          <button key={k.id} type="button" onClick={() => go(k.id)} className={cn("flex items-center justify-between border px-2 py-[3px] text-left text-[12px] transition-colors", sel.kit === k.id ? "border-ink bg-ink text-on-ink" : "border-line hover:border-muted")}>
            <span>{k.short}</span>
            {kitGaps(k.id) > 0 && <span className={cn("font-mono text-[10px]", sel.kit === k.id ? "text-on-ink/70" : "text-accent")}>{kitGaps(k.id)}</span>}
          </button>
        ))}
      </div>
      {pages.map((pg, idx) => (
        <Thumb key={pg.key} pg={pg} active={idx === i} gaps={gapsOn(sel.kit, idx)} onClick={() => setSel({ kit: sel.kit, i: idx })} />
      ))}
      {sel.kit === "deck" && p.deck.length < 20 && (
        <button type="button" onClick={() => addSlide()} className="flex w-[84px] shrink-0 flex-col items-center justify-center gap-1 border border-dashed border-line text-muted hover:border-ink hover:text-ink">
          <span className="text-[20px] leading-none">+</span>
          <Meta>Slide</Meta>
        </button>
      )}
    </div>
  );

  return (
    <div className="relative h-full">
      <GapsCtx.Provider value={showGaps}>
        <Shell
          tool={TOOL}
          history={history}
          out={{ w: page.w, h: page.h }}
          mode={kitLabel.label}
          stageNote={page.label}
          onExport={() => setExporting(true)}
          stage={
            <Scaled key={`${fontTick}:${sel.kit}:${page.key}`} w={page.w} h={page.h}>
              {page.node}
            </Scaled>
          }
          status={[<span key="b">{brand.name}</span>, <span key="g">{gapList.length} to fill in</span>, <span key="a">AI {aiOn ? "on" : "off"}</span>]}
          bottomLeft={
            <div className="flex min-w-0 items-center gap-3">
              <Meta className="text-ink">{page.label}</Meta>
              <Meta>
                {page.w}×{page.h}
              </Meta>
              {busy && (
                <span className="flex items-center gap-2">
                  <span className="h-[6px] w-[6px] animate-pulse bg-accent" />
                  <Meta className="text-ink">{busy.label}</Meta>
                  {busy.kits &&
                    kits.map((k) => (
                      <Tag key={k.id} tone={busy.kits?.[k.id] === "ok" ? "ink" : "outline"}>
                        {k.short}
                        {busy.kits?.[k.id] === "err" ? " ×" : busy.kits?.[k.id] === "ok" ? " ✓" : "…"}
                      </Tag>
                    ))}
                </span>
              )}
            </div>
          }
          below={<div key={fontTick}>{below}</div>}
          left={{ title: "Brand", code: "§A", content: left }}
          right={{ title: "Page", code: "§B", content: right }}
        >
          <ExportKit open={exporting} onClose={() => setExporting(false)} project={p} kit={sel.kit} gapCount={gapList.length} />
        </Shell>
      </GapsCtx.Provider>
      {notice && (
        <div role="status" className={cn("pointer-events-none fixed bottom-14 left-1/2 z-50 max-w-[70vw] -translate-x-1/2 border px-3 py-2 font-mono text-[11px] tracking-label uppercase", notice.tone === "err" ? "border-accent bg-surface text-accent" : "border-ink bg-ink text-on-ink")}>
          {notice.text}
        </div>
      )}
    </div>
  );
}

function GapsSection({ gaps, show, onShow, onGo }: { gaps: Gap[]; show: boolean; onShow: (v: boolean) => void; onGo: (g: Gap) => void }) {
  const names: Record<KitId, string> = { deck: "Slide", onePager: "One-pager", comingSoon: "Coming soon", linkedin: "LinkedIn" };
  return (
    <Section
      title="To fill in"
      index={pad(gaps.length)}
      right={
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={show} onChange={(e) => onShow(e.target.checked)} />
          <span className="mono-label">Highlight</span>
        </label>
      }
    >
      {gaps.length === 0 ? (
        <Meta className="py-1 normal-case tracking-normal">Nothing left to fill in.</Meta>
      ) : (
        <ul className="flex flex-col py-1">
          {gaps.slice(0, 80).map((g, k) => (
            <li key={k}>
              <button type="button" onClick={() => onGo(g)} className="flex w-full items-baseline gap-2 border-b border-line py-1 text-left hover:bg-subtle">
                <Meta className="w-[86px] shrink-0">
                  {names[g.kit]}
                  {g.kit === "deck" ? ` ${pad(g.page + 1)}` : ""}
                </Meta>
                <span className="min-w-0 flex-1 truncate text-[12px] text-ink">{g.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Meta className="normal-case tracking-normal">Write the real fact in place of each [[gap]] in the fields above, or add it under Facts and ask the AI to revise.</Meta>
    </Section>
  );
}
