"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { AiStatus } from "@/lib/toolkit/client";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Meta, Segmented, Tag } from "@/components/ui/primitives";
import { Logo } from "@/components/ui/lab";

export type StepState = "wait" | "run" | "ok" | "err";
export type Step = { id: string; label: string; detail?: string; state: StepState };
export type Run = { source: string; steps: Step[]; error?: string } | null;

type Mode = "pdf" | "website" | "describe";

const kitsInfo = [
  { name: "Pitch deck", meta: "16:9 · up to 20 slides", w: 32, h: 18 },
  { name: "One-pager", meta: "A4", w: 17, h: 24 },
  { name: "Coming soon", meta: "Desktop + mobile", w: 30, h: 19 },
  { name: "LinkedIn kit", meta: "Banners · posts · mockups", w: 24, h: 24 },
];

export function Start({
  status,
  run,
  language,
  onLanguage,
  notes,
  onNotes,
  onPdf,
  onWebsite,
  onBrief,
  onSample,
  onOpenFile,
  onUnlock,
  onRetry,
  onReset,
  onBack,
}: {
  status: AiStatus | null;
  run: Run;
  language: "English" | "Vietnamese";
  onLanguage: (v: "English" | "Vietnamese") => void;
  notes: string;
  onNotes: (v: string) => void;
  onPdf: (f: File) => void;
  onWebsite: (url: string) => void;
  onBrief: (text: string) => void;
  onSample: () => void;
  onOpenFile: (f: File) => void;
  onUnlock: (pass: string) => void;
  onRetry: () => void;
  onReset: () => void;
  onBack?: () => void;
}) {
  const [mode, setMode] = useState<Mode>("pdf");
  const [over, setOver] = useState(false);
  const [url, setUrl] = useState("");
  const [brief, setBrief] = useState("");
  const [pass, setPass] = useState("");
  const [showNotes, setShowNotes] = useState(!!notes);
  const pdfInput = useRef<HTMLInputElement>(null);
  const jsonInput = useRef<HTMLInputElement>(null);
  const working = !!run && !run.error;
  const aiOn = !!status?.enabled && status.ok;

  const take = (f?: File | null) => {
    if (!f || working) return;
    if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) onPdf(f);
    else if (/\.json$/i.test(f.name)) onOpenFile(f);
  };

  return (
    <div
      className="flex h-full flex-col bg-bg"
      onDragOver={(e) => {
        if (Array.from(e.dataTransfer.types).includes("Files")) {
          e.preventDefault();
          setOver(true);
        }
      }}
      onDragLeave={(e) => e.currentTarget === e.target && setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        take(e.dataTransfer.files?.[0]);
      }}
    >
      <header className="flex h-[52px] shrink-0 items-center gap-2 border-b border-line bg-surface px-3">
        <Logo sub={null} />
        <span aria-hidden className="mx-1 h-5 w-px bg-line" />
        <span className="text-title text-[15px]">Stealth Support Toolkit</span>
        <Tag tone="outline">EXP—08</Tag>
        <span className="flex-1" />
        {onBack && !working && (
          <Button variant="ghost" icon="layers" onClick={onBack}>
            Back to my kit
          </Button>
        )}
        <Button variant="ghost" icon="folder" onClick={() => jsonInput.current?.click()} disabled={working}>
          Open brand file
        </Button>
        <input ref={jsonInput} type="file" accept="application/json,.json" hidden onChange={(e) => take(e.target.files?.[0])} />
        <Button href="/" variant="ghost" icon="grid">
          Tools
        </Button>
      </header>

      <main className="bg-dots min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[860px] flex-col gap-7 px-8 pt-14 pb-16">
          <div className="flex flex-col gap-4">
            <Meta>Fig. 01 — New brand kit</Meta>
            <h1 className="text-title text-[52px] leading-[1.02] tracking-[-0.03em]">
              Drop a brand book.
              <br />
              Get a launch kit.
            </h1>
            <p className="max-w-[600px] text-[15px] leading-relaxed text-muted">AI reads the PDF — logo, colours, type, voice and facts — and writes four ready-to-edit formats. Anything it can’t find is left as a gap for you to fill, never made up.</p>
          </div>

          {run ? (
            <Progress run={run} onRetry={onRetry} onReset={onReset} />
          ) : mode === "pdf" ? (
            <button
              type="button"
              onClick={() => pdfInput.current?.click()}
              className={cn(
                "crosshair group flex h-[280px] w-full flex-col items-center justify-center gap-4 border-2 border-dashed bg-surface/70 transition-colors",
                over ? "border-accent bg-surface" : "border-line hover:border-ink hover:bg-surface",
              )}
            >
              <span className={cn("flex h-14 w-14 items-center justify-center border transition-colors", over ? "border-accent text-accent" : "border-line text-ink group-hover:border-ink")}>
                <Icon name="upload" size={22} />
              </span>
              <span className="text-title text-[20px]">{over ? "Release to read it" : "Drop your brand book here"}</span>
              <Meta>PDF · or click to browse · read in your browser, not uploaded</Meta>
            </button>
          ) : mode === "website" ? (
            <form
              className="flex flex-col gap-3 border border-line bg-surface p-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (url.trim()) onWebsite(url.trim());
              }}
            >
              <span className="mono-label">Website address</span>
              <div className="flex gap-2">
                <input autoFocus value={url} onChange={(e) => setUrl(e.target.value)} placeholder="company.com" className="h-11 min-w-0 flex-1 border border-line bg-bg px-3 text-[15px] outline-none focus:border-ink" />
                <Button variant="primary" icon="sparkles" type="submit" disabled={!url.trim()} className="!h-11 px-5">
                  Build kit
                </Button>
              </div>
              <Meta>Reads the homepage: name, copy, colours, fonts and logo.</Meta>
            </form>
          ) : (
            <form
              className="flex flex-col gap-3 border border-line bg-surface p-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (brief.trim()) onBrief(brief.trim());
              }}
            >
              <span className="mono-label">Describe the brand</span>
              <textarea autoFocus rows={5} value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="Name, what it does, for whom, what makes it different, preferred colours…" className="w-full resize-y border border-line bg-bg px-3 py-2 text-[15px] leading-relaxed outline-none focus:border-ink" />
              <div className="flex justify-end">
                <Button variant="primary" icon="sparkles" type="submit" disabled={!brief.trim() || !aiOn}>
                  Build kit
                </Button>
              </div>
              {!aiOn && <Meta className="text-accent">A written brief needs the AI — unlock it below.</Meta>}
            </form>
          )}
          <input ref={pdfInput} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => take(e.target.files?.[0])} />

          {!working && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-line pb-6">
              <span className="text-[13px] text-muted">{mode === "pdf" ? "No brand book?" : "Or"}</span>
              {mode !== "pdf" && <Choice onClick={() => setMode("pdf")}>Drop a PDF</Choice>}
              {mode !== "website" && <Choice onClick={() => setMode("website")}>Use a website</Choice>}
              {mode !== "describe" && <Choice onClick={() => setMode("describe")}>Describe it</Choice>}
              <Choice onClick={onSample}>Try a sample</Choice>
            </div>
          )}

          {!working && (
            <div className="grid grid-cols-[1fr_auto] items-start gap-x-8 gap-y-4">
              <div className="flex flex-col gap-2">
                <button type="button" onClick={() => setShowNotes((v) => !v)} className="flex items-center gap-1.5 self-start text-[13px] text-ink">
                  <Icon name="chevron-right" size={14} className={cn("text-muted transition-transform", showNotes && "rotate-90")} />
                  Notes for the AI <span className="text-muted">— optional facts: metrics, team, funding, launch date</span>
                </button>
                {showNotes && <textarea rows={4} value={notes} onChange={(e) => onNotes(e.target.value)} placeholder={"40 pilot customers\nSeed round closed 2026\nCEO: …"} className="w-full resize-y border border-line bg-surface px-3 py-2 text-[13px] leading-relaxed outline-none focus:border-ink" />}
              </div>
              <div className="flex items-center gap-3">
                <span className="mono-label">Copy in</span>
                <Segmented
                  size="sm"
                  value={language}
                  onChange={onLanguage}
                  options={[
                    { value: "English", label: "English" },
                    { value: "Vietnamese", label: "Tiếng Việt" },
                  ]}
                />
              </div>
            </div>
          )}

          {!working && status && !aiOn && (
            <div className="flex flex-wrap items-center gap-3 border border-line bg-surface px-4 py-3">
              <span className={cn("h-[7px] w-[7px]", status.enabled ? "bg-accent" : "bg-muted")} />
              {status.locked && status.enabled ? (
                <>
                  <span className="text-[13px] text-ink">AI is locked. Enter the toolkit password to turn it on.</span>
                  <form
                    className="ml-auto flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      onUnlock(pass);
                      setPass("");
                    }}
                  >
                    <input type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Password" aria-label="Toolkit password" className="h-8 w-[180px] border border-line bg-bg px-2 text-[13px] outline-none focus:border-ink" />
                    <Button size="sm" variant="primary" type="submit" disabled={!pass}>
                      Unlock
                    </Button>
                  </form>
                </>
              ) : (
                <span className="text-[13px] text-muted">AI isn’t configured — the PDF still sets colours, fonts and logo, and the copy is drafted with gaps.</span>
              )}
            </div>
          )}

          <div className="grid grid-cols-4 gap-3">
            {kitsInfo.map((k) => (
              <div key={k.name} className="flex flex-col gap-3 border border-line bg-surface/70 p-3">
                <span className="flex h-12 items-center">
                  <span className="block border border-ink/40 bg-bg" style={{ width: k.w * 1.6, height: k.h * 1.6 }} />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-[13px] text-ink">{k.name}</span>
                  <Meta>{k.meta}</Meta>
                </span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

function Choice({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="text-[13px] text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
      {children}
    </button>
  );
}

function Progress({ run, onRetry, onReset }: { run: NonNullable<Run>; onRetry: () => void; onReset: () => void }) {
  return (
    <div className="crosshair flex flex-col border border-ink bg-surface">
      <div className="flex h-11 items-center gap-3 border-b border-line px-4">
        <Icon name="book" size={15} />
        <span className="min-w-0 flex-1 truncate text-[14px] text-ink">{run.source}</span>
        <Meta>{run.error ? "Stopped" : "Working"}</Meta>
      </div>
      <ol className="flex flex-col">
        {run.steps.map((s) => (
          <li key={s.id} className="flex h-11 items-center gap-3 border-b border-line px-4 last:border-b-0">
            <span className="flex w-4 justify-center">
              {s.state === "ok" ? <Icon name="check" size={15} className="text-ink" /> : s.state === "err" ? <span className="font-mono text-[13px] text-accent">×</span> : s.state === "run" ? <span className="h-[7px] w-[7px] animate-pulse bg-accent" /> : <span className="h-[5px] w-[5px] bg-line" />}
            </span>
            <span className={cn("text-[14px]", s.state === "wait" ? "text-muted" : "text-ink")}>{s.label}</span>
            <span className="flex-1" />
            {s.detail && <Meta className={s.state === "err" ? "text-accent" : undefined}>{s.detail}</Meta>}
          </li>
        ))}
      </ol>
      {run.error && (
        <div className="flex items-center gap-3 border-t border-line px-4 py-3">
          <span className="min-w-0 flex-1 text-[13px] text-accent">{run.error}</span>
          <Button size="sm" variant="ghost" onClick={onReset}>
            Choose another
          </Button>
          <Button size="sm" variant="primary" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}
