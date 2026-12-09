"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { pad } from "@/lib/cn";
import type { DrawFn } from "@/lib/export";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Meta, Section } from "@/components/ui/primitives";
import { useHistory } from "./useHistory";

/** Params + undo history + typed setter, shared by every tool studio. */
export function useToolState<P extends object>(defaults: P) {
  const h = useHistory<P>(defaults);
  const hset = h.set;
  const set = useCallback(<K extends keyof P>(key: K, value: P[K]) => hset((s) => ({ ...s, [key]: value }), `p:${String(key)}`), [hset]);
  const patch = useCallback((v: Partial<P>) => hset((s) => ({ ...s, ...v })), [hset]);
  const reset = useCallback(() => hset(() => defaults), [hset, defaults]);
  return { p: h.state, set, patch, load: h.replace, history: { undo: h.undo, redo: h.redo, canUndo: h.canUndo, canRedo: h.canRedo, steps: h.steps, reset } };
}

/** Static canvas thumbnail rendered once from a draw function. */
export function Thumb({ draw, t = 1.2 }: { draw: DrawFn; t?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const r = c.getBoundingClientRect();
    c.width = Math.max(1, Math.round(r.width * 2));
    c.height = Math.max(1, Math.round(r.height * 2));
    draw(ctx, c.width, c.height, t, { overlay: false });
  }, [draw, t]);
  return <canvas ref={ref} aria-hidden className="block h-full w-full" />;
}

type Preset<P> = { name: string; params: P };

/** "My presets" section persisted to localStorage. */
export function PresetsSection<P>({ storageKey, current, onLoad, describe }: { storageKey: string; current: P; onLoad: (p: P) => void; describe?: (p: P) => string }) {
  const [presets, setPresets] = useState<Preset<P>[]>([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of persisted state
      if (raw) setPresets(JSON.parse(raw));
    } catch {}
  }, [storageKey]);
  const save = (next: Preset<P>[]) => {
    setPresets(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
  };
  return (
    <Section title="My presets" index={pad(presets.length)} right={<Button size="sm" icon="save" onClick={() => save([...presets, { name: `Preset ${pad(presets.length + 1)}`, params: current }])}>Save</Button>}>
      {presets.length === 0 ? (
        <div className="bg-hatch flex h-14 items-center justify-center border border-line">
          <span className="bg-surface px-1.5 py-[2px] font-mono text-[10px] tracking-label text-muted uppercase">No presets — save current</span>
        </div>
      ) : (
        <ul className="flex flex-col">
          {presets.map((pr, i) => (
            <li key={i} className="group flex h-8 items-center gap-2 border-b border-line last:border-b-0">
              <button type="button" onClick={() => onLoad(pr.params)} className="flex h-full flex-1 items-center gap-2.5 text-left text-[13px]">
                <span className="font-mono text-[10px] tracking-label text-muted">{pad(i + 1)}</span>
                <span className="flex-1">{pr.name}</span>
                {describe && <span className="mono-label">{describe(pr.params)}</span>}
              </button>
              <button type="button" aria-label={`Delete ${pr.name}`} onClick={() => save(presets.filter((_, j) => j !== i))} className="flex h-6 w-6 items-center justify-center text-muted opacity-0 group-hover:opacity-100 hover:text-ink focus:opacity-100">
                <Icon name="x" size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

export function PanelFoot({ left, right }: { left: string; right: string }) {
  return (
    <div className="flex items-center justify-between px-4 py-3">
      <Meta>{left}</Meta>
      <Meta>{right}</Meta>
    </div>
  );
}

/** Row with a label and arbitrary control (segmented etc.). */
export function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-8 items-center gap-3">
      <span className="mono-label w-[92px] shrink-0 truncate">{label}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
