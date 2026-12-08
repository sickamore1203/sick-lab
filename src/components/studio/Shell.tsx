"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn, pad } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import { Meta, Pip, Ruler, Tag, Toggle } from "@/components/ui/primitives";
import { Logo, StatusBar } from "@/components/ui/lab";

export function PanelHeader({ title, code, right }: { title: string; code: string; right?: ReactNode }) {
  return (
    <div className="flex h-10 shrink-0 items-center gap-2 border-b border-line px-4">
      <span className="mono-label-lg text-ink">{title}</span>
      <Meta>{code}</Meta>
      <span className="flex-1" />
      {right}
    </div>
  );
}

export const Divider = () => <span aria-hidden className="mx-1 h-5 w-px bg-line" />;

/** Grid of swatch buttons (themes / palettes). */
export function SwatchGrid<T extends string>({ items, value, onChange, cols = 4 }: { items: { id: T; name: string; colors: string[] }[]; value: T; onChange: (v: T) => void; cols?: number }) {
  return (
    <div className="grid gap-2 pt-1" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {items.map((t) => {
        const sel = t.id === value;
        const [a, b, c] = [t.colors[0], t.colors[1] ?? t.colors[0], t.colors[2] ?? t.colors[1] ?? t.colors[0]];
        return (
          <button key={t.id} type="button" title={t.name} aria-label={t.name} aria-pressed={sel} onClick={() => onChange(t.id)} className="group flex flex-col gap-1 text-left">
            <span className={cn("relative block aspect-square w-full border p-[3px] transition-colors", sel ? "border-ink" : "border-line group-hover:border-muted")}>
              <span className="block h-full w-full" style={{ background: `linear-gradient(135deg, ${a} 0 55%, ${b} 55% 78%, ${c} 78%)` }} />
              {sel && <span className="absolute -top-[3px] -right-[3px] h-[5px] w-[5px] bg-accent" />}
            </span>
            <span className={cn("mono-label truncate", sel && "text-ink")}>{t.name}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Option tiles with a label (modes, shapes…). */
export function TileGrid<T extends string>({ items, value, onChange, cols = 3, render }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void; cols?: number; render: (id: T) => ReactNode }) {
  return (
    <div className="grid gap-2 pt-1" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {items.map((t, i) => {
        const sel = t.id === value;
        return (
          <button key={t.id} type="button" aria-pressed={sel} onClick={() => onChange(t.id)} className="group flex flex-col gap-1 text-left">
            <span className={cn("relative block aspect-square w-full overflow-hidden border transition-colors", sel ? "border-ink" : "border-line group-hover:border-muted")}>
              {render(t.id)}
              <span className="absolute top-1 left-1 font-mono text-[8px] leading-none tracking-label text-muted">{pad(i + 1)}</span>
              {sel && <span className="absolute -top-[3px] -right-[3px] h-[5px] w-[5px] bg-accent" />}
            </span>
            <span className={cn("mono-label truncate", sel && "text-ink")}>{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}

type History = { undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean; steps: number; reset: () => void };

type ShellProps = {
  tool: { name: string; code: string };
  history: History;
  out: { w: number; h: number };
  mode: string;
  stage: ReactNode;
  stageBg?: string;
  stageNote?: string;
  left?: { title: string; code: string; content: ReactNode; right?: ReactNode };
  right: { title: string; code: string; content: ReactNode };
  playing?: boolean;
  onPlaying?: (v: boolean) => void;
  onExport: () => void;
  bottomLeft?: ReactNode;
  below?: ReactNode;
  status?: ReactNode[];
  children?: ReactNode;
  onStagePointer?: (x: number, y: number) => void;
};

export function Shell({ tool, history, out, mode, stage, stageBg, stageNote = "Live preview", left, right, playing, onPlaying, onExport, bottomLeft, below, status = [], children }: ShellProps) {
  const [ui, setUi] = useState(true);
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null);
  const { undo, redo } = history;
  const aspect = out.w / out.h;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.isContentEditable || el.tagName === "INPUT" || el.tagName === "TEXTAREA") return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      } else if (e.key === " " && onPlaying && el.tagName !== "BUTTON") {
        e.preventDefault();
        onPlaying(!playing);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, onPlaying, playing]);

  return (
    <div className="flex h-full min-w-[1100px] flex-col bg-bg">
      <header className="flex h-[52px] shrink-0 items-center gap-2 border-b border-line bg-surface px-3">
        <Logo sub={null} />
        <Divider />
        <div className="flex items-center gap-2">
          <span className="text-title text-[15px]">{tool.name}</span>
          <Tag tone="outline">{tool.code}</Tag>
        </div>
        <span className="mono-label ml-2 hidden xl:inline">{mode}</span>
        <span className="flex-1" />
        <Button variant="ghost" icon="undo" aria-label="Undo (Ctrl Z)" title="Undo · Ctrl Z" onClick={undo} disabled={!history.canUndo} />
        <Button variant="ghost" icon="redo" aria-label="Redo (Ctrl Shift Z)" title="Redo · Ctrl Shift Z" onClick={redo} disabled={!history.canRedo} />
        <Button variant="ghost" icon="reset" aria-label="Reset all parameters" title="Reset all" onClick={history.reset} />
        <Divider />
        <Button href="/" variant="ghost" icon="grid">
          Tools
        </Button>
        <Button variant="primary" icon="download" onClick={onExport}>
          Export
        </Button>
      </header>

      <div className="flex min-h-0 flex-1">
        {ui && left && (
          <aside className="flex w-[280px] shrink-0 flex-col border-r border-line bg-surface">
            <PanelHeader title={left.title} code={left.code} right={left.right} />
            <div className="min-h-0 flex-1 overflow-y-auto">{left.content}</div>
          </aside>
        )}

        <main className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-10 shrink-0 items-center gap-3 border-b border-line bg-surface/60 px-4">
            <Tag tone="ink">{mode}</Tag>
            <Meta>Fig. 02 — {stageNote}</Meta>
            <span className="flex-1" />
            <Meta>
              {out.w} × {out.h}
            </Meta>
            <Meta className="text-ink">Fit</Meta>
          </div>

          <div className="bg-dots relative min-h-0 flex-1 bg-canvas-wrap">
            <div className="absolute inset-0 px-14 pt-12 pb-12" style={{ containerType: "size" }}>
              <div className="flex h-full w-full items-center justify-center">
                <div className="relative" style={{ width: `min(100cqw, calc(100cqh * ${aspect}))`, aspectRatio: `${out.w} / ${out.h}` }}>
                  <div className="absolute right-0 bottom-[calc(100%+6px)] left-0 overflow-hidden">
                    <Ruler length={2000} />
                  </div>
                  <div className="absolute top-0 right-[calc(100%+6px)] bottom-0 overflow-hidden">
                    <Ruler orientation="y" length={1400} />
                  </div>
                  <div
                    className="crosshair absolute inset-0 border border-ink/30"
                    style={{ containerType: "inline-size", background: stageBg }}
                    onMouseMove={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      setCoords({ x: Math.round(((e.clientX - r.left) / r.width) * out.w), y: Math.round(((e.clientY - r.top) / r.height) * out.h) });
                    }}
                    onMouseLeave={() => setCoords(null)}
                  >
                    <div className="absolute inset-0 overflow-hidden">{stage}</div>
                  </div>
                  <div className="absolute top-[calc(100%+8px)] right-0 left-0 flex justify-between">
                    <Meta className={coords ? "text-ink" : undefined}>
                      X {pad(coords?.x ?? 0, 4)} · Y {pad(coords?.y ?? 0, 4)}
                    </Meta>
                    <Meta>{tool.code}</Meta>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {below}

          <div className="flex h-12 shrink-0 items-center gap-2 border-t border-line bg-surface px-3">
            {bottomLeft}
            {onPlaying && (
              <>
                {bottomLeft && <Divider />}
                <Button variant="ghost" icon={playing ? "pause" : "play"} aria-label={playing ? "Pause (Space)" : "Play (Space)"} title="Space" onClick={() => onPlaying(!playing)} />
                <Meta className="w-14">{playing ? "Playing" : "Paused"}</Meta>
              </>
            )}
            <span className="flex-1" />
            <Meta>Interface</Meta>
            <Toggle on={ui} onChange={setUi} label="Show interface panels" />
          </div>
        </main>

        {ui && (
          <aside className="flex w-[320px] shrink-0 flex-col border-l border-line bg-surface">
            <PanelHeader
              title={right.title}
              code={right.code}
              right={
                <span className="flex items-center gap-1.5">
                  <Pip />
                  <Meta className="text-ink">Live</Meta>
                </span>
              }
            />
            <div className="min-h-0 flex-1 overflow-y-auto">
              {right.content}
              <div className="flex items-center justify-between px-4 py-3">
                <Meta>History {pad(history.steps)}</Meta>
                <Meta>Ctrl Z · Space</Meta>
              </div>
            </div>
          </aside>
        )}
      </div>

      <StatusBar
        code={tool.code}
        state={playing === undefined ? "Ready" : playing ? "Running" : "Paused"}
        items={[<span key="o">{out.w}×{out.h}</span>, <span key="m">Mode {mode}</span>, ...status]}
        right={[
          <span key="xy">
            X {pad(coords?.x ?? 0, 4)} · Y {pad(coords?.y ?? 0, 4)}
          </span>,
          <span key="h">History {pad(history.steps)}</span>,
        ]}
      />
      {children}
    </div>
  );
}
