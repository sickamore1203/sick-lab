"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn, pad } from "@/lib/cn";
import { ai, aiStatus, ApiError, readSite, setPass, textBrand, type AiStatus } from "@/lib/toolkit/client";
import { draftCopy, emptyBrand, gaps as findGaps, newProject, normalizeBrand, normalizeComingSoon, normalizeLinkedIn, normalizeOnePager, normalizeProject, normalizeSlide, sampleBrands, uid, type Gap } from "@/lib/toolkit/defaults";
import { brandFromSignals, cropPdf, fileToDataUrl, imageLum, readPdf, sourceText, type PageBox } from "@/lib/toolkit/extract";
import { googleFontsUrl, kitFonts } from "@/lib/toolkit/fonts";
import { deleteKit, listKits, newKitId, saveKit, type KitRecord } from "@/lib/toolkit/library";
import { kits, slideTypes, type Brand, type ComingSoon, type Item, type KitId, type LinkedIn, type LinkedInPost, type OnePager, type Project, type Slide, type SourceSignals, type Tone } from "@/lib/toolkit/types";
import { Button } from "@/components/ui/Button";
import { Meta, Section, Segmented, Select, SliderRow } from "@/components/ui/primitives";
import { Shell } from "@/components/studio/Shell";
import { useToolState } from "@/components/studio/kit";
import { GapsCtx, Scaled } from "./base";
import { slideTypeLabels } from "./deck";
import { ExportKit } from "./ExportKit";
import { ColorField, Field, ItemsEditor, type ItemShape } from "./fields";
import { kitPages, type Page } from "./pages";
import { Start, type Run, type Step } from "./Start";

const TOOL = { name: "Stealth Support Toolkit", code: "EXP—08" };
const START = newProject(emptyBrand);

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

type Source = { kind: "pdf"; file: File } | { kind: "website"; url: string } | { kind: "describe"; text: string };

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

const step = (id: string, label: string): Step => ({ id, label, state: "wait" });
/** Page pictures for the AI, dropping the last ones if they would make the request too large. */
const fitShots = (shots?: SourceSignals["shots"]) => {
  const out: NonNullable<SourceSignals["shots"]> = [];
  let size = 0;
  for (const s of shots ?? []) {
    if (size + s.url.length > 3_300_000) break;
    size += s.url.length;
    out.push(s);
  }
  return out;
};
const kitNoun: Record<KitId, string> = { deck: "pitch deck", onePager: "one-pager", comingSoon: "coming-soon page", linkedin: "LinkedIn kit" };

export function ToolkitStudio() {
  const { p, set, patch, load, history } = useToolState<Project>(START);
  const [view, setView] = useState<"start" | "studio">("start");
  const [run, setRun] = useState<Run>(null);
  const [lastSource, setLastSource] = useState<Source | null>(null);
  const [language, setLanguage] = useState<"English" | "Vietnamese">("English");
  const [notes, setNotes] = useState("");
  const [sel, setSel] = useState<{ kit: KitId; i: number }>({ kit: "deck", i: 0 });
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; tone: "ok" | "err" } | null>(null);
  const [instruction, setInstruction] = useState("");
  const [showGaps, setShowGaps] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [fontTick, setFontTick] = useState(0);
  const [dropOver, setDropOver] = useState(false);
  const [current, setCurrent] = useState<Omit<KitRecord, "project" | "updated"> | null>(null);
  const [library, setLibrary] = useState<KitRecord[] | null>(null);
  const saved = useRef<Project | null>(null);
  const latest = useRef({ p, current });
  const logoInput = useRef<HTMLInputElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);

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

  /* library: every kit is kept in this browser; the tool always opens on the start screen */
  useEffect(() => {
    listKits()
      .then(setLibrary)
      .catch(() => setLibrary([]));
  }, []);

  const persist = useCallback(
    (meta: Omit<KitRecord, "project" | "updated">, project: Project) => {
      const rec: KitRecord = { ...meta, updated: Date.now(), project };
      saved.current = project;
      setLibrary((l) => [rec, ...(l ?? []).filter((r) => r.id !== rec.id)]);
      saveKit(rec).catch(() => say("Couldn’t save this kit in the browser — export a brand file to keep it", "err"));
    },
    [say],
  );
  /** Save the open kit now if it has unsaved edits. */
  const flush = useCallback(() => {
    const { p: proj, current: meta } = latest.current;
    if (meta && proj !== saved.current) persist(meta, proj);
  }, [persist]);

  useEffect(() => {
    latest.current = { p, current };
    if (!current || p === saved.current) return;
    const t = setTimeout(flush, 600);
    return () => clearTimeout(t);
  }, [p, current, flush]);
  useEffect(() => {
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, [flush]);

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

  const uploadLogo = async (f?: File | null) => {
    if (!f) return;
    try {
      const logo = await fileToDataUrl(f, 800);
      setBrand({ logo, logoLum: await imageLum(logo) });
    } catch {
      say("That image can’t be read", "err");
    }
  };
  const uploadImage = async (f?: File | null) => {
    if (!f) return;
    try {
      // a PNG/WebP with transparency is a cut-out; anything else fills its panel
      const image = await fileToDataUrl(f, 1800);
      setBrand({ image, imageCutout: /^data:image\/(png|webp)/.test(image) && (await imageLum(image)) !== null });
    } catch {
      say("That image can’t be read", "err");
    }
  };

  /** Open a kit in the studio. A kit without a record is new and is added to the library. */
  const enter = (proj: Project, rec: { source: string } | KitRecord) => {
    flush();
    const meta = "id" in rec ? { id: rec.id, created: rec.created, source: rec.source } : { id: newKitId(), created: Date.now(), source: rec.source };
    load(proj);
    if ("id" in rec) saved.current = proj;
    else persist(meta, proj);
    latest.current = { p: proj, current: meta };
    setCurrent(meta);
    setLanguage(proj.brand.language);
    setSel({ kit: "deck", i: 0 });
    setRun(null);
    setView("studio");
  };
  const openFile = async (f: File) => {
    try {
      enter(normalizeProject(JSON.parse(await f.text())), { source: f.name });
    } catch {
      say("That file isn’t a brand file", "err");
    }
  };
  const removeKit = (id: string) => {
    setLibrary((l) => (l ?? []).filter((r) => r.id !== id));
    deleteKit(id).catch(() => say("Couldn’t delete that kit", "err"));
    if (current?.id === id) {
      setCurrent(null);
      latest.current = { p, current: null };
    }
  };
  const toStart = () => {
    flush();
    setView("start");
  };

  /* ─────────── AI ─────────── */
  const errText = (e: unknown) => {
    if (e instanceof ApiError && e.code === "locked") refreshStatus();
    return e instanceof Error ? e.message : "Something went wrong";
  };

  const applyKit = (kit: KitId, content: unknown, into: Project): Project => {
    if (kit === "deck") {
      const slides = (content as { slides?: unknown[] }).slides ?? [];
      return { ...into, deck: slides.length ? slides.slice(0, 20).map(normalizeSlide) : into.deck };
    }
    if (kit === "onePager") return { ...into, onePager: normalizeOnePager(content) };
    if (kit === "comingSoon") return { ...into, comingSoon: normalizeComingSoon(content) };
    return { ...into, linkedin: normalizeLinkedIn(content) };
  };

  /** The whole pipeline: read the source → understand the brand → write the four kits. */
  const build = async (src: Source) => {
    flush();
    setLastSource(src);
    setView("start");
    // the AI check starts when the page opens: a book dropped before it answers must wait for it, not skip the AI
    // (and a check that failed or said "off" is asked once more: a cold server can miss the first one)
    let live = status;
    if (!live?.enabled || !live.ok) {
      const again = await aiStatus().catch(() => null);
      if (again) {
        live = again;
        setStatus(again);
      }
    }
    const useAi = !!live?.enabled && live.ok;
    const label = src.kind === "pdf" ? src.file.name : src.kind === "website" ? src.url : "Your brief";
    const steps: Step[] = [
      step("read", src.kind === "pdf" ? "Reading the brand book" : src.kind === "website" ? "Reading the website" : "Reading your brief"),
      step("brand", useAi ? "Understanding the brand" : "Taking colours, fonts and logo"),
      ...kits.map((k) => step(k.id, `${useAi ? "Writing" : "Drafting"} the ${kitNoun[k.id]}`)),
    ];
    const upd = (id: string, state: Step["state"], detail?: string) => {
      const s = steps.find((x) => x.id === id)!;
      s.state = state;
      s.detail = detail;
      setRun({ source: label, steps: steps.map((x) => ({ ...x })) });
    };
    const fail = (id: string, e: unknown) => {
      upd(id, "err");
      setRun({ source: label, steps: steps.map((x) => ({ ...x })), error: errText(e) });
    };

    // 1 · read
    let b: Brand = normalizeBrand({ ...emptyBrand, name: "", language, notes });
    let sig: SourceSignals | null = null;
    upd("read", "run");
    try {
      if (src.kind === "pdf") sig = await readPdf(src.file, (m) => upd("read", "run", m.replace("Reading ", "")));
      else if (src.kind === "website") sig = await readSite(src.url);
      if (sig) {
        b = { ...brandFromSignals(sig, b), notes, language };
        if (b.logo) b = { ...b, logoLum: await imageLum(b.logo) };
      }
      upd("read", "ok", sig ? `${sig.colors.length} colours · ${sig.fonts.length} fonts${sig.logo ? " · logo" : ""}` : undefined);
    } catch (e) {
      return fail("read", e);
    }

    // 2 · brand — the AI reads the text and, for a brand book, looks at the pages themselves
    upd("brand", "run");
    if (useAi) {
      try {
        const text = sourceText(sig, src.kind === "describe" ? `Brief from the user:\n${src.text}` : "");
        const r = await ai<{ brand: Omit<Partial<Brand>, "logo"> & { facts?: string; logos?: PageBox[]; visuals?: PageBox[] } }>({ action: "brand", brand: textBrand(b), source: text, pages: fitShots(sig?.shots) });
        const { logos: logoAt, visuals: visualAt, facts: rawFacts, ...found } = r.brand;
        const facts = (rawFacts ?? "").trim();
        const merged = [notes.trim(), facts].filter(Boolean).join("\n");
        b = normalizeBrand({ ...b, ...found, notes: merged, logo: b.logo, logoLum: b.logoLum, image: b.image, imageCutout: b.imageCutout, language, website: b.website || found.website, mark: undefined });
        // lift the logo and the key visual out of the pages the AI pointed at
        if (src.kind === "pdf") {
          upd("brand", "run", "Cutting out the logo and key visual");
          const usable = (xs?: PageBox[]) => (Array.isArray(xs) ? xs : []).filter((x) => x && x.page > 0 && x.w > 5 && x.h > 5).slice(0, 3);
          // try the AI's places in turn: the first clean logo wins; for the visual, a cut-out beats a framed picture
          const firstLogo = async () => {
            for (const at of usable(logoAt)) {
              const got = await cropPdf(src.file, at, "logo");
              if (got) return got;
            }
            return null;
          };
          const bestVisual = async () => {
            let picture: Awaited<ReturnType<typeof cropPdf>> = null;
            for (const at of usable(visualAt)) {
              const got = await cropPdf(src.file, at, "visual");
              if (got?.cutout) return got;
              picture ??= got;
            }
            return picture;
          };
          const [lg, vis] = await Promise.all([b.logo ? null : firstLogo(), b.image ? null : bestVisual()]);
          if (lg) b = { ...b, logo: lg.url, logoLum: await imageLum(lg.url) };
          if (vis) b = { ...b, image: vis.url, imageCutout: vis.cutout };
        }
      } catch (e) {
        return fail("brand", e);
      }
    }
    upd("brand", "ok", [b.name, b.logo && "logo", b.image && "key visual"].filter(Boolean).join(" · "));

    // 3 · kits — local draft first, AI copy replaces it kit by kit
    let proj: Project = { v: 1, brand: b, ...draftCopy(b) };
    if (!useAi) {
      kits.forEach((k) => upd(k.id, "ok", "draft with gaps"));
      return enter(proj, { source: label });
    }
    const failed: string[] = [];
    await Promise.all(
      kits.map(async (k) => {
        upd(k.id, "run");
        try {
          const r = await ai<{ content: unknown }>({ action: "copy", kit: k.id, brand: textBrand(b) });
          proj = applyKit(k.id, r.content, proj);
          upd(k.id, "ok", k.id === "deck" ? `${proj.deck.length} slides` : undefined);
        } catch (e) {
          failed.push(k.short);
          upd(k.id, "err", errText(e));
        }
      }),
    );
    enter(proj, { source: label });
    if (failed.length) say(`${failed.join(", ")}: AI failed — kept a draft with gaps. Use “Rewrite” to retry.`, "err");
    else say("Kit ready — fill in the gaps listed on the right");
  };

  const writeKit = async () => {
    if (!aiOn) {
      const d = draftCopy(brand);
      patch({ [sel.kit]: d[sel.kit] } as Partial<Project>);
      return say("Draft reset from the brand");
    }
    setBusy(`Rewriting the ${kitNoun[sel.kit]}…`);
    try {
      const r = await ai<{ content: unknown }>({ action: "copy", kit: sel.kit, brand: textBrand(brand) });
      patch({ [sel.kit]: applyKit(sel.kit, r.content, p)[sel.kit] } as Partial<Project>);
      if (sel.kit === "deck") setSel({ kit: "deck", i: 0 });
      say("Rewritten");
    } catch (e) {
      say(errText(e), "err");
    } finally {
      setBusy(null);
    }
  };

  const revise = async (scope: "page" | "kit") => {
    if (!instruction.trim()) return say("Tell the AI what to change", "err");
    const slide = sel.kit === "deck" && scope === "page";
    setBusy("Revising…");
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
      say(errText(e), "err");
    } finally {
      setBusy(null);
    }
  };

  /* ─────────── start screen ─────────── */
  if (view === "start")
    return (
      <>
        <Start
          status={status}
          run={run}
          language={language}
          onLanguage={setLanguage}
          notes={notes}
          onNotes={setNotes}
          onPdf={(file) => build({ kind: "pdf", file })}
          onWebsite={(url) => build({ kind: "website", url })}
          onBrief={(text) => build({ kind: "describe", text })}
          onRetry={() => lastSource && build(lastSource)}
          onReset={() => setRun(null)}
          onSample={() => enter(newProject(normalizeBrand({ ...sampleBrands[0], language })), { source: "Sample" })}
          onOpenFile={openFile}
          onUnlock={(pass) => {
            setPass(pass);
            refreshStatus();
          }}
          library={library}
          currentId={current?.id ?? null}
          onOpenKit={(r) => (r.id === current?.id ? setView("studio") : enter(r.project, r))}
          onDeleteKit={removeKit}
        />
        {notice && <Toast notice={notice} />}
      </>
    );

  /* ─────────── studio ─────────── */
  const gapsOn = (kit: KitId, idx: number) => gapList.filter((g) => g.kit === kit && g.page === idx).length;
  const kitGaps = (kit: KitId) => gapList.filter((g) => g.kit === kit).length;
  const kitLabel = kits.find((k) => k.id === sel.kit)!;

  const left = (
    <>
      {/* brand at a glance */}
      <div className="flex flex-col gap-3 border-b border-line px-4 py-4">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => logoInput.current?.click()} title="Change logo" className="flex h-12 w-12 shrink-0 items-center justify-center border border-line bg-bg hover:border-ink">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {brand.logo ? <img src={brand.logo} alt="" className="max-h-10 max-w-10 object-contain" /> : <span className="font-mono text-[13px]">{brand.mark}</span>}
          </button>
          <div className="flex min-w-0 flex-col">
            <span className="text-title truncate text-[16px]">{brand.name}</span>
            <span className="truncate text-[12px] text-muted">{brand.tagline || brand.industry || "—"}</span>
          </div>
        </div>
        <div className="flex gap-1">
          {(["primary", "secondary", "accent", "ink", "paper"] as const).map((k) => (
            <label key={k} title={`${k} ${brand.colors[k]}`} className="relative h-7 flex-1 cursor-pointer border border-ink/15" style={{ background: brand.colors[k] }}>
              <input type="color" value={brand.colors[k]} onChange={(e) => setColor(k, e.target.value.toUpperCase())} aria-label={`${k} colour`} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
            </label>
          ))}
        </div>
        <Meta>
          {brand.fonts.heading} / {brand.fonts.body} · {brand.language === "Vietnamese" ? "Tiếng Việt" : "English"}
        </Meta>
        <input ref={logoInput} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden onChange={(e) => uploadLogo(e.target.files?.[0])} />
      </div>

      <Section title="Identity" defaultOpen={false}>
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

      <Section title="Facts for the AI" defaultOpen={false}>
        <Field label="Metrics, team, dates…" rows={6} max={6000} value={brand.notes} onChange={(v) => setBrand({ notes: v })} placeholder={"40 pilot customers\nFounded 2025\nCEO: …"} />
        <Meta className="normal-case tracking-normal">The AI only uses facts written here or found in the source. Then ask it to rewrite.</Meta>
      </Section>

      <Section title="Look" defaultOpen={false}>
        <div className="grid grid-cols-2 gap-1.5 py-1">
          {(["primary", "secondary", "accent", "ink", "paper"] as const).map((k) => (
            <ColorField key={k} label={k} value={brand.colors[k]} onChange={(v) => setColor(k, v)} />
          ))}
        </div>
        <div className="flex items-center justify-between gap-2 py-1">
          <span className="mono-label">Headings</span>
          <Select value={brand.fonts.heading} onChange={(v) => setBrand({ fonts: { ...brand.fonts, heading: v } })} options={kitFonts.map((f) => ({ value: f.name, label: f.name, meta: f.style }))} width={170} />
        </div>
        <div className="flex items-center justify-between gap-2 py-1">
          <span className="mono-label">Body</span>
          <Select value={brand.fonts.body} onChange={(v) => setBrand({ fonts: { ...brand.fonts, body: v } })} options={kitFonts.map((f) => ({ value: f.name, label: f.name, meta: f.style }))} width={170} />
        </div>
        <div className="flex items-center justify-between py-1">
          <span className="mono-label">Brand pages</span>
          <Segmented
            size="sm"
            value={brand.surface}
            onChange={(v) => setBrand({ surface: v })}
            options={[
              { value: "flat", label: "Flat" },
              { value: "gradient", label: "Gradient" },
            ]}
          />
        </div>
        <SliderRow label="Corner radius" value={brand.radius} min={0} max={32} unit="px" onChange={(v) => setBrand({ radius: v })} />
        <div className="flex flex-wrap items-center gap-1.5 py-1">
          <Button size="sm" variant="secondary" icon="upload" onClick={() => logoInput.current?.click()}>
            Logo
          </Button>
          {brand.logo && (
            <Button size="sm" variant="ghost" onClick={() => setBrand({ logo: null, logoLum: null })}>
              Remove logo
            </Button>
          )}
          <Button size="sm" variant="secondary" icon="upload" onClick={() => imageInput.current?.click()}>
            Image
          </Button>
          {brand.image && (
            <Button size="sm" variant="ghost" onClick={() => setBrand({ image: null, imageCutout: false })}>
              Remove image
            </Button>
          )}
          <input ref={imageInput} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => uploadImage(e.target.files?.[0])} />
        </div>
        <Field label="Monogram" hint="used without a logo" value={brand.mark} onChange={(v) => setBrand({ mark: v.slice(0, 3) })} max={3} />
      </Section>

      <div className="px-4 py-4">
        <Button variant="secondary" icon="layers" className="w-full" onClick={toStart}>
          All brand kits
        </Button>
      </div>
    </>
  );

  const deckEditor = () => {
    const s = p.deck[i];
    if (!s) return null;
    const shape = itemShapes[s.type];
    return (
      <Section title={`Edit slide ${pad(i + 1)}`} index={`/${pad(p.deck.length)}`}>
        <div className="flex items-center gap-1.5 py-1">
          <Select value={s.type} onChange={(v) => setSlide(i, { type: v })} options={slideTypes.map((t) => ({ value: t, label: slideTypeLabels[t] }))} width={130} />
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
        <div className="flex items-center gap-0.5 pb-1">
          <Button size="sm" variant="ghost" disabled={!i} onClick={() => moveSlide(i, i - 1)} title="Move earlier">
            ←
          </Button>
          <Button size="sm" variant="ghost" disabled={i >= p.deck.length - 1} onClick={() => moveSlide(i, i + 1)} title="Move later">
            →
          </Button>
          <Button size="sm" variant="ghost" onClick={duplicateSlide}>
            Duplicate
          </Button>
          <Button size="sm" variant="ghost" disabled={p.deck.length <= 1} onClick={removeSlide}>
            Delete
          </Button>
        </div>
        <Field label="Eyebrow" value={s.eyebrow} onChange={(v) => setSlide(i, { eyebrow: v })} max={60} />
        <Field label={s.type === "quote" ? "Quote" : "Title"} rows={2} value={s.title} onChange={(v) => setSlide(i, { title: v })} max={160} />
        {s.type !== "quote" && <Field label="Body" rows={3} value={s.body} onChange={(v) => setSlide(i, { body: v })} max={600} />}
        <Field label={noteLabel[s.type] ?? "Speaker note"} value={s.note} onChange={(v) => setSlide(i, { note: v })} max={160} />
        {shape && <ItemsEditor title={shape.title} shape={shape.shape} max={shape.max} items={s.items} onChange={(v) => setSlide(i, { items: v })} />}
      </Section>
    );
  };

  const items = (title: string, list: Item[], onChange: (v: Item[]) => void, shape: ItemShape, max: number) => <ItemsEditor title={title} items={list} onChange={onChange} shape={shape} max={max} />;

  const kitEditor = () => {
    if (sel.kit === "deck") return deckEditor();
    if (sel.kit === "onePager") {
      const d = p.onePager;
      return (
        <Section title="Edit one-pager">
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
        <Section title="Edit coming soon">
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
    if (post)
      return (
        <Section title={`Edit post · ${post}`}>
          <Field label={post === "quote" ? "Quote" : "Title"} rows={2} value={li[post].title} onChange={(v) => setPost(post, { title: v })} max={140} />
          {post === "stat" && <Field label="Number" value={li.stat.value} onChange={(v) => setPost("stat", { value: v })} max={40} />}
          <Field label={post === "quote" ? "Attribution" : "Supporting line"} rows={2} value={li[post].body} onChange={(v) => setPost(post, { body: v })} max={300} />
          <Field label="Caption" hint={`${li[post].caption.length}/1300`} rows={6} value={li[post].caption} onChange={(v) => setPost(post, { caption: v })} max={1300} />
          <Button size="sm" variant="secondary" onClick={() => navigator.clipboard?.writeText(li[post].caption.replace(/\[\[([^\]]+)\]\]/g, "$1")).then(() => say("Caption copied"))}>
            Copy caption
          </Button>
        </Section>
      );
    return (
      <Section title="Edit banners">
        <Field label="Headline" rows={2} value={li.headline} onChange={(v) => setLi({ headline: v })} max={100} />
        <Field label="Tagline" value={li.tagline} onChange={(v) => setLi({ tagline: v })} max={140} />
        {(i === 2 || i === 3) && <Meta className="normal-case tracking-normal">Avatars use the logo and monogram from the brand.</Meta>}
      </Section>
    );
  };

  const right = (
    <>
      <div className="flex flex-col gap-2 border-b border-line px-4 py-4">
        <span className="mono-label-lg text-ink">Ask AI</span>
        {aiOn ? (
          <>
            <textarea
              rows={3}
              maxLength={2000}
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) revise(sel.kit === "deck" ? "page" : "kit");
              }}
              placeholder={sel.kit === "deck" ? "Make this a team slide · shorter title · turn it into 3 steps…" : "Warmer tone · focus on security · shorter headline…"}
              className="w-full resize-y border border-line bg-surface px-2 py-1.5 text-[13px] leading-snug outline-none placeholder:text-muted focus:border-ink"
            />
            <div className="flex gap-1.5">
              {sel.kit === "deck" && (
                <Button size="sm" variant="primary" className="flex-1" disabled={!!busy} onClick={() => revise("page")}>
                  This slide
                </Button>
              )}
              <Button size="sm" variant={sel.kit === "deck" ? "secondary" : "primary"} className="flex-1" disabled={!!busy} onClick={() => revise("kit")}>
                {sel.kit === "deck" ? "Whole deck" : `Whole ${kitNoun[sel.kit]}`}
              </Button>
            </div>
            <button type="button" disabled={!!busy} onClick={writeKit} className="self-start text-[12px] text-muted underline decoration-line underline-offset-4 hover:text-ink">
              Rewrite the {kitNoun[sel.kit]} from scratch
            </button>
          </>
        ) : (
          <>
            <Meta className="normal-case tracking-normal">{status?.locked && status.enabled ? "AI is locked — unlock it on the start screen." : "AI isn’t configured on this deployment."}</Meta>
            <Button size="sm" variant="secondary" onClick={writeKit}>
              Reset the {kitNoun[sel.kit]} draft
            </Button>
          </>
        )}
      </div>
      <GapsSection gaps={gapList} show={showGaps} onShow={setShowGaps} onGo={(g) => go(g.kit, g.page)} />
      {kitEditor()}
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
    <div
      className="relative h-full"
      onDragOver={(e) => {
        if (Array.from(e.dataTransfer.types).includes("Files")) {
          e.preventDefault();
          setDropOver(true);
        }
      }}
      onDragLeave={(e) => e.currentTarget === e.target && setDropOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDropOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f && (f.type === "application/pdf" || /\.pdf$/i.test(f.name))) build({ kind: "pdf", file: f });
        else if (f && /\.json$/i.test(f.name)) openFile(f);
      }}
    >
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
                  <Meta className="text-ink">{busy}</Meta>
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
      {dropOver && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-ink/20">
          <span className="border border-ink bg-surface px-4 py-3 font-mono text-[12px] tracking-label uppercase">Drop a brand book to build a new kit</span>
        </div>
      )}
      {notice && <Toast notice={notice} />}
    </div>
  );
}

function Toast({ notice }: { notice: { text: string; tone: "ok" | "err" } }) {
  return (
    <div role="status" className={cn("pointer-events-none fixed bottom-14 left-1/2 z-50 max-w-[70vw] -translate-x-1/2 border px-3 py-2 font-mono text-[11px] tracking-label uppercase", notice.tone === "err" ? "border-accent bg-surface text-accent" : "border-ink bg-ink text-on-ink")}>
      {notice.text}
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
        <ul className="flex max-h-[176px] flex-col overflow-y-auto py-1">
          {gaps.map((g, k) => (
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
    </Section>
  );
}

