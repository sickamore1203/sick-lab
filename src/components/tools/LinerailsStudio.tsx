"use client";

import { useCallback, useState } from "react";
import type { DrawFn } from "@/lib/export";
import { defaultLineParams, drawLinerails, lineModes, linePalettes, type LineMode, type LineParams } from "@/lib/render/linerails";
import { Section, SliderRow, ToggleRow } from "@/components/ui/primitives";
import { ArtCanvas } from "@/components/studio/ArtCanvas";
import { ExportDialog } from "@/components/studio/ExportDialog";
import { Shell, SwatchGrid, TileGrid } from "@/components/studio/Shell";
import { PanelFoot, PresetsSection, Thumb, useToolState } from "@/components/studio/kit";

const OUT = { w: 3840, h: 2160 };
const thumbs = Object.fromEntries(lineModes.map((m) => [m.id, ((ctx, w, h, t) => drawLinerails(ctx, { ...defaultLineParams, mode: m.id, lines: 24, grain: 0, signals: false }, w, h, t)) as DrawFn])) as Record<LineMode, DrawFn>;

export function LinerailsStudio() {
  const { p, set, patch, history } = useToolState<LineParams>(defaultLineParams);
  const [playing, setPlaying] = useState(true);
  const [exporting, setExporting] = useState(false);
  const draw = useCallback<DrawFn>((ctx, w, h, t) => drawLinerails(ctx, p, w, h, t), [p]);
  const mode = lineModes.find((m) => m.id === p.mode)!.label;
  const pal = linePalettes.find((x) => x.id === p.palette)!;

  return (
    <Shell
      tool={{ name: "Linerails", code: "EXP—02" }}
      history={history}
      out={OUT}
      mode={mode}
      playing={playing}
      onPlaying={setPlaying}
      onExport={() => setExporting(true)}
      stage={<ArtCanvas draw={draw} playing={playing} label={`Linerails — ${mode}`} />}
      status={[<span key="l">Lines {p.lines}</span>, <span key="p">{pal.name}</span>]}
      left={{
        title: "Systems",
        code: "§A",
        content: (
          <>
            <PresetsSection storageKey="sicklab.linerails.presets" current={p} onLoad={(v) => patch(v)} describe={(v) => lineModes.find((m) => m.id === v.mode)?.label ?? ""} />
            <Section title="Mode" index="05">
              <TileGrid items={lineModes} value={p.mode} onChange={(v) => set("mode", v)} render={(id) => <Thumb draw={thumbs[id]} />} />
            </Section>
            <Section title="Palette" index="05">
              <SwatchGrid items={linePalettes.map((x) => ({ id: x.id, name: x.name, colors: [x.bg, x.line, x.accent] }))} value={p.palette} onChange={(v) => set("palette", v)} cols={5} />
            </Section>
            <PanelFoot left="16:9 · 4K" right="§A.3" />
          </>
        ),
      }}
      right={{
        title: "Lines",
        code: "§B",
        content: (
          <>
            <Section title="Structure" index="B.1">
              <SliderRow label="Lines" value={p.lines} min={8} max={120} onChange={(v) => set("lines", v)} />
              <SliderRow label="Weight" value={p.weight} min={0.3} max={4} step={0.1} onChange={(v) => set("weight", v)} format={(v) => v.toFixed(1)} unit="px" />
              <SliderRow label="Amplitude" value={p.amplitude} onChange={(v) => set("amplitude", v)} unit="%" />
              <SliderRow label="Motion" value={p.speed} min={0} max={300} onChange={(v) => set("speed", v)} unit="%" />
              <ToggleRow label="Depth fade" on={p.depthFade} onChange={(v) => set("depthFade", v)} />
            </Section>
            <Section title="Nodes" index="B.2">
              <SliderRow label="Density" value={p.nodes} onChange={(v) => set("nodes", v)} unit="%" />
              <SliderRow label="Size" value={p.nodeSize} min={0} max={12} step={0.5} onChange={(v) => set("nodeSize", v)} format={(v) => v.toFixed(1)} unit="px" />
            </Section>
            <Section title="Signals" index="B.3">
              <ToggleRow label="Signals" on={p.signals} onChange={(v) => set("signals", v)} />
              <SliderRow label="Speed" value={p.signalSpeed} min={0} max={400} onChange={(v) => set("signalSpeed", v)} unit="%" />
              <SliderRow label="Length" value={p.signalLength} min={2} max={60} onChange={(v) => set("signalLength", v)} unit="%" />
            </Section>
            <Section title="Look" index="B.4">
              <SliderRow label="Grain" value={p.grain} onChange={(v) => set("grain", v)} unit="%" />
            </Section>
          </>
        ),
      }}
    >
      <ExportDialog open={exporting} onClose={() => setExporting(false)} tool={{ name: "Linerails", code: "EXP—02" }} base={OUT} draw={draw} loop={6} defaultName={`linerails-${p.mode}`} />
    </Shell>
  );
}
