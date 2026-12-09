"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { download, slug } from "@/lib/export";
import { comingSoonHtml, deckPptx, fontEmbedCSS, pagePng, printPages, projectJson, rasterPdf, zipFiles } from "@/lib/toolkit/exporters";
import { kits, type KitId, type Project } from "@/lib/toolkit/types";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Meta, Segmented, Tag } from "@/components/ui/primitives";
import { GapsCtx } from "./base";
import { kitPages } from "./pages";

type Job = { id: string; kit: KitId | "all"; label: string; meta: string; desc: string };

const jobs: Job[] = [
  { id: "deck-print", kit: "deck", label: "Deck · PDF (text)", meta: "Vector", desc: "Opens the print dialog — choose “Save as PDF”. Text stays real and selectable." },
  { id: "deck-pdf", kit: "deck", label: "Deck · PDF (image)", meta: "2× raster", desc: "One image per slide. Looks identical everywhere." },
  { id: "deck-pptx", kit: "deck", label: "Deck · PowerPoint", meta: ".pptx", desc: "Native, editable text boxes and shapes. Fonts must be installed where it opens." },
  { id: "deck-png", kit: "deck", label: "Deck · PNG slides", meta: "ZIP", desc: "Every slide at 1920×1080 (or 2×)." },
  { id: "op-print", kit: "onePager", label: "One-pager · PDF (text)", meta: "A4 vector", desc: "Print dialog at A4 — choose “Save as PDF”." },
  { id: "op-pdf", kit: "onePager", label: "One-pager · PDF (image)", meta: "A4 raster", desc: "A single A4 page as an image PDF." },
  { id: "op-png", kit: "onePager", label: "One-pager · PNG", meta: "794×1123", desc: "A4 at 96 dpi (or 2×)." },
  { id: "cs-html", kit: "comingSoon", label: "Coming soon · HTML", meta: "Responsive", desc: "One self-contained page that works on desktop and mobile. Hook the form to your email tool." },
  { id: "cs-png", kit: "comingSoon", label: "Coming soon · PNG", meta: "Desktop + mobile", desc: "Both screens as images." },
  { id: "li-png", kit: "linkedin", label: "LinkedIn kit · PNG", meta: "ZIP · 9 files", desc: "Banners, avatars, posts and mockups at LinkedIn sizes." },
  { id: "all", kit: "all", label: "Everything", meta: "ZIP", desc: "Every PNG, the deck as PPTX and PDF, the one-pager PDF, the HTML page and the brand file." },
  { id: "json", kit: "all", label: "Brand file", meta: ".json", desc: "Brand, colours, fonts, logo and all copy. Import it later to pick up where you left off." },
];

export function ExportKit({ open, onClose, project, kit, gapCount }: { open: boolean; onClose: () => void; project: Project; kit: KitId; gapCount: number }) {
  const [pick, setPick] = useState(() => jobs.find((j) => j.kit === kit)!.id);
  const [scale, setScale] = useState<"1" | "2">("2");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; err?: boolean } | null>(null);
  const [gaps, setGaps] = useState(false);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);

  if (!open) return null;
  const name = slug(project.brand.name) || "brand";
  const fonts = [project.brand.fonts.heading, project.brand.fonts.body];
  const job = jobs.find((j) => j.id === pick)!;

  const els = (k: KitId) =>
    kitPages(project, k).map((pg) => ({
      ...pg,
      el: stage.current!.querySelector<HTMLElement>(`[data-export="${k}:${pg.key}"] > [data-board]`)!,
    }));

  const pngs = async (k: KitId, css: string) => {
    const out: { name: string; data: Blob }[] = [];
    for (const pg of els(k)) {
      setBusy(`Rendering ${pg.label}…`);
      out.push({ name: `${pg.file}.png`, data: await pagePng(pg.el, pg.w, pg.h, Number(scale), css) });
    }
    return out;
  };

  const run = async () => {
    setMsg(null);
    setBusy("Preparing fonts…");
    try {
      await document.fonts.ready;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const css = pick === "json" || pick === "cs-html" || pick.endsWith("print") ? "" : await fontEmbedCSS(fonts);
      switch (pick) {
        case "deck-print":
          await printPages(els("deck"), fonts, `${project.brand.name} — deck`);
          break;
        case "op-print":
          await printPages(els("onePager"), fonts, `${project.brand.name} — one-pager`);
          break;
        case "deck-pdf":
          download(await rasterPdf(els("deck"), css, (i) => setBusy(`Slide ${i + 1} of ${project.deck.length}…`)), `${name}-deck.pdf`);
          break;
        case "op-pdf":
          download(await rasterPdf(els("onePager"), css), `${name}-one-pager.pdf`);
          break;
        case "deck-pptx":
          setBusy("Building PowerPoint…");
          download(await deckPptx(project, els("deck").map((p) => p.el), css), `${name}-deck.pptx`);
          break;
        case "deck-png":
          download(await zipFiles(await pngs("deck", css)), `${name}-deck-png.zip`);
          break;
        case "op-png": {
          const [f] = await pngs("onePager", css);
          download(f.data, `${name}-${f.name}`);
          break;
        }
        case "cs-html":
          download(new Blob([comingSoonHtml(project)], { type: "text/html" }), `${name}-coming-soon.html`);
          break;
        case "cs-png":
          download(await zipFiles(await pngs("comingSoon", css)), `${name}-coming-soon-png.zip`);
          break;
        case "li-png":
          download(await zipFiles(await pngs("linkedin", css)), `${name}-linkedin-kit.zip`);
          break;
        case "json":
          download(new Blob([projectJson(project)], { type: "application/json" }), `${name}.brand.json`);
          break;
        case "all": {
          const files: { name: string; data: Blob | string }[] = [];
          for (const k of ["deck", "onePager", "comingSoon", "linkedin"] as KitId[]) for (const f of await pngs(k, css)) files.push({ name: `${k === "onePager" ? "one-pager" : k === "comingSoon" ? "coming-soon" : k}/${f.name}`, data: f.data });
          setBusy("Building PowerPoint…");
          files.push({ name: `deck/${name}-deck.pptx`, data: await deckPptx(project, els("deck").map((p) => p.el), css) });
          setBusy("Building PDFs…");
          files.push({ name: `deck/${name}-deck.pdf`, data: await rasterPdf(els("deck"), css) });
          files.push({ name: `one-pager/${name}-one-pager.pdf`, data: await rasterPdf(els("onePager"), css) });
          files.push({ name: `coming-soon/index.html`, data: comingSoonHtml(project) });
          files.push({ name: `${name}.brand.json`, data: projectJson(project) });
          setBusy("Zipping…");
          download(await zipFiles(files), `${name}-brand-kit.zip`);
          break;
        }
      }
      setMsg({ text: pick.endsWith("print") ? "Print dialog opened — choose “Save as PDF”." : "Downloaded." });
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : String(e), err: true });
    } finally {
      setBusy(null);
    }
  };

  const rasters = !["json", "cs-html", "deck-print", "op-print"].includes(pick);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 p-6" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      {/* full-size pages, off screen, for rendering */}
      <GapsCtx.Provider value={gaps}>
        <div ref={stage} aria-hidden style={{ position: "fixed", left: -30000, top: 0, pointerEvents: "none" }}>
          {kits.map((k) =>
            kitPages(project, k.id).map((pg) => (
              <div key={`${k.id}:${pg.key}`} data-export={`${k.id}:${pg.key}`} style={{ width: pg.w, height: pg.h, marginBottom: 40 }}>
                {pg.node}
              </div>
            )),
          )}
        </div>
      </GapsCtx.Provider>
      <div role="dialog" aria-modal="true" aria-label="Export brand kit" className="crosshair flex max-h-full w-[640px] max-w-full flex-col border border-ink bg-surface">
        <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line px-4">
          <Icon name="download" size={16} />
          <span className="text-title text-[15px]">Export</span>
          <Tag tone="outline">EXP—08</Tag>
          <span className="flex-1" />
          <Button variant="ghost" icon="x" aria-label="Close" onClick={onClose} disabled={!!busy} />
        </header>
        <div className="grid min-h-0 grid-cols-2 gap-1.5 overflow-y-auto p-4">
          {jobs.map((j) => (
            <button
              key={j.id}
              type="button"
              onClick={() => setPick(j.id)}
              className={cn("flex flex-col items-start gap-1 border px-3 py-2 text-left transition-colors", pick === j.id ? "border-ink bg-subtle" : "border-line hover:border-muted", j.id === "all" && "col-span-2")}
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span className="text-[13px] font-medium text-ink">{j.label}</span>
                <Meta>{j.meta}</Meta>
              </span>
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 border-t border-line px-4 py-3">
          <Meta className="text-ink normal-case tracking-normal">{job.desc}</Meta>
          <div className="flex items-center gap-3">
            {rasters && (
              <Segmented
                size="sm"
                mono
                value={scale}
                onChange={setScale}
                options={[
                  { value: "1", label: "1×" },
                  { value: "2", label: "2× sharp" },
                ]}
              />
            )}
            {pick !== "json" && pick !== "cs-html" && (
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={gaps} onChange={(e) => setGaps(e.target.checked)} />
                <Meta>Highlight gaps in export</Meta>
              </label>
            )}
          </div>
          {gapCount > 0 && pick !== "json" && <Meta className="text-accent">{gapCount} placeholder{gapCount === 1 ? "" : "s"} still to fill in — they export as plain text.</Meta>}
          {busy && <Meta className="text-ink">{busy}</Meta>}
          {msg && <Meta className={msg.err ? "text-accent" : "text-ink"}>{msg.text}</Meta>}
        </div>
        <footer className="flex h-12 shrink-0 items-center gap-2 border-t border-line px-4">
          <span className="flex-1" />
          <Button variant="secondary" onClick={onClose} disabled={!!busy}>
            Close
          </Button>
          <Button variant="primary" icon="download" onClick={run} disabled={!!busy}>
            {busy ? "Working…" : "Export"}
          </Button>
        </footer>
      </div>
    </div>
  );
}
