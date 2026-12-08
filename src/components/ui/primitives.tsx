"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn, pad } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";

/* ───────────────────────── Tag ───────────────────────── */
type TagTone = "subtle" | "outline" | "ink" | "accent";
export function Tag({
  children,
  tone = "subtle",
  className,
}: {
  children: ReactNode;
  tone?: TagTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "mono-label inline-flex h-5 shrink-0 items-center gap-1 border px-1.5",
        tone === "subtle" && "border-transparent bg-subtle text-ink/70",
        tone === "outline" && "border-line bg-surface text-muted",
        tone === "ink" && "border-ink bg-ink text-on-ink",
        tone === "accent" && "border-accent bg-transparent text-accent",
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ───────────────────────── Meta (lab label) ───────────────────────── */
export function Meta({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("mono-label whitespace-nowrap", className)}>{children}</span>;
}

/** Square status pip — the accent "signal" mark. */
export function Pip({ className, blink }: { className?: string; blink?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block h-1.5 w-1.5 shrink-0 bg-accent", blink && "animate-blink", className)}
    />
  );
}

/* ───────────────────────── NavItem ───────────────────────── */
export function NavItem({
  label,
  icon,
  count,
  showCount = true,
  active,
  disabled,
  badge,
  onClick,
  swatch,
}: {
  label: string;
  icon?: IconName;
  count?: number;
  showCount?: boolean;
  active?: boolean;
  disabled?: boolean;
  badge?: string;
  onClick?: () => void;
  swatch?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-8 w-full items-center gap-2.5 border border-transparent px-2.5 text-left text-[13px] transition-colors",
        active ? "bg-subtle text-ink" : "text-ink/80 hover:bg-subtle/60 hover:text-ink",
        disabled && "!cursor-not-allowed text-muted hover:bg-transparent hover:text-muted",
      )}
    >
      {active && <span aria-hidden className="absolute top-1/2 left-0 h-3 w-[2px] -translate-y-1/2 bg-accent" />}
      {icon && <Icon name={icon} size={15} className={active ? "text-ink" : "text-muted"} />}
      {swatch && <span aria-hidden className="h-2.5 w-2.5 shrink-0 border border-ink/20" style={{ background: swatch }} />}
      <span className="flex-1 truncate">{label}</span>
      {badge && <Tag tone="outline">{badge}</Tag>}
      {showCount && typeof count === "number" && (
        <span className="font-mono text-[10px] tracking-label text-muted">{pad(count)}</span>
      )}
    </button>
  );
}

/* ───────────────────────── Segmented / Tabs ───────────────────────── */
export type SegOption<T extends string> = {
  value: T;
  label?: ReactNode;
  icon?: IconName;
  count?: number;
  ariaLabel?: string;
  disabled?: boolean;
};

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = "md",
  full,
  mono,
  className,
  ariaLabel,
}: {
  options: SegOption<T>[];
  value: T;
  onChange: (v: T) => void;
  size?: "sm" | "md";
  full?: boolean;
  mono?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn("inline-flex border border-line bg-subtle p-[2px]", full && "flex w-full", className)}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={o.ariaLabel}
            disabled={o.disabled}
            onClick={() => onChange(o.value)}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 border whitespace-nowrap transition-colors disabled:opacity-40",
              size === "sm" ? "h-6 px-2" : "h-7 px-3",
              full && "flex-1",
              mono ? "mono-label-lg" : "text-[13px]",
              active
                ? "border-line bg-surface text-ink"
                : "border-transparent text-muted hover:text-ink",
            )}
          >
            {o.icon && <Icon name={o.icon} size={14} />}
            {o.label}
            {typeof o.count === "number" && (
              <span className={cn("font-mono text-[10px] tracking-label", active ? "text-muted" : "text-muted/70")}>
                {pad(o.count)}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ───────────────────────── Toggle (square) ───────────────────────── */
export function Toggle({
  on,
  onChange,
  label,
  disabled,
}: {
  on: boolean;
  onChange?: (v: boolean) => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange?.(!on)}
      className={cn(
        "relative inline-flex h-4 w-7 shrink-0 items-center border transition-colors disabled:opacity-40",
        on ? "border-ink bg-ink" : "border-line bg-subtle",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute top-[2px] h-2.5 w-2.5 transition-[left,background-color] duration-150",
          on ? "left-[14px] bg-on-ink" : "left-[2px] bg-muted",
        )}
      />
    </button>
  );
}

export function ToggleRow({
  label,
  on,
  onChange,
  hint,
}: {
  label: string;
  on: boolean;
  onChange: (v: boolean) => void;
  hint?: string;
}) {
  return (
    <div className="flex h-7 items-center justify-between gap-3">
      <span className="mono-label">{label}</span>
      <span className="flex items-center gap-2">
        {hint && <span className="mono-label text-muted/70">{hint}</span>}
        <Toggle on={on} onChange={onChange} label={label} />
      </span>
    </div>
  );
}

/* ───────────────────────── SliderRow ───────────────────────── */
export function SliderRow({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  unit = "",
  format,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (v: number) => void;
  unit?: string;
  format?: (v: number) => string;
}) {
  const id = useId();
  const pct = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const text = (format ? format(value) : String(value)) + unit;
  const inside = pct > 0.28;
  return (
    <div className="flex h-7 items-center gap-3">
      <label htmlFor={id} className="mono-label w-[92px] shrink-0 truncate">
        {label}
      </label>
      <div className="relative h-5 flex-1 bg-subtle focus-within:outline focus-within:outline-1 focus-within:outline-offset-2 focus-within:outline-accent">
        {/* tick marks every 10% */}
        <div
          aria-hidden
          className="absolute inset-0 opacity-70"
          style={{
            backgroundImage: "linear-gradient(90deg, var(--grid-strong) 1px, transparent 1px)",
            backgroundSize: "10% 4px",
            backgroundRepeat: "repeat-x",
            backgroundPosition: "0 100%",
          }}
        />
        <div
          aria-hidden
          className="absolute inset-y-0 left-0 flex items-center justify-end bg-ink"
          style={{ width: `${pct * 100}%` }}
        >
          {inside && (
            <span className="px-1.5 font-mono text-[10px] tracking-label text-on-ink tabular-nums">{text}</span>
          )}
        </div>
        {/* playhead */}
        <div aria-hidden className="absolute inset-y-[-2px] w-[2px] bg-ink" style={{ left: `calc(${pct * 100}% - 1px)` }} />
        {!inside && (
          <span
            aria-hidden
            className="absolute top-1/2 -translate-y-1/2 font-mono text-[10px] tracking-label text-ink tabular-nums"
            style={{ left: `calc(${pct * 100}% + 6px)` }}
          >
            {text}
          </span>
        )}
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 h-full w-full cursor-ew-resize appearance-none opacity-0"
        />
      </div>
    </div>
  );
}

/* ───────────────────────── SectionHeader (collapsible) ───────────────────────── */
export function SectionHeader({
  title,
  open,
  onToggle,
  index,
  right,
}: {
  title: string;
  open: boolean;
  onToggle?: () => void;
  index?: string;
  right?: ReactNode;
}) {
  return (
    <div className="flex h-9 items-center gap-2">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="group flex flex-1 items-center gap-2 text-left"
      >
        <Icon
          name="chevron-down"
          size={14}
          className={cn("text-muted transition-transform group-hover:text-ink", !open && "-rotate-90")}
        />
        <span className="mono-label-lg text-ink">{title}</span>
        {index && <span className="mono-label">{index}</span>}
      </button>
      {right}
    </div>
  );
}

export function Section({
  title,
  index,
  defaultOpen = true,
  right,
  children,
  className,
}: {
  title: string;
  index?: string;
  defaultOpen?: boolean;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className={cn("border-b border-line px-4 pb-3", !open && "pb-0", className)}>
      <SectionHeader title={title} index={index} open={open} onToggle={() => setOpen((o) => !o)} right={right} />
      {open && <div className="flex flex-col gap-1 pt-1">{children}</div>}
    </section>
  );
}

/* ───────────────────────── Input ───────────────────────── */
export function Input({
  icon,
  placeholder,
  value,
  onChange,
  kbd,
  className,
  inputRef,
  ariaLabel,
}: {
  icon?: IconName;
  placeholder?: string;
  value?: string;
  onChange?: (v: string) => void;
  kbd?: string;
  className?: string;
  inputRef?: React.Ref<HTMLInputElement>;
  ariaLabel?: string;
}) {
  return (
    <label
      className={cn(
        "flex h-8 items-center gap-2 border border-line bg-surface px-2.5 transition-colors focus-within:border-ink",
        className,
      )}
    >
      {icon && <Icon name={icon} size={15} className="text-muted" />}
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-muted"
      />
      {kbd && <span className="mono-label border border-line bg-subtle px-1 py-[1px]">{kbd}</span>}
    </label>
  );
}

/* ───────────────────────── Select (custom, square) ───────────────────────── */
export type SelectOption<T extends string> = {
  value: T;
  label: string;
  meta?: string;
  disabled?: boolean;
};

export function Select<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
  align = "left",
  footer,
  width,
}: {
  value: T;
  options: SelectOption<T>[];
  onChange: (v: T) => void;
  label?: string;
  className?: string;
  align?: "left" | "right";
  footer?: ReactNode;
  width?: number;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex h-8 w-full items-center gap-2 border bg-surface px-2.5 text-left text-[13px] transition-colors",
          open ? "border-ink" : "border-line hover:border-ink",
        )}
      >
        {label && <span className="mono-label">{label}</span>}
        <span className="flex-1 truncate">{current?.label}</span>
        <Icon name="chevron-down" size={14} className={cn("text-muted transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div
          role="listbox"
          className={cn(
            "absolute top-[calc(100%+4px)] z-40 max-h-[320px] min-w-full overflow-auto border border-ink bg-surface py-1",
            align === "right" ? "right-0" : "left-0",
          )}
          style={width ? { width } : undefined}
        >
          {options.map((o, i) => {
            const sel = o.value === value;
            return (
              <button
                key={o.value}
                type="button"
                role="option"
                aria-selected={sel}
                disabled={o.disabled}
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex h-8 w-full items-center gap-2.5 px-2.5 text-left text-[13px] disabled:text-muted",
                  sel ? "bg-subtle" : "hover:bg-subtle/60",
                )}
              >
                <span className="font-mono text-[10px] tracking-label text-muted">{pad(i + 1)}</span>
                <span className="flex-1 truncate">{o.label}</span>
                {o.meta && <span className="mono-label">{o.meta}</span>}
                {sel && <Icon name="check" size={14} />}
              </button>
            );
          })}
          {footer}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Ruler ───────────────────────── */
export function Ruler({
  orientation = "x",
  length = 2000,
  step = 100,
  className,
  start = 0,
}: {
  orientation?: "x" | "y";
  length?: number;
  step?: number;
  className?: string;
  start?: number;
}) {
  const marks = Array.from({ length: Math.floor(length / step) + 1 }, (_, i) => i * step);
  const x = orientation === "x";
  return (
    <div
      aria-hidden
      className={cn("relative overflow-hidden", x ? "ruler-x h-4 w-full" : "ruler-y h-full w-4", className)}
    >
      {marks.map((m) => (
        <span
          key={m}
          className="absolute font-mono text-[8px] leading-none tracking-label text-muted"
          style={
            x
              ? { left: m + 3, top: 1 }
              : { top: m + 3, left: 1, writingMode: "vertical-rl", transform: "rotate(180deg)" }
          }
        >
          {pad(m + start, 4)}
        </span>
      ))}
    </div>
  );
}

/* ───────────────────────── Kbd ───────────────────────── */
export function Kbd({ children }: { children: ReactNode }) {
  return <span className="mono-label border border-line bg-subtle px-1 py-[1px] text-ink/70">{children}</span>;
}
