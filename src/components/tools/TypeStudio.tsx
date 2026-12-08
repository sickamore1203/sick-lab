"use client";

import { useCallback, useMemo, useState } from "react";
import { cn, pad } from "@/lib/cn";
import { download, type DrawFn } from "@/lib/export";
import { defaultTypeParams, drawType, typeBgs, typeCss, typeRamps, typeSvg, type TypeBg, type TypeParams } from "@/lib/render/type";
import { Meta, Section, Segmented, SliderRow, ToggleRow } from "@/components/ui/primitives";
import { ArtCanvas } from "@/components/studio/ArtCanvas";
import { ExportDialog } from "@/components/studio/ExportDialog";
import { Shell, SwatchGrid } from "@/components/studio/Shell";
import { PresetsSection, Row, Thumb, useToolState } from "@/components/studio/kit";

const OUT = { w: 3024, h: 1964 };
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".split("");

export function TypeStudio() {
  const { p, set, patch, history } = useToolState<TypeParams>(defaultTypeParams);
  const [playing, setPlaying] = useState(true);
  const [exporting, setExporting] = useState(false);
  const draw = useCallback<DrawFn>((ctx, w, h, t) => drawType(ctx, p, w, h, t), [p]);
  const exportDraw = useCallback<DrawFn>((ctx, w, h, t) => drawType(ctx, p, w, h, t, { guides: false }), [p]);
  const tileDraws = useMemo(() => Object.fromEntries(GLYPHS.map((g) => [g, ((ctx, w, h) => drawType(ctx, { ...p, text: g, size: 62, grain: 0, glow: Math.min(p.glow, 20) }, w, h, 0, { guides: false })) as DrawFn])), [p]);
  const css = useMemo(() => typeCss(p), [p]);

  return (
    <Shell
      tool={{ name: "MacBook Pro Type", code: "EXP—04" }}
      history={history}
      out={OUT}
      mode={`“${p.text}”`}
      playing={playing}
      onPlaying={setPlaying}
      onExport={() => setExporting(true)}
      stage={<ArtCanvas draw={draw} playing={playing} label={`Striped type — ${p.text}`} />}
      stageNote="Glyph construction"
      status={[<span key="s">Stripes {p.stripes}</span>, <span key="w">Weight {p.weight}</span>]}
      left={{
        title: "Alphabet",
        code: "§A",
        content: (
          <>
            <Section title="Compose" index="A.1">
              <input
                value={p.text}
                maxLength={24}
                onChange={(e) => set("text", e.target.value)}
                aria-label="Text to render"
                placeholder="Type a word"
                className="h-9 w-full border border-line bg-surface px-2.5 text-[15px] font-medium tracking-[-0.02em] outline-none focus:border-ink"
              />
              <Meta className="pt-1">{pad(p.text.length)} / 24 chars · click a glyph to isolate</Meta>
            </Section>
            <Section title="Glyphs" index="36">
              <div className="grid grid-cols-6 gap-1 pt-1">
                {GLYPHS.map((g, i) => {
                  const sel = p.text === g;
                  return (
                    <button key={g} type="button" aria-label={`Glyph ${g}`} aria-pressed={sel} onClick={() => set("text", g)} className={cn("relative aspect-square overflow-hidden border transition-colors", sel ? "border-accent" : "border-transparent hover:border-blue")}>
                      <Thumb draw={tileDraws[g]} t={0} />
                      <span className="absolute top-0.5 left-0.5 font-mono text-[7px] leading-none tracking-label text-blue-soft/70">{pad(i + 1)}</span>
                    </button>
                  );
                })}
              </div>
            </Section>
            <PresetsSection storageKey="sicklab.type.presets" current={p} onLoad={(v) => patch(v)} describe={(v) => v.text} />
          </>
        ),
      }}
      right={{
        title: "Stripes",
        code: "§B",
        content: (
          <>
            <Section title="Light bands" index="B.1">
              <SliderRow label="Stripes" value={p.stripes} min={4} max={80} onChange={(v) => set("stripes", v)} />
              <SliderRow label="Thickness" value={p.thickness} min={10} max={95} onChange={(v) => set("thickness", v)} unit="%" />
              <SliderRow label="Angle" value={p.angle} min={-45} max={45} onChange={(v) => set("angle", v)} unit="°" />
              <SliderRow label="Scan" value={p.scan} min={0} max={200} onChange={(v) => set("scan", v)} unit="%" />
            </Section>
            <Section title="Type" index="B.2">
              <SliderRow label="Weight" value={p.weight} min={300} max={900} step={100} onChange={(v) => set("weight", v)} />
              <SliderRow label="Tracking" value={p.tracking} min={-12} max={20} onChange={(v) => set("tracking", v)} unit="%" />
              <SliderRow label="Size" value={p.size} min={20} max={95} onChange={(v) => set("size", v)} unit="%" />
            </Section>
            <Section title="Colour" index="B.3">
              <SwatchGrid items={typeRamps.map((r) => ({ id: r.id, name: r.name, colors: r.stops }))} value={p.ramp} onChange={(v) => set("ramp", v)} cols={5} />
              <Row label="Ground">
                <Segmented<TypeBg> full mono size="sm" value={p.bg} onChange={(v) => set("bg", v)} options={typeBgs.map((b) => ({ value: b.id, label: b.name }))} />
              </Row>
            </Section>
            <Section title="Look" index="B.4">
              <SliderRow label="Glow" value={p.glow} onChange={(v) => set("glow", v)} unit="%" />
              <SliderRow label="Grain" value={p.grain} onChange={(v) => set("grain", v)} unit="%" />
              <ToggleRow label="Guides" on={p.guides} onChange={(v) => set("guides", v)} hint="Preview only" />
            </Section>
            <Section title="Code" index="B.5" defaultOpen={false}>
              <pre className="max-h-[220px] overflow-auto border border-line bg-subtle p-2 font-mono text-[10px] leading-[1.45] whitespace-pre-wrap">{css}</pre>
            </Section>
          </>
        ),
      }}
    >
      <ExportDialog
        open={exporting}
        onClose={() => setExporting(false)}
        tool={{ name: "MacBook Pro Type", code: "EXP—04" }}
        base={OUT}
        draw={exportDraw}
        loop={2}
        defaultName={`type-${p.text.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "glyph"}`}
        source={{
          label: "Code",
          items: [
            { id: "css", label: "CSS snippet", meta: "CSS", description: "Copies to clipboard and downloads sick-type.css", run: async () => { await navigator.clipboard?.writeText(css).catch(() => {}); download(new Blob([css], { type: "text/css" }), "sick-type.css"); } },
            { id: "svg", label: "Animated SVG", meta: "SVG", description: "Vector glyphs with masked, scanning light bands", run: () => download(new Blob([typeSvg(p)], { type: "image/svg+xml" }), "sick-type.svg") },
            { id: "json", label: "Preset JSON", meta: "JSON", description: "All parameters, to share or reload", run: () => download(new Blob([JSON.stringify(p, null, 2)], { type: "application/json" }), "sick-type.json") },
          ],
        }}
      />
    </Shell>
  );
}
