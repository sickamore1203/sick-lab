"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { cn, pad } from "@/lib/cn";
import type { Tool } from "@/lib/tools";
import { ToolPreview } from "@/components/art/ToolPreview";
import { Icon } from "./Icon";
import { Pip, Tag } from "./primitives";

/* ───────────────────────── Logo ───────────────────────── */
export function Logo({ sub = "EXP—01", href = "/" }: { sub?: string | null; href?: string }) {
  return (
    <Link href={href} className="group flex items-center gap-2.5" aria-label="Sick Lab — home">
      <span className="relative flex h-7 w-7 items-center justify-center bg-ink text-on-ink">
        <Icon name="zap" size={15} />
        <span aria-hidden className="absolute -top-[3px] -right-[3px] h-[5px] w-[5px] bg-accent" />
      </span>
      <span className="flex flex-col">
        <span className="text-[15px] leading-none font-semibold tracking-[-0.03em]">Sick Lab</span>
        {sub && <span className="mono-label mt-1 text-[9px] leading-none">{sub}</span>}
      </span>
    </Link>
  );
}

/* ───────────────────────── Status bar ───────────────────────── */
export function StatusBar({
  items,
  right,
  state = "READY",
  code = "EXP—01",
}: {
  code?: string;
  items: ReactNode[];
  right?: ReactNode[];
  state?: string;
}) {
  return (
    <footer className="flex h-6 shrink-0 items-center gap-3 border-t border-line bg-surface px-3 font-mono text-[10px] tracking-label text-muted uppercase">
      <span className="text-ink">SICK LAB / {code}</span>
      <span className="flex items-center gap-1.5">
        <Pip blink />
        <span className="text-ink">{state}</span>
      </span>
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-3">
          <span aria-hidden className="text-line">·</span>
          {it}
        </span>
      ))}
      <span className="flex-1" />
      {right?.map((it, i) => (
        <span key={i} className="flex items-center gap-3">
          {i > 0 && <span aria-hidden className="text-line">·</span>}
          {it}
        </span>
      ))}
    </footer>
  );
}

/* ───────────────────────── ToolCard ───────────────────────── */
export function ToolCard({
  tool,
  favourite,
  onFavourite,
  onOpen,
  view = "grid",
}: {
  tool: Tool;
  favourite: boolean;
  onFavourite: () => void;
  onOpen?: () => void;
  view?: "grid" | "list";
}) {
  const open = tool.live ? (
    <Link
      href={tool.href}
      onClick={onOpen}
      aria-label={`Open ${tool.name}`}
      className="flex h-8 w-8 items-center justify-center border border-ink bg-ink text-on-ink transition-colors hover:bg-[#26262a]"
    >
      <Icon name="arrow-up-right" size={16} />
    </Link>
  ) : (
    <span
      title="In build — next sprint"
      className="flex h-8 w-8 items-center justify-center border border-line bg-hatch text-muted"
    >
      <Icon name="lock" size={14} />
    </span>
  );

  const fav = (
    <button
      type="button"
      onClick={onFavourite}
      aria-pressed={favourite}
      aria-label={favourite ? `Remove ${tool.name} from favourites` : `Add ${tool.name} to favourites`}
      className={cn(
        "flex h-8 w-8 items-center justify-center border transition-colors",
        favourite ? "border-ink bg-surface text-ink" : "border-line bg-surface text-muted hover:border-ink hover:text-ink",
      )}
    >
      <Icon name="star" size={15} filled={favourite} />
    </button>
  );

  if (view === "list") {
    return (
      <article className="group flex items-center gap-4 border-b border-line px-4 py-3 last:border-b-0 hover:bg-bg/60">
        <span className="font-mono text-[11px] tracking-label text-muted">{pad(tool.no)}</span>
        <div className="h-14 w-24 shrink-0 overflow-hidden border border-line">
          <ToolPreview id={tool.id} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="text-title text-[15px]">{tool.name}</h3>
            {tool.beta && <Tag tone="accent">Beta</Tag>}
          </div>
          <p className="truncate text-[13px] text-muted">{tool.description}</p>
        </div>
        <span className="mono-label hidden w-16 md:inline">{tool.code}</span>
        <span className="w-[96px]">
          <Tag>{tool.tag}</Tag>
        </span>
        <span className="mono-label hidden w-28 lg:inline">{tool.exports.join(" · ")}</span>
        {fav}
        {open}
      </article>
    );
  }

  return (
    <article className="group crosshair crosshair-muted flex flex-col border border-line bg-surface transition-colors hover:border-ink">
      <div className="relative aspect-[16/10] overflow-hidden border-b border-line">
        <ToolPreview id={tool.id} />
        <span className="absolute top-2 left-2 bg-surface px-1.5 py-[3px] font-mono text-[10px] leading-none tracking-label text-ink">
          {pad(tool.no)}
        </span>
        <span className="absolute top-2 right-2 bg-ink/80 px-1.5 py-[3px] font-mono text-[10px] leading-none tracking-label text-on-ink">
          {tool.code}
        </span>
        {!tool.live && (
          <span className="absolute bottom-2 left-2 flex items-center gap-1.5 border border-line bg-surface px-1.5 py-[3px] font-mono text-[10px] leading-none tracking-label text-muted uppercase">
            <span className="h-1.5 w-1.5 bg-muted" /> In build
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center gap-2">
          <h3 className="text-title text-[17px]">{tool.name}</h3>
          {tool.beta && <Tag tone="accent">Beta</Tag>}
        </div>
        <p className="text-[13px] leading-[1.45] text-muted">{tool.description}</p>
        <div className="mt-auto flex items-center gap-2 pt-3">
          <Tag>{tool.tag}</Tag>
          <span className="mono-label">{tool.exports.join(" · ")}</span>
          <span className="flex-1" />
          {fav}
          {open}
        </div>
      </div>
    </article>
  );
}

/* ───────────────────────── LetterTile ───────────────────────── */
export function LetterTile({
  glyph,
  index,
  selected,
  onClick,
}: {
  glyph: string;
  index: number;
  selected?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      aria-label={`Glyph ${glyph}`}
      className={cn(
        "relative flex aspect-square items-center justify-center border bg-navy transition-colors",
        selected ? "border-accent" : "border-navy hover:border-blue",
      )}
    >
      <span className="absolute top-1.5 left-1.5 font-mono text-[9px] leading-none tracking-label text-blue-soft/70">
        {pad(index)}
      </span>
      {selected && <span aria-hidden className="absolute top-1.5 right-1.5 h-1.5 w-1.5 bg-accent" />}
      <span
        className="text-[44px] leading-none font-bold tracking-[-0.04em]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(180deg, transparent 0 2px, var(--navy) 2px 4px), linear-gradient(180deg, #FFFFFF 0%, var(--blue-soft) 50%, var(--blue) 100%)",
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
        }}
      >
        {glyph}
      </span>
    </button>
  );
}

/* ───────────────────────── FlowNode ───────────────────────── */
export type FlowType = "screen" | "action" | "decision" | "outcome";

const flowStyles: Record<FlowType, string> = {
  screen: "bg-flow-screen border-solid border-[#c4cbff]",
  action: "bg-flow-action border-dashed border-muted",
  decision: "bg-flow-decision border-solid border-[#ddd3ad]",
  outcome: "bg-flow-outcome border-solid border-[#b9dcc3]",
};

export function FlowNode({
  type,
  kind,
  title,
  subtitle,
  className,
}: {
  type: FlowType;
  kind?: string;
  title: string;
  subtitle?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-[168px] flex-col gap-1 border px-3 py-2.5", flowStyles[type], className)}>
      <span className="mono-label flex items-center gap-1.5">
        <span
          aria-hidden
          className={cn(
            "h-1.5 w-1.5",
            type === "screen" && "bg-blue",
            type === "action" && "border border-muted",
            type === "decision" && "rotate-45 bg-ink",
            type === "outcome" && "bg-[#2e8a4f]",
          )}
        />
        {kind ?? type}
      </span>
      <span className="text-title text-[14px]">{title}</span>
      {subtitle && <span className="text-[12px] leading-snug text-muted">{subtitle}</span>}
    </div>
  );
}
