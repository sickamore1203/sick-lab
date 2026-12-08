"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { download, type DrawFn } from "@/lib/export";
import { svgToPath } from "@/lib/svgpath";
import { buildGeom, defaultLogoParams, drawLogoGrid, logoLoop, logoPalettes, logoSvg, marks, markGeoms, type LogoMotion, type LogoParams, type MarkGeom, type MarkId } from "@/lib/render/logogrid";
import { Button } from "@/components/ui/Button";
import { Meta, Section, Segmented, SliderRow, ToggleRow } from "@/components/ui/primitives";
import { ArtCanvas } from "@/components/studio/ArtCanvas";
import { ExportDialog } from "@/components/studio/ExportDialog";
import { Shell, SwatchGrid, TileGrid } from "@/components/studio/Shell";
import { PresetsSection, Row, Thumb, useToolState } from "@/components/studio/kit";

const OUT = { w: 2160, h: 2160 };
const geoms = markGeoms();
const thumbFor = (g: MarkGeom): DrawFn => (ctx, w, h) => drawLogoGrid(ctx, { ...defaultLogoParams, motion: "static", labels: false, grid: false, handles: false, anchors: false, scale: 60 }, g, w, h, 0);
const thumbs = Object.fromEntries(marks.map((m) => [m.id, thumbFor(geoms[m.id])])) as Record<string, DrawFn>;

export function LogoGridStudio() {
  const { p, set, patch, history } = useToolState<LogoParams>(defaultLogoParams);
  const [playing, setPlaying] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [custom, setCustom] = useState<{ geom: MarkGeom; name: string } | null>(null);
  const [pathText, setPathText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const geom = p.mark === "custom" && custom ? custom.geom : geoms[p.mark === "custom" ? "arch" : p.mark];
  const draw = useCallback<DrawFn>((ctx, w, h, t) => drawLogoGrid(ctx, p, geom, w, h, t), [p, geom]);
  const items = useMemo(() => [...marks.map((m) => ({ id: m.id as MarkId, label: m.label })), ...(custom ? [{ id: "custom" as MarkId, label: custom.name }] : [])], [custom]);
  const customThumb = useMemo(() => (custom ? thumbFor(custom.geom) : null), [custom]);

  const applyCustom = (d: string, evenodd: boolean, name: string) => {
    try {
      const g = buildGeom(d, evenodd);
      if (!g.parsed.polylines.length || !isFinite(g.box.w)) throw new Error("Path has no drawable segments");
      setCustom({ geom: g, name });
      set("mark", "custom");
      setErr(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  };

  const onFile = async (f: File) => {
    try {
      const { d, evenodd } = svgToPath(await f.text());
      applyCustom(d, evenodd, f.name.replace(/\.svg$/i, "").slice(0, 14) || "Upload");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  };

  const markLabel = items.find((m) => m.id === p.mark)?.label ?? "Mark";

  return (
    <Shell
      tool={{ name: "Logo Grid Motion", code: "EXP—05" }}
      history={history}
      out={OUT}
      mode={markLabel}
      playing={playing}
      onPlaying={setPlaying}
      onExport={() => setExporting(true)}
      stage={
        <div
          className="h-full w-full"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files[0];
            if (f) onFile(f);
          }}
        >
          <ArtCanvas draw={draw} playing={playing} label={`Logo construction — ${markLabel}`} />
        </div>
      }
      stageNote="Drop an SVG on the canvas"
      status={[<span key="a">{geom.parsed.anchors.length} anchors</span>, <span key="c">{geom.circles.length + 1} circles</span>]}
      left={{
        title: "Mark",
        code: "§A",
        content: (
          <>
            <Section title="Marks" index={String(items.length).padStart(2, "0")}>
              <TileGrid items={items} value={p.mark} onChange={(v) => set("mark", v)} cols={3} render={(id) => <Thumb draw={id === "custom" && customThumb ? customThumb : thumbs[id]} t={0} />} />
            </Section>
            <Section title="Your mark" index="A.2">
              <input ref={fileRef} type="file" accept=".svg,image/svg+xml" hidden onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
              <Button size="sm" icon="upload" className="w-full" onClick={() => fileRef.current?.click()}>
                Upload SVG
              </Button>
              <Meta className="pt-1">Or paste a path “d” attribute</Meta>
              <textarea value={pathText} onChange={(e) => setPathText(e.target.value)} rows={3} spellCheck={false} placeholder="M10 10 L90 10 …" aria-label="SVG path data" className="w-full resize-none border border-line bg-surface p-2 font-mono text-[11px] outline-none focus:border-ink" />
              <Button size="sm" disabled={!pathText.trim()} onClick={() => applyCustom(pathText.trim(), false, "Pasted")}>
                Use path
              </Button>
              {err && <span className="text-[12px] text-accent">{err}</span>}
            </Section>
            <PresetsSection storageKey="sicklab.logogrid.presets" current={p} onLoad={(v) => patch(v)} describe={(v) => v.palette} />
          </>
        ),
      }}
      right={{
        title: "Construction",
        code: "§B",
        content: (
          <>
            <Section title="Guides" index="B.1">
              <ToggleRow label="Grid" on={p.grid} onChange={(v) => set("grid", v)} />
              <ToggleRow label="Frame + axes" on={p.frame} onChange={(v) => set("frame", v)} />
              <ToggleRow label="Circles" on={p.circles} onChange={(v) => set("circles", v)} />
              <ToggleRow label="Anchors" on={p.anchors} onChange={(v) => set("anchors", v)} />
              <ToggleRow label="Handles" on={p.handles} onChange={(v) => set("handles", v)} />
              <ToggleRow label="Labels" on={p.labels} onChange={(v) => set("labels", v)} />
              <ToggleRow label="Fill mark" on={p.fill} onChange={(v) => set("fill", v)} />
            </Section>
            <Section title="Layout" index="B.2">
              <SliderRow label="Divisions" value={p.divisions} min={2} max={24} onChange={(v) => set("divisions", v)} />
              <SliderRow label="Mark size" value={p.scale} min={20} max={85} onChange={(v) => set("scale", v)} unit="%" />
              <SliderRow label="Weight" value={p.weight} min={0.4} max={4} step={0.1} onChange={(v) => set("weight", v)} format={(v) => v.toFixed(1)} unit="px" />
            </Section>
            <Section title="Motion" index="B.3">
              <Row label="Mode">
                <Segmented<LogoMotion> full mono size="sm" value={p.motion} onChange={(v) => set("motion", v)} options={[{ value: "loop", label: "Loop" }, { value: "hold", label: "Hold" }, { value: "static", label: "Static" }]} />
              </Row>
              <SliderRow label="Speed" value={p.speed} min={25} max={300} onChange={(v) => set("speed", v)} unit="%" />
            </Section>
            <Section title="Palette" index="B.4">
              <SwatchGrid items={logoPalettes.map((x) => ({ id: x.id, name: x.name, colors: [x.bg, x.guide, x.mark] }))} value={p.palette} onChange={(v) => set("palette", v)} cols={4} />
              <SliderRow label="Grain" value={p.grain} onChange={(v) => set("grain", v)} unit="%" />
            </Section>
          </>
        ),
      }}
    >
      <ExportDialog
        open={exporting}
        onClose={() => setExporting(false)}
        tool={{ name: "Logo Grid Motion", code: "EXP—05" }}
        base={OUT}
        draw={draw}
        loop={logoLoop(p)}
        defaultName={`logo-grid-${markLabel.toLowerCase()}`}
        tabs={["source", "image", "video", "gif", "settings"]}
        source={{
          label: "SVG",
          items: [
            { id: "anim", label: "Animated SVG", meta: "SVG", description: "Guides draw on with CSS keyframes — drop straight into a site", run: () => download(new Blob([logoSvg(p, geom, true)], { type: "image/svg+xml" }), `logo-grid-${markLabel.toLowerCase()}-animated.svg`) },
            { id: "static", label: "Construction sheet", meta: "SVG", description: "Static vector of every guide, anchor and handle", run: () => download(new Blob([logoSvg(p, geom, false)], { type: "image/svg+xml" }), `logo-grid-${markLabel.toLowerCase()}.svg`) },
          ],
        }}
      />
    </Shell>
  );
}
