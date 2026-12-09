"use client";

import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import { Meta } from "@/components/ui/primitives";
import type { Item } from "@/lib/toolkit/types";

export function Field({ label, value, onChange, rows = 1, max = 400, placeholder, hint }: { label: string; value: string; onChange: (v: string) => void; rows?: number; max?: number; placeholder?: string; hint?: string }) {
  const cls = "w-full border border-line bg-surface px-2 py-1.5 text-[13px] leading-snug text-ink outline-none placeholder:text-muted focus:border-ink";
  return (
    <label className="flex flex-col gap-1 py-1">
      <span className="flex items-baseline justify-between gap-2">
        <span className="mono-label">{label}</span>
        {hint && <span className="mono-label truncate normal-case">{hint}</span>}
      </span>
      {rows > 1 ? (
        <textarea value={value} rows={rows} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={cn(cls, "resize-y")} />
      ) : (
        <input value={value} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={cn(cls, "h-8")} />
      )}
    </label>
  );
}

export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex h-9 min-w-0 items-center gap-2 border border-line bg-surface px-1.5 focus-within:border-ink">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value.toUpperCase())} aria-label={`${label} colour`} className="h-6 w-6 shrink-0 cursor-pointer border-0 bg-transparent p-0" />
      <span className="flex min-w-0 flex-col leading-none">
        <span className="mono-label">{label}</span>
        <span className="font-mono text-[10px] text-ink uppercase">{value}</span>
      </span>
    </label>
  );
}

export type ItemShape = { label: string; value?: string; text?: string };

/** Edit a list of {label, value, text} rows. `shape` names the columns; omit one to hide it. */
export function ItemsEditor({ items, onChange, shape, max, title }: { items: Item[]; onChange: (v: Item[]) => void; shape: ItemShape; max: number; title: string }) {
  const up = (i: number, k: keyof Item, v: string) => onChange(items.map((it, j) => (j === i ? { ...it, [k]: v } : it)));
  return (
    <div className="flex flex-col gap-1.5 py-1">
      <div className="flex items-center justify-between">
        <span className="mono-label">
          {title} · {items.length}/{max}
        </span>
        <Button size="sm" variant="ghost" icon="plus" disabled={items.length >= max} onClick={() => onChange([...items, { label: "", value: "", text: "" }])}>
          Add
        </Button>
      </div>
      {items.map((it, i) => (
        <div key={i} className="flex flex-col gap-1 border border-line bg-bg/40 p-1.5">
          <div className="flex items-center gap-1">
            <Meta className="w-5 shrink-0">{String(i + 1).padStart(2, "0")}</Meta>
            <input value={it.label} placeholder={shape.label} aria-label={`${shape.label} ${i + 1}`} onChange={(e) => up(i, "label", e.target.value)} className="h-7 min-w-0 flex-1 border border-line bg-surface px-1.5 text-[12px] outline-none focus:border-ink" />
            {shape.value && <input value={it.value} placeholder={shape.value} aria-label={`${shape.value} ${i + 1}`} onChange={(e) => up(i, "value", e.target.value)} className="h-7 w-[84px] shrink-0 border border-line bg-surface px-1.5 text-[12px] outline-none focus:border-ink" />}
            <button type="button" aria-label={`Move item ${i + 1} up`} disabled={!i} onClick={() => onChange(items.map((x, j) => (j === i - 1 ? items[i] : j === i ? items[i - 1] : x)))} className="px-0.5 font-mono text-[11px] text-muted hover:text-ink disabled:opacity-30">
              ↑
            </button>
            <button type="button" aria-label={`Remove item ${i + 1}`} onClick={() => onChange(items.filter((_, j) => j !== i))} className="px-0.5 font-mono text-[12px] text-muted hover:text-accent">
              ×
            </button>
          </div>
          {shape.text && <textarea value={it.text} rows={2} placeholder={shape.text} aria-label={`${shape.text} ${i + 1}`} onChange={(e) => up(i, "text", e.target.value)} className="w-full resize-y border border-line bg-surface px-1.5 py-1 text-[12px] leading-snug outline-none focus:border-ink" />}
        </div>
      ))}
    </div>
  );
}
