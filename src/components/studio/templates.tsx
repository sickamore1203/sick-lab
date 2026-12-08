"use client";

import { cn } from "@/lib/cn";
import type { Theme } from "@/components/art/LightrailsArt";

export type TemplateId =
  | "poster"
  | "deck"
  | "banner"
  | "hero"
  | "report"
  | "release"
  | "social"
  | "quote"
  | "blank";

export const templates: { id: TemplateId; label: string }[] = [
  { id: "poster", label: "Poster" },
  { id: "deck", label: "Slide deck" },
  { id: "banner", label: "Banner" },
  { id: "hero", label: "Site hero" },
  { id: "report", label: "Report cover" },
  { id: "release", label: "Release note" },
  { id: "social", label: "Social post" },
  { id: "quote", label: "Quote card" },
  { id: "blank", label: "Blank" },
];

export const templateLabel = (id: TemplateId) => templates.find((t) => t.id === id)?.label ?? id;

/** Mini wireframe used in the Templates 3×3 picker. */
export function TemplateThumb({ id }: { id: TemplateId }) {
  const bar = "absolute bg-ink";
  const soft = "absolute bg-muted/50";
  return (
    <div className="bg-hatch relative h-full w-full">
      {id === "poster" && (
        <>
          <span className={soft} style={{ left: "12%", top: "10%", width: "30%", height: 2 }} />
          <span className={bar} style={{ left: "12%", bottom: "26%", width: "70%", height: 5 }} />
          <span className={bar} style={{ left: "12%", bottom: "17%", width: "48%", height: 5 }} />
          <span className={soft} style={{ left: "12%", bottom: "8%", width: "76%", height: 2 }} />
        </>
      )}
      {id === "deck" && (
        <>
          <span className={soft} style={{ right: "10%", top: "10%", width: "16%", height: 2 }} />
          <span className={bar} style={{ left: "12%", top: "42%", width: "56%", height: 5 }} />
          <span className={soft} style={{ left: "12%", top: "56%", width: "40%", height: 2 }} />
        </>
      )}
      {id === "banner" && <span className={bar} style={{ left: "10%", top: "45%", width: "80%", height: 7 }} />}
      {id === "hero" && (
        <>
          <span className={soft} style={{ left: "12%", top: "14%", width: "26%", height: 2 }} />
          <span className={bar} style={{ left: "12%", top: "24%", width: "64%", height: 5 }} />
          <span className="absolute border border-ink" style={{ left: "12%", top: "40%", width: "26%", height: 7 }} />
        </>
      )}
      {id === "report" && (
        <>
          <span className={bar} style={{ left: "12%", top: "14%", width: "60%", height: 5 }} />
          <span className={soft} style={{ left: "12%", top: "26%", width: "76%", height: 1 }} />
          <span className={soft} style={{ left: "12%", bottom: "10%", width: "30%", height: 2 }} />
        </>
      )}
      {id === "release" && (
        <>
          <span className="absolute border border-ink" style={{ left: "12%", top: "12%", width: "30%", height: 6 }} />
          {[40, 52, 64].map((t) => (
            <span key={t} className={soft} style={{ left: "12%", top: `${t}%`, width: "62%", height: 2 }} />
          ))}
        </>
      )}
      {id === "social" && <span className={bar} style={{ left: "22%", top: "46%", width: "56%", height: 6 }} />}
      {id === "quote" && (
        <>
          <span className="absolute font-mono text-[14px] leading-none text-ink" style={{ left: "12%", top: "14%" }}>
            “
          </span>
          <span className={bar} style={{ left: "12%", top: "48%", width: "70%", height: 4 }} />
          <span className={bar} style={{ left: "12%", top: "58%", width: "50%", height: 4 }} />
        </>
      )}
    </div>
  );
}

/** Text layer laid over the artwork. Sizes in container query units so it scales in thumbnails. */
export function CardOverlay({
  template,
  title,
  theme,
  editable,
  onTitle,
  index,
  total,
}: {
  template: TemplateId;
  title: string;
  theme: Theme;
  editable?: boolean;
  onTitle?: (v: string) => void;
  index: number;
  total: number;
}) {
  if (template === "blank") return null;
  const color = theme.text;
  const mono = "font-mono uppercase tracking-[0.04em] text-[2.2cqw] leading-[1.2]";
  const titleEl = (cls: string) => (
    <h2
      key={title}
      contentEditable={editable}
      suppressContentEditableWarning
      spellCheck={false}
      onBlur={(e) => onTitle?.(e.currentTarget.innerText.trim() || "Untitled")}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
      className={cn(
        "pointer-events-auto font-medium tracking-[-0.045em] whitespace-pre-line outline-none",
        editable && "cursor-text decoration-[0.1cqw] underline-offset-[1cqw] hover:underline focus:underline",
        cls,
      )}
    >
      {title}
    </h2>
  );
  const no = `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;

  return (
    <div className="pointer-events-none absolute inset-0 p-[6cqw]" style={{ color }}>
      {template === "poster" && (
        <div className="flex h-full flex-col justify-between">
          <div className={cn(mono, "flex justify-between opacity-80")}>
            <span>Sick Lab — EXP 01</span>
            <span>{no}</span>
          </div>
          <div>
            {titleEl("text-[13cqw] leading-[0.92]")}
            <div className={cn(mono, "mt-[4cqw] flex justify-between border-t pt-[2cqw] opacity-80")} style={{ borderColor: color }}>
              <span>Lightrails</span>
              <span>Build 2026.12</span>
              <span>4K · 30fps</span>
            </div>
          </div>
        </div>
      )}
      {template === "deck" && (
        <div className="flex h-full flex-col">
          <div className={cn(mono, "flex justify-between opacity-80")}>
            <span>Chapter 01</span>
            <span>{no}</span>
          </div>
          <div className="flex flex-1 flex-col justify-center">
            {titleEl("text-[9cqw] leading-[1]")}
            <p className="mt-[3cqw] max-w-[70%] text-[3cqw] leading-[1.35] opacity-75">
              A short line of supporting copy for this slide.
            </p>
          </div>
        </div>
      )}
      {template === "banner" && (
        <div className="flex h-full items-center">{titleEl("text-[14cqw] leading-[0.9] w-full")}</div>
      )}
      {template === "hero" && (
        <div className="flex flex-col gap-[3cqw] pt-[6cqw]">
          <span className={cn(mono, "opacity-80")}>New — Lightrails 1.0</span>
          {titleEl("text-[10cqw] leading-[0.95]")}
          <span className={cn(mono, "w-fit border px-[2.5cqw] py-[1.4cqw]")} style={{ borderColor: color }}>
            Try it free ↗
          </span>
        </div>
      )}
      {template === "report" && (
        <div className="flex h-full flex-col justify-between">
          <div>
            {titleEl("text-[10cqw] leading-[0.95]")}
            <div className="mt-[3cqw] h-px w-full opacity-60" style={{ background: color }} />
          </div>
          <div className={cn(mono, "flex justify-between opacity-80")}>
            <span>Annual report</span>
            <span>2026</span>
          </div>
        </div>
      )}
      {template === "release" && (
        <div className="flex h-full flex-col gap-[4cqw]">
          <span className={cn(mono, "w-fit border px-[2cqw] py-[1cqw]")} style={{ borderColor: color }}>
            Release note · v0.1
          </span>
          {titleEl("text-[8cqw] leading-[1]")}
          <ul className={cn(mono, "mt-auto flex flex-col gap-[1.5cqw] opacity-85")}>
            <li>+ 40 motion modes</li>
            <li>+ 4K video export</li>
            <li>+ Sequence builder</li>
          </ul>
        </div>
      )}
      {template === "social" && (
        <div className="flex h-full items-center justify-center text-center">{titleEl("text-[11cqw] leading-[0.95]")}</div>
      )}
      {template === "quote" && (
        <div className="flex h-full flex-col justify-center">
          <span className="font-mono text-[18cqw] leading-[0.6] opacity-80">“</span>
          {titleEl("mt-[4cqw] text-[8cqw] leading-[1.02]")}
          <span className={cn(mono, "mt-[4cqw] opacity-80")}>— Sick Lab, notes</span>
        </div>
      )}
    </div>
  );
}
