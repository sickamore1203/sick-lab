"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn, pad } from "@/lib/cn";
import type { DrawFn } from "@/lib/export";
import {
  defaultGradParams,
  drawGradient,
  GRAD_LOOP,
  gradAspects,
  gradientCss,
  gradPalettes,
  gradStyles,
  paletteParams,
  pointsFromImage,
  shufflePoints,
  type GradParams,
  type GradPoint,
  type GradStyle,
} from "@/lib/render/gradient";
import { Button } from "@/components/ui/Button";
import { Meta, Section, Segmented, SliderRow, ToggleRow } from "@/components/ui/primitives";
import { ArtCanvas } from "@/components/studio/ArtCanvas";
import { ExportDialog } from "@/components/studio/ExportDialog";
import { Shell, SwatchGrid, TileGrid } from "@/components/studio/Shell";
import { PanelFoot, PresetsSection, Row, Thumb, useToolState } from "@/components/studio/kit";

const TOOL = { name: "Gradient Studio", code: "EXP—09" };
const MAX_POINTS = 8;
const HEX = /^#[0-9a-f]{6}$/i;

export function GradientStudio() {
  const { p, set, patch, history } = useToolState<GradParams>(defaultGradParams);
  const [playing, setPlaying] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [sel, setSel] = useState<number | null>(0);
  const [handles, setHandles] = useState(true);
  const [note, setNote] = useState("");
  const imageInput = useRef<HTMLInputElement>(null);
  const seed = useRef(7);

  const out = gradAspects.find((a) => a.id === p.aspect)!;
  const draw = useCallback<DrawFn>((ctx, w, h, t) => drawGradient(ctx, p, w, h, t), [p]);
  const style = gradStyles.find((s) => s.id === p.style)!;
  const current = sel !== null && sel < p.points.length ? sel : null;

  const setPoints = useCallback((points: GradPoint[]) => set("points", points), [set]);
  const updatePoint = (i: number, v: Partial<GradPoint>) => setPoints(p.points.map((q, j) => (j === i ? { ...q, ...v } : q)));
  const addPoint = (x = 0.5, y = 0.5) => {
    if (p.points.length >= MAX_POINTS) return;
    // a new point takes a colour the palette doesn't already lean on
    const pal = gradPalettes.find((g) => g.id === p.palette);
    const color = pal?.colors.find((c) => !p.points.some((q) => q.color === c)) ?? p.points[p.points.length - 1]?.color ?? "#FFFFFF";
    setPoints([...p.points, { x, y, color, size: 40 }]);
    setSel(p.points.length);
  };
  const removePoint = (i: number) => {
    if (p.points.length <= 1) return;
    setPoints(p.points.filter((_, j) => j !== i));
    setSel(null);
  };

  // Delete / Backspace removes the selected point
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.isContentEditable || el.tagName === "INPUT" || el.tagName === "TEXTAREA") return;
      if ((e.key === "Delete" || e.key === "Backspace") && current !== null && p.points.length > 1) {
        e.preventDefault();
        setPoints(p.points.filter((_, j) => j !== current));
        setSel(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, p.points, setPoints]);

  const flash = (text: string) => {
    setNote(text);
    setTimeout(() => setNote(""), 2200);
  };
  const copyCss = async () => {
    try {
      await navigator.clipboard.writeText(gradientCss(p));
      flash("CSS copied");
    } catch {
      flash("Couldn’t reach the clipboard");
    }
  };
  const fromImage = async (file: File) => {
    const got = await pointsFromImage(file);
    if (!got || !got.points.length) return flash("No colours found in that image");
    patch({ ...got, palette: "" });
    setSel(0);
    flash(`${got.points.length} colours taken from the image`);
  };

  const styleThumbs = useMemo(
    () => Object.fromEntries(gradStyles.map((s) => [s.id, ((ctx, w, h) => drawGradient(ctx, { ...p, style: s.id, grain: 0, aspect: "1:1" }, w, h, 1.5)) as DrawFn])) as Record<GradStyle, DrawFn>,
    // thumbnails follow the colours, not every slider
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [p.points, p.base],
  );

  return (
    <Shell
      tool={TOOL}
      history={history}
      out={out}
      mode={style.label}
      playing={playing}
      onPlaying={setPlaying}
      onExport={() => setExporting(true)}
      stageNote={handles ? "Drag points · double-click to add" : "Live preview"}
      stage={
        <>
          <ArtCanvas draw={draw} playing={playing} label={`Gradient — ${style.label}`} />
          {handles && <Handles points={p.points} selected={current} onSelect={setSel} onMove={(i, x, y) => updatePoint(i, { x, y })} onAdd={addPoint} />}
        </>
      }
      bottomLeft={
        <>
          <Button variant="ghost" icon="eye" active={handles} onClick={() => setHandles((v) => !v)}>
            Points
          </Button>
          {note && <Meta className="text-ink">{note}</Meta>}
        </>
      }
      status={[<span key="p">{pad(p.points.length)} points</span>, <span key="a">{p.aspect}</span>]}
      left={{
        title: "Gradients",
        code: "§A",
        content: (
          <>
            <PresetsSection storageKey="sicklab.gradient.presets" current={p} onLoad={(v) => patch(v)} describe={(v) => gradStyles.find((s) => s.id === v.style)?.label ?? ""} />
            <Section title="Style" index="A.1">
              <TileGrid items={gradStyles} value={p.style} onChange={(v) => set("style", v)} cols={2} render={(id) => <Thumb draw={styleThumbs[id]} />} />
              <Meta className="pt-1 normal-case tracking-normal">{style.note}</Meta>
            </Section>
            <Section title="Palette" index="A.2">
              <SwatchGrid
                items={gradPalettes.map((g) => ({ id: g.id, name: g.name, colors: [g.colors[0], g.colors[1], g.base] }))}
                value={p.palette}
                onChange={(v) => {
                  patch(paletteParams(v));
                  setSel(0);
                }}
                cols={5}
              />
              <div className="flex gap-2 pt-2">
                <Button size="sm" icon="sparkles" onClick={() => setPoints(shufflePoints(p.points, (seed.current = seed.current * 31 + 17)))}>
                  Shuffle
                </Button>
                <Button size="sm" icon="upload" onClick={() => imageInput.current?.click()}>
                  From image
                </Button>
                <input
                  ref={imageInput}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void fromImage(f);
                    e.target.value = "";
                  }}
                />
              </div>
            </Section>
            <Section title="Frame" index="A.3">
              <Segmented size="sm" full options={gradAspects.map((a) => ({ value: a.id, label: a.id }))} value={p.aspect} onChange={(v) => set("aspect", v)} ariaLabel="Aspect ratio" />
            </Section>
            <PanelFoot left={`${out.w} × ${out.h}`} right="§A.4" />
          </>
        ),
      }}
      right={{
        title: "Colour",
        code: "§B",
        content: (
          <>
            <Section
              title="Points"
              index={pad(p.points.length)}
              right={
                <Button size="sm" icon="plus" onClick={() => addPoint(0.3 + Math.random() * 0.4, 0.3 + Math.random() * 0.4)} disabled={p.points.length >= MAX_POINTS}>
                  Add
                </Button>
              }
            >
              <ul className="flex flex-col">
                {p.points.map((q, i) => (
                  <li key={i} className={cn("flex h-9 items-center gap-2 border-b border-line last:border-b-0", current === i && "bg-subtle")}>
                    <span className="relative h-6 w-6 shrink-0 border border-line" style={{ background: q.color }}>
                      <input type="color" value={q.color} onChange={(e) => updatePoint(i, { color: e.target.value.toUpperCase() })} onFocus={() => setSel(i)} aria-label={`Point ${i + 1} colour`} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
                    </span>
                    <HexInput value={q.color} onChange={(v) => updatePoint(i, { color: v })} onFocus={() => setSel(i)} />
                    <button type="button" onClick={() => setSel(i)} className="mono-label flex-1 text-left">
                      {Math.round(q.x * 100)},{Math.round(q.y * 100)} · {q.size}%
                    </button>
                    <button type="button" aria-label={`Remove point ${i + 1}`} onClick={() => removePoint(i)} disabled={p.points.length <= 1} className="flex h-6 w-6 items-center justify-center text-muted hover:text-ink disabled:opacity-30">
                      ×
                    </button>
                  </li>
                ))}
              </ul>
              {current !== null && (
                <SliderRow label={`Size · ${pad(current + 1)}`} value={p.points[current].size} min={8} max={100} onChange={(v) => updatePoint(current, { size: v })} unit="%" />
              )}
              <Row label="Base">
                <div className="flex items-center gap-2">
                  <span className="relative h-6 w-6 shrink-0 border border-line" style={{ background: p.base }}>
                    <input type="color" value={p.base} onChange={(e) => set("base", e.target.value.toUpperCase())} aria-label="Base colour" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
                  </span>
                  <HexInput value={p.base} onChange={(v) => set("base", v)} />
                </div>
              </Row>
              <SliderRow label="Base shows" value={p.baseShow} onChange={(v) => set("baseShow", v)} unit="%" />
            </Section>
            <Section title="Shape" index="B.2">
              <SliderRow label="Softness" value={p.softness} onChange={(v) => set("softness", v)} unit="%" />
              <SliderRow label="Warp" value={p.warp} onChange={(v) => set("warp", v)} unit="%" />
              <SliderRow label="Detail" value={p.detail} onChange={(v) => set("detail", v)} unit="%" />
            </Section>
            <Section title="Motion" index="B.3">
              <SliderRow label="Drift" value={p.motion} onChange={(v) => set("motion", v)} unit="%" />
              <Row label="Speed">
                <Segmented size="sm" options={[1, 2, 3].map((n) => ({ value: String(n), label: `${n}×` }))} value={String(p.speed)} onChange={(v) => set("speed", Number(v) as 1 | 2 | 3)} ariaLabel="Speed" />
              </Row>
              <Meta className="normal-case tracking-normal">Loops every {GRAD_LOOP / p.speed}s — video and GIF exports loop seamlessly.</Meta>
            </Section>
            <Section title="Finish" index="B.4">
              <SliderRow label="Saturation" value={p.saturation} min={0} max={160} onChange={(v) => set("saturation", v)} unit="%" />
              <SliderRow label="Brightness" value={p.brightness} min={60} max={140} onChange={(v) => set("brightness", v)} unit="%" />
              <SliderRow label="Grain" value={p.grain} onChange={(v) => set("grain", v)} unit="%" />
              <ToggleRow label="Show points" on={handles} onChange={setHandles} />
            </Section>
            <Section title="Code" index="B.5">
              <pre className="max-h-28 overflow-auto border border-line bg-subtle p-2 font-mono text-[10px] leading-[1.5] text-muted">{gradientCss(p)}</pre>
              <div className="flex items-center gap-2 pt-1">
                <Button size="sm" icon="check" onClick={copyCss}>
                  Copy CSS
                </Button>
                <Meta className="normal-case tracking-normal">Close match — grain and warp are image-only.</Meta>
              </div>
            </Section>
          </>
        ),
      }}
    >
      <ExportDialog open={exporting} onClose={() => setExporting(false)} tool={TOOL} base={out} draw={draw} loop={GRAD_LOOP / p.speed} defaultName={`gradient-${p.style}`} />
    </Shell>
  );
}

/** Hex field that only commits a complete colour. */
function HexInput({ value, onChange, onFocus }: { value: string; onChange: (v: string) => void; onFocus?: () => void }) {
  const [text, setText] = useState(value);
  const [editing, setEditing] = useState(false);
  return (
    <input
      value={editing ? text : value}
      onFocus={() => {
        setText(value);
        setEditing(true);
        onFocus?.();
      }}
      onBlur={() => setEditing(false)}
      onChange={(e) => {
        const v = e.target.value.trim();
        setText(v);
        const hex = (v.startsWith("#") ? v : `#${v}`).toUpperCase();
        if (HEX.test(hex)) onChange(hex);
      }}
      spellCheck={false}
      aria-label="Hex colour"
      className="h-6 w-[76px] shrink-0 border border-line bg-surface px-1.5 font-mono text-[11px] text-ink outline-none focus:border-ink"
    />
  );
}

/** Draggable colour points over the stage. */
function Handles({ points, selected, onSelect, onMove, onAdd }: { points: GradPoint[]; selected: number | null; onSelect: (i: number) => void; onMove: (i: number, x: number, y: number) => void; onAdd: (x: number, y: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<number | null>(null);
  const at = (e: React.PointerEvent | React.MouseEvent) => {
    const r = box.current!.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
  };
  return (
    <div
      ref={box}
      className="absolute inset-0"
      onDoubleClick={(e) => {
        if (e.target !== e.currentTarget) return;
        const { x, y } = at(e);
        onAdd(x, y);
      }}
      onPointerMove={(e) => {
        if (drag.current === null) return;
        const { x, y } = at(e);
        onMove(drag.current, x, y);
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    >
      {points.map((q, i) => (
        <button
          key={i}
          type="button"
          aria-label={`Point ${i + 1}, ${q.color}`}
          aria-pressed={selected === i}
          onPointerDown={(e) => {
            e.preventDefault();
            box.current?.setPointerCapture(e.pointerId);
            drag.current = i;
            onSelect(i);
          }}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 0.05 : 0.01;
            const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
            if (!d) return;
            e.preventDefault();
            onMove(i, Math.min(1, Math.max(0, q.x + d[0])), Math.min(1, Math.max(0, q.y + d[1])));
          }}
          className={cn("absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none rounded-full border-2 shadow-[0_1px_6px_rgba(0,0,0,0.35)] active:cursor-grabbing", selected === i ? "border-white ring-2 ring-ink" : "border-white/90")}
          style={{ left: `${q.x * 100}%`, top: `${q.y * 100}%`, background: q.color }}
        />
      ))}
    </div>
  );
}
