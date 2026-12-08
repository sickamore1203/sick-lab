"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DrawFn } from "@/lib/export";
import { fonts } from "@/lib/export";
import { asciiModes, asciiPalettes, defaultAsciiParams, drawAscii, type AsciiCharset, type AsciiMode, type AsciiParams, type AsciiSource } from "@/lib/render/ascii";
import { Button } from "@/components/ui/Button";
import { Meta, Section, Segmented, SliderRow, ToggleRow } from "@/components/ui/primitives";
import { ArtCanvas } from "@/components/studio/ArtCanvas";
import { ExportDialog } from "@/components/studio/ExportDialog";
import { Shell, SwatchGrid, TileGrid } from "@/components/studio/Shell";
import { PanelFoot, PresetsSection, Row, Thumb, useToolState } from "@/components/studio/kit";

const OUT = { w: 3840, h: 2160 };

function demoSource(): AsciiSource {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 360;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(320, 180, 10, 320, 180, 360);
  g.addColorStop(0, "#5a5a5a");
  g.addColorStop(1, "#000");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 640, 360);
  ctx.fillStyle = "#fff";
  ctx.font = `700 150px ${fonts.sans()}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SICK", 320, 120);
  ctx.fillText("LAB", 320, 255);
  return { el: c, id: "demo" };
}

const thumbs = Object.fromEntries(asciiModes.map((m) => [m.id, ((ctx, w, h, t) => drawAscii(ctx, { ...defaultAsciiParams, mode: m.id, cell: 60, grain: 0 }, w, h, t, null)) as DrawFn])) as Record<AsciiMode, DrawFn>;

export function AsciiStudio() {
  const { p, set, patch, history } = useToolState<AsciiParams>(defaultAsciiParams);
  const [playing, setPlaying] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [source, setSource] = useState<AsciiSource | null>(null);
  const [fileName, setFileName] = useState("Demo · SICK LAB");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // fonts must be ready before rasterising the demo
    document.fonts.ready.then(() => setSource((s) => s ?? demoSource()));
  }, []);

  const load = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setSource({ el: img, id: url });
      setFileName(file.name);
      set("mode", "image");
    };
    img.src = url;
  };

  const draw = useCallback<DrawFn>((ctx, w, h, t) => drawAscii(ctx, p, w, h, t, source), [p, source]);
  const mode = asciiModes.find((m) => m.id === p.mode)!.label;

  return (
    <Shell
      tool={{ name: "ASCII", code: "EXP—03" }}
      history={history}
      out={OUT}
      mode={mode}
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
            if (f) load(f);
          }}
        >
          <ArtCanvas draw={draw} playing={playing} label={`ASCII — ${mode}`} />
        </div>
      }
      stageNote="Drop an image on the canvas"
      status={[<span key="c">Cell {p.cell}px</span>, <span key="s">{p.charset}</span>]}
      left={{
        title: "Fields",
        code: "§A",
        content: (
          <>
            <PresetsSection storageKey="sicklab.ascii.presets" current={p} onLoad={(v) => patch(v)} describe={(v) => asciiModes.find((m) => m.id === v.mode)?.label ?? ""} />
            <Section title="Mode" index="04">
              <TileGrid items={asciiModes} value={p.mode} onChange={(v) => set("mode", v)} cols={2} render={(id) => <Thumb draw={thumbs[id]} />} />
            </Section>
            <Section title="Image source" index="A.3">
              <div className="flex items-center gap-2">
                <div className="bg-hatch flex h-12 w-16 shrink-0 items-center justify-center border border-line font-mono text-[9px] tracking-label text-muted uppercase">{source?.id === "demo" ? "Demo" : "IMG"}</div>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="truncate text-[13px]">{fileName}</span>
                  <Meta>PNG · JPG · WebP</Meta>
                </div>
              </div>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && load(e.target.files[0])} />
              <div className="mt-2 flex gap-2">
                <Button size="sm" icon="upload" onClick={() => fileRef.current?.click()} className="flex-1">
                  Upload image
                </Button>
                <Button size="sm" variant="ghost" onClick={() => { setSource(demoSource()); setFileName("Demo · SICK LAB"); }}>
                  Demo
                </Button>
              </div>
            </Section>
            <Section title="Palette" index="05">
              <SwatchGrid items={asciiPalettes.map((x) => ({ id: x.id, name: x.name, colors: [x.bg, x.fg, x.head] }))} value={p.palette} onChange={(v) => set("palette", v)} cols={5} />
            </Section>
            <PanelFoot left="16:9 · 4K" right="§A.4" />
          </>
        ),
      }}
      right={{
        title: "Cells",
        code: "§B",
        content: (
          <>
            <Section title="Characters" index="B.1">
              <Segmented<AsciiCharset> full mono size="sm" className="mb-1" ariaLabel="Charset" value={p.charset} onChange={(v) => set("charset", v)} options={[{ value: "lab", label: "Lab" }, { value: "binary", label: "01" }, { value: "digits", label: "0–9" }, { value: "ramp", label: "Ramp" }, { value: "custom", label: "Text" }]} />
              {p.charset === "custom" && (
                <Row label="Text">
                  <input value={p.custom} onChange={(e) => set("custom", e.target.value)} aria-label="Custom characters" className="h-7 w-full border border-line bg-surface px-2 font-mono text-[12px] uppercase outline-none focus:border-ink" />
                </Row>
              )}
              <SliderRow label="Cell size" value={p.cell} min={8} max={64} onChange={(v) => set("cell", v)} unit="px" />
            </Section>
            <Section title="Motion" index="B.2">
              <SliderRow label="Speed" value={p.speed} min={0} max={300} onChange={(v) => set("speed", v)} unit="%" />
              <SliderRow label={p.mode === "checkmate" ? "Rings" : "Trail"} value={p.trail} min={2} max={40} onChange={(v) => set("trail", v)} />
              <SliderRow label="Flicker" value={p.flicker} onChange={(v) => set("flicker", v)} unit="%" />
            </Section>
            <Section title="Tone" index="B.3">
              <SliderRow label="Density" value={p.density} onChange={(v) => set("density", v)} unit="%" />
              <SliderRow label="Contrast" value={p.contrast} onChange={(v) => set("contrast", v)} unit="%" />
              <SliderRow label="Glow" value={p.glow} onChange={(v) => set("glow", v)} unit="%" />
              <ToggleRow label="Invert" on={p.invert} onChange={(v) => set("invert", v)} />
              <SliderRow label="Grain" value={p.grain} onChange={(v) => set("grain", v)} unit="%" />
            </Section>
          </>
        ),
      }}
    >
      <ExportDialog open={exporting} onClose={() => setExporting(false)} tool={{ name: "ASCII", code: "EXP—03" }} base={OUT} draw={draw} loop={5} defaultName={`ascii-${p.mode}`} />
    </Shell>
  );
}
