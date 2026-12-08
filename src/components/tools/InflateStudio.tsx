"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type * as THREE from "three";
import { download, type DrawFn } from "@/lib/export";
import { svgToPath } from "@/lib/svgpath";
import { buildPuff, inflateShapes, rasterise, type InflateShape, type MaskSource } from "@/lib/inflate";
import { Button } from "@/components/ui/Button";
import { Meta, Section, Segmented, SliderRow, Toggle, ToggleRow } from "@/components/ui/primitives";
import { ExportDialog } from "@/components/studio/ExportDialog";
import { Shell, SwatchGrid } from "@/components/studio/Shell";
import { PresetsSection, Row, useToolState } from "@/components/studio/kit";
import { cn } from "@/lib/cn";
import type { InflateEngine, InflateMaterial, InflateMotion } from "./inflateEngine";

type SourceKind = "letter" | "shape" | "svg" | "sketch";

type Params = {
  source: SourceKind;
  text: string;
  weight: number;
  shape: InflateShape;
  puff: number;
  round: number;
  detail: number;
  material: InflateMaterial;
  color: string;
  bg: string;
  transparent: boolean;
  motion: InflateMotion;
  speed: number;
  wobble: number;
  tilt: number;
  shadow: boolean;
  light: number;
};

const defaults: Params = {
  source: "shape",
  text: "S",
  weight: 800,
  shape: "clover",
  puff: 60,
  round: 55,
  detail: 160,
  material: "fabric",
  color: "#2F4BFF",
  bg: "#F4C4E8",
  transparent: false,
  motion: "swing",
  speed: 100,
  wobble: 35,
  tilt: 30,
  shadow: true,
  light: 55,
};

const OUT = { w: 2160, h: 2160 };
const colors = [
  { id: "#2F4BFF", name: "Cobalt" },
  { id: "#B9CCFF", name: "Ice" },
  { id: "#F4C4E8", name: "Orchid" },
  { id: "#FF4A1C", name: "Ember" },
  { id: "#F8F8F4", name: "Paper" },
  { id: "#1A1A1E", name: "Ink" },
];
const grounds = [
  { id: "#F4C4E8", name: "Pink" },
  { id: "#EDEDE8", name: "Lab" },
  { id: "#B9CCFF", name: "Ice" },
  { id: "#05051A", name: "Navy" },
  { id: "#0B0B0C", name: "Ink" },
];

function ShapeIcon({ d, evenodd }: { d: string; evenodd?: boolean }) {
  return (
    <svg viewBox="-4 -4 108 108" className="h-full w-full bg-surface p-2" aria-hidden>
      <path d={d} fill="currentColor" fillRule={evenodd ? "evenodd" : "nonzero"} />
    </svg>
  );
}

function SketchPad({ onChange, canvasRef }: { onChange: () => void; canvasRef: React.RefObject<HTMLCanvasElement | null> }) {
  const [brush, setBrush] = useState(22);
  const drawing = useRef<{ x: number; y: number } | null>(null);
  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 256, y: ((e.clientY - r.top) / r.height) * 256 };
  };
  const stroke = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = "#000";
    ctx.lineWidth = brush;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="bg-dots relative aspect-square border border-line bg-surface">
        <canvas
          ref={canvasRef}
          width={256}
          height={256}
          aria-label="Sketch pad — draw a shape to inflate"
          className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            const p = pos(e);
            drawing.current = p;
            stroke(p, { x: p.x + 0.01, y: p.y });
          }}
          onPointerMove={(e) => {
            if (!drawing.current) return;
            const p = pos(e);
            stroke(drawing.current, p);
            drawing.current = p;
          }}
          onPointerUp={() => {
            drawing.current = null;
            onChange();
          }}
        />
        <span className="pointer-events-none absolute top-1.5 left-1.5 font-mono text-[9px] tracking-label text-muted uppercase">Draw · fill</span>
      </div>
      <SliderRow label="Brush" value={brush} min={4} max={60} onChange={setBrush} unit="px" />
      <Button
        size="sm"
        variant="ghost"
        icon="x"
        onClick={() => {
          canvasRef.current?.getContext("2d")?.clearRect(0, 0, 256, 256);
          onChange();
        }}
      >
        Clear pad
      </Button>
    </div>
  );
}

export function InflateStudio() {
  const { p, set, patch, history } = useToolState<Params>(defaults);
  const [playing, setPlaying] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [svg, setSvg] = useState<{ d: string; evenodd: boolean; name: string } | null>(null);
  const [sketchVersion, setSketchVersion] = useState(0);
  const [fontsReady, setFontsReady] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [stats, setStats] = useState({ verts: 0, tris: 0 });
  const sketchRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const engineRef = useRef<InflateEngine | null>(null);
  const liveRef = useRef<THREE.WebGLRenderer | null>(null);
  const exportRef = useRef<THREE.WebGLRenderer | null>(null);
  const timeRef = useRef(0);
  const playRef = useRef(playing);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    playRef.current = playing;
  }, [playing]);

  useEffect(() => {
    document.fonts.ready.then(() => setFontsReady(true));
  }, []);

  // boot three.js lazily (client only)
  useEffect(() => {
    let raf = 0;
    let disposed = false;
    let ro: ResizeObserver | null = null;
    (async () => {
      const THREE = await import("three");
      const { InflateEngine } = await import("./inflateEngine");
      if (disposed || !holder.current) return;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.domElement.className = "block h-full w-full";
      renderer.domElement.setAttribute("aria-label", "Inflated 3D object");
      holder.current.appendChild(renderer.domElement);
      const engine = new InflateEngine();
      engineRef.current = engine;
      liveRef.current = renderer;
      const size = () => {
        const r = holder.current!.getBoundingClientRect();
        renderer.setSize(Math.max(1, r.width), Math.max(1, r.height), false);
      };
      ro = new ResizeObserver(size);
      ro.observe(holder.current);
      size();
      setReady(true);
      let last = performance.now();
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const loop = (now: number) => {
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        if (playRef.current && !reduce) timeRef.current += dt;
        const c = renderer.domElement;
        engine.render(renderer, c.width, c.height, timeRef.current);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    })();
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro?.disconnect();
      engineRef.current?.dispose();
      liveRef.current?.dispose();
      liveRef.current?.domElement.remove();
      exportRef.current?.dispose();
    };
  }, []);

  const source = useMemo<MaskSource | { kind: "sketch"; v: number } | null>(() => {
    if (p.source === "letter") return { kind: "text", text: p.text, weight: p.weight };
    if (p.source === "shape") {
      const s = inflateShapes.find((x) => x.id === p.shape)!;
      return { kind: "path", d: s.d, evenodd: s.evenodd };
    }
    if (p.source === "svg") return svg ? { kind: "path", d: svg.d, evenodd: svg.evenodd } : null;
    return { kind: "sketch", v: sketchVersion };
  }, [p.source, p.text, p.weight, p.shape, svg, sketchVersion]);

  // rebuild mesh
  useEffect(() => {
    if (!ready || !fontsReady || !engineRef.current || !source) return;
    try {
      const res = p.detail;
      const src: MaskSource | null = source.kind === "sketch" ? (sketchRef.current ? { kind: "canvas", canvas: sketchRef.current } : null) : source;
      if (!src) return;
      const mask = rasterise(src, res);
      const m = buildPuff(mask, res, p.puff / 100, p.round / 100);
      engineRef.current.setMesh(m);
       
      setStats({ verts: m.positions.length / 3, tris: m.indices.length / 3 });
      setErr(m.indices.length ? null : "Nothing to inflate yet — draw or pick a shape");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  }, [ready, fontsReady, source, p.detail, p.puff, p.round]);

  useEffect(() => {
    if (!ready || !engineRef.current) return;
    engineRef.current.setLook({ material: p.material, color: p.color, bg: p.bg, transparent: p.transparent, motion: p.motion, speed: p.speed, wobble: p.wobble, tilt: p.tilt, shadow: p.shadow, light: p.light });
  }, [ready, p.material, p.color, p.bg, p.transparent, p.motion, p.speed, p.wobble, p.tilt, p.shadow, p.light]);

  const draw = useCallback<DrawFn>((ctx, w, h, t) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (!exportRef.current) {
      const live = liveRef.current;
      if (!live) return;
      // lazily create an offscreen renderer for exports
      const R = live.constructor as typeof THREE.WebGLRenderer;
      const r = new R({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setPixelRatio(1);
      r.outputColorSpace = live.outputColorSpace;
      r.toneMapping = live.toneMapping;
      exportRef.current = r;
    }
    const r = exportRef.current;
    r.setSize(w, h, false);
    engine.render(r, w, h, t);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(r.domElement, 0, 0, w, h);
  }, []);

  const exportGlb = async () => {
    const engine = engineRef.current;
    if (!engine) return;
    const { GLTFExporter } = await import("three/examples/jsm/exporters/GLTFExporter.js");
    const mesh = engine.mesh.clone();
    mesh.material = engine.mesh.material.clone();
    mesh.material.bumpMap = null;
    const buf = (await new GLTFExporter().parseAsync(mesh, { binary: true })) as ArrayBuffer;
    download(new Blob([buf], { type: "model/gltf-binary" }), `inflate-${p.source === "letter" ? p.text : p.shape}.glb`);
  };

  const onFile = async (f: File) => {
    try {
      const r = svgToPath(await f.text());
      setSvg({ ...r, name: f.name });
      set("source", "svg");
      setErr(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  };

  const label = p.source === "letter" ? `“${p.text}”` : p.source === "shape" ? inflateShapes.find((s) => s.id === p.shape)!.label : p.source === "svg" ? (svg?.name ?? "SVG") : "Sketch";

  return (
    <Shell
      tool={{ name: "Inflate", code: "EXP—06" }}
      history={history}
      out={OUT}
      mode={label}
      playing={playing}
      onPlaying={setPlaying}
      onExport={() => setExporting(true)}
      stageBg={p.transparent ? "repeating-conic-gradient(#e4e4de 0 25%, #f8f8f4 0 50%) 0 0 / 16px 16px" : p.bg}
      stage={
        <div ref={holder} className="relative h-full w-full">
          {!ready && <span className="absolute inset-0 flex items-center justify-center font-mono text-[11px] tracking-label text-muted uppercase">Loading 3D…</span>}
          {err && <span className="absolute bottom-3 left-3 border border-line bg-surface px-2 py-1 font-mono text-[10px] tracking-label text-accent uppercase">{err}</span>}
        </div>
      }
      stageNote="Real-time 3D"
      status={[<span key="v">{stats.verts.toLocaleString("en")} verts</span>, <span key="t">{stats.tris.toLocaleString("en")} tris</span>]}
      left={{
        title: "Source",
        code: "§A",
        content: (
          <>
            <Section title="Input" index="A.1">
              <Segmented<SourceKind> full mono size="sm" ariaLabel="Source" value={p.source} onChange={(v) => set("source", v)} options={[{ value: "shape", label: "Shape" }, { value: "letter", label: "Letter" }, { value: "svg", label: "SVG" }, { value: "sketch", label: "Sketch" }]} />
            </Section>
            {p.source === "shape" && (
              <Section title="Shapes" index="06">
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {inflateShapes.map((s) => (
                    <button key={s.id} type="button" aria-pressed={p.shape === s.id} onClick={() => set("shape", s.id)} className="group flex flex-col gap-1 text-left">
                      <span className={cn("relative block aspect-square border transition-colors", p.shape === s.id ? "border-ink text-ink" : "border-line text-ink/70 group-hover:border-muted")}>
                        <ShapeIcon d={s.d} evenodd={s.evenodd} />
                        {p.shape === s.id && <span className="absolute -top-[3px] -right-[3px] h-[5px] w-[5px] bg-accent" />}
                      </span>
                      <span className={cn("mono-label", p.shape === s.id && "text-ink")}>{s.label}</span>
                    </button>
                  ))}
                </div>
              </Section>
            )}
            {p.source === "letter" && (
              <Section title="Letter" index="A.2">
                <input value={p.text} maxLength={3} onChange={(e) => set("text", e.target.value)} aria-label="Letter to inflate" className="h-16 w-full border border-line bg-surface text-center text-[40px] font-bold tracking-[-0.04em] outline-none focus:border-ink" />
                <Meta className="pt-1">1–3 characters</Meta>
                <SliderRow label="Weight" value={p.weight} min={300} max={900} step={100} onChange={(v) => set("weight", v)} />
              </Section>
            )}
            {p.source === "svg" && (
              <Section title="SVG file" index="A.2">
                <input ref={fileRef} type="file" accept=".svg,image/svg+xml" hidden onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
                <Button size="sm" icon="upload" className="w-full" onClick={() => fileRef.current?.click()}>
                  {svg ? "Replace SVG" : "Upload SVG"}
                </Button>
                <Meta className="pt-1">{svg ? svg.name : "Paths, rects, circles, polygons"}</Meta>
              </Section>
            )}
            {p.source === "sketch" && (
              <Section title="Sketch" index="A.2">
                <SketchPad canvasRef={sketchRef} onChange={() => setSketchVersion((v) => v + 1)} />
              </Section>
            )}
            <PresetsSection storageKey="sicklab.inflate.presets" current={p} onLoad={(v) => patch(v)} describe={(v) => v.material} />
          </>
        ),
      }}
      right={{
        title: "Inflate",
        code: "§B",
        content: (
          <>
            <Section title="Volume" index="B.1">
              <SliderRow label="Puff" value={p.puff} onChange={(v) => set("puff", v)} unit="%" />
              <SliderRow label="Roundness" value={p.round} min={10} max={100} onChange={(v) => set("round", v)} unit="%" />
              <Row label="Detail">
                <Segmented full mono size="sm" value={String(p.detail)} onChange={(v) => set("detail", Number(v))} options={[{ value: "112", label: "Draft" }, { value: "160", label: "Fine" }, { value: "224", label: "Ultra" }]} />
              </Row>
            </Section>
            <Section title="Material" index="B.2">
              <Segmented<InflateMaterial> full mono size="sm" ariaLabel="Material" value={p.material} onChange={(v) => set("material", v)} options={[{ value: "fabric", label: "Fabric" }, { value: "vinyl", label: "Vinyl" }, { value: "clay", label: "Clay" }, { value: "chrome", label: "Chrome" }]} />
              <SwatchGrid items={colors.map((c) => ({ id: c.id, name: c.name, colors: [c.id, c.id, c.id] }))} value={p.color} onChange={(v) => set("color", v)} cols={6} />
              <SliderRow label="Light" value={p.light} onChange={(v) => set("light", v)} unit="%" />
            </Section>
            <Section title="Motion" index="B.3">
              <Row label="Mode">
                <Segmented<InflateMotion> full mono size="sm" value={p.motion} onChange={(v) => set("motion", v)} options={[{ value: "swing", label: "Swing" }, { value: "spin", label: "Spin" }, { value: "still", label: "Still" }]} />
              </Row>
              <SliderRow label="Speed" value={p.speed} min={0} max={300} onChange={(v) => set("speed", v)} unit="%" />
              <SliderRow label="Wobble" value={p.wobble} onChange={(v) => set("wobble", v)} unit="%" />
              <SliderRow label="Tilt" value={p.tilt} onChange={(v) => set("tilt", v)} unit="%" />
            </Section>
            <Section title="Scene" index="B.4">
              <SwatchGrid items={grounds.map((c) => ({ id: c.id, name: c.name, colors: [c.id, c.id, c.id] }))} value={p.bg} onChange={(v) => set("bg", v)} cols={5} />
              <ToggleRow label="Floor shadow" on={p.shadow} onChange={(v) => set("shadow", v)} />
              <div className="flex h-7 items-center justify-between gap-3">
                <span className="mono-label">Transparent</span>
                <span className="flex items-center gap-2">
                  <span className="mono-label text-muted/70">PNG · GLB</span>
                  <Toggle on={p.transparent} onChange={(v) => set("transparent", v)} label="Transparent background" />
                </span>
              </div>
            </Section>
          </>
        ),
      }}
    >
      <ExportDialog
        open={exporting}
        onClose={() => setExporting(false)}
        tool={{ name: "Inflate", code: "EXP—06" }}
        base={OUT}
        draw={draw}
        loop={p.motion === "spin" ? (Math.PI * 2) / (0.9 * Math.max(0.05, p.speed / 100)) : (Math.PI * 2) / (1.3 * Math.max(0.05, p.speed / 100))}
        defaultName={`inflate-${p.source === "letter" ? p.text.toLowerCase() : p.shape}`}
        tabs={["image", "video", "gif", "sequence", "settings"]}
        source={{
          label: "3D",
          items: [
            { id: "glb", label: "GLB model", meta: "GLB", description: "Binary glTF with normals and UVs — Blender, Figma, Spline, web", run: exportGlb },
            { id: "json", label: "Preset JSON", meta: "JSON", description: "All parameters, to share or reload", run: () => download(new Blob([JSON.stringify(p, null, 2)], { type: "application/json" }), "inflate-preset.json") },
          ],
        }}
      />
    </Shell>
  );
}
