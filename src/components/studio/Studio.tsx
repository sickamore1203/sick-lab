"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { cn, pad } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Meta, Pip, Ruler, Section, Segmented, Select, SliderRow, Tag, Toggle, ToggleRow } from "@/components/ui/primitives";
import { Logo, StatusBar } from "@/components/ui/lab";
import {
  LightrailsArt,
  defaultParams,
  railModes,
  themeById,
  themes,
  type Easing,
  type RailMode,
  type RailParams,
} from "@/components/art/LightrailsArt";
import { CardOverlay, TemplateThumb, templateLabel, templates, type TemplateId } from "./templates";
import { useHistory } from "./useHistory";
import { ArtCanvas } from "./ArtCanvas";
import { ExportDialog } from "./ExportDialog";
import { drawLightrails } from "@/lib/render/lightrails";
import { drawCardOverlay } from "@/lib/render/overlay";
import type { DrawFn } from "@/lib/export";

type Card = { template: TemplateId; title: string };
type Doc = { params: RailParams; cards: Card[] };
type Preset = { name: string; params: RailParams };

const PRESET_KEY = "sicklab.lightrails.presets";
const OUT_W = 2160;
const OUT_H = 2700;

const initialDoc: Doc = {
  params: defaultParams,
  cards: [
    { template: "poster", title: "Light\nat work" },
    { template: "deck", title: "Rails, not pixels" },
    { template: "banner", title: "Sick Lab" },
  ],
};

function PanelHeader({ title, code, right }: { title: string; code: string; right?: ReactNode }) {
  return (
    <div className="flex h-10 shrink-0 items-center gap-2 border-b border-line px-4">
      <span className="mono-label-lg text-ink">{title}</span>
      <Meta>{code}</Meta>
      <span className="flex-1" />
      {right}
    </div>
  );
}

const Divider = () => <span aria-hidden className="mx-1 h-5 w-px bg-line" />;

export function Studio() {
  const { state: doc, set, undo, redo, canUndo, canRedo, steps } = useHistory<Doc>(initialDoc);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [ui, setUi] = useState(true);
  const [allCards, setAllCards] = useState(false);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null);
  const [exporting, setExporting] = useState(false);

  const p = doc.params;
  const theme = themeById(p.theme);
  const card = doc.cards[active] ?? doc.cards[0];

  const setParam = useCallback(
    <K extends keyof RailParams>(key: K, value: RailParams[K]) =>
      set((d) => ({ ...d, params: { ...d.params, [key]: value } }), `param:${key}`),
    [set],
  );
  const setCard = (patch: Partial<Card>) =>
    set((d) => ({ ...d, cards: d.cards.map((c, i) => (i === active ? { ...c, ...patch } : c)) }));

  // presets: load after mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(PRESET_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of persisted state
      if (raw) setPresets(JSON.parse(raw));
    } catch {}
  }, []);
  const savePresets = (next: Preset[]) => {
    setPresets(next);
    localStorage.setItem(PRESET_KEY, JSON.stringify(next));
  };

  // keyboard: undo / redo / space = play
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
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const modeLabel = railModes.find((m) => m.value === p.mode)?.label ?? p.mode;

  const drawLive = useCallback<DrawFn>((ctx, w, h, t) => drawLightrails(ctx, p, w, h, t), [p]);
  const drawExport = useMemo<DrawFn>(
    () => (ctx, w, h, t, o) => {
      drawLightrails(ctx, p, w, h, t);
      if (o.overlay) drawCardOverlay(ctx, { template: card.template, title: card.title, color: theme.text, w, h, index: active, total: doc.cards.length });
    },
    [p, card.template, card.title, theme.text, active, doc.cards.length],
  );
  const loopLen = Math.max(0.3, p.period / Math.max(0.05, p.speed / 100));

  return (
    <div className="flex h-full min-w-[1100px] flex-col bg-bg">
      {/* ───────── Header ───────── */}
      <header className="flex h-[52px] shrink-0 items-center gap-2 border-b border-line bg-surface px-3">
        <Logo sub={null} />
        <Divider />
        <div className="flex items-center gap-2">
          <span className="text-title text-[15px]">Lightrails</span>
          <Tag tone="outline">EXP—01</Tag>
        </div>
        <span className="mono-label ml-2 hidden xl:inline">
          Card {pad(active + 1)} · {templateLabel(card.template)}
        </span>
        <span className="flex-1" />
        <Button variant="ghost" icon="undo" aria-label="Undo (Ctrl Z)" title="Undo · Ctrl Z" onClick={undo} disabled={!canUndo} />
        <Button variant="ghost" icon="redo" aria-label="Redo (Ctrl Shift Z)" title="Redo · Ctrl Shift Z" onClick={redo} disabled={!canRedo} />
        <Button
          variant="ghost"
          icon="reset"
          aria-label="Reset all parameters"
          title="Reset all"
          onClick={() => set((d) => ({ ...d, params: defaultParams }))}
        />
        <Button variant="ghost" icon="more" aria-label="More" />
        <Divider />
        <Button variant="ghost" icon="map">
          Roadmap
        </Button>
        <Button variant="primary" icon="download" onClick={() => setExporting(true)}>
          Export
        </Button>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* ───────── Left: Looks ───────── */}
        {ui && (
          <aside className="flex w-[280px] shrink-0 flex-col border-r border-line bg-surface">
            <PanelHeader title="Looks" code="§A" />
            <div className="min-h-0 flex-1 overflow-y-auto">
              <Section
                title="My presets"
                index={pad(presets.length)}
                right={
                  <Button
                    size="sm"
                    icon="save"
                    onClick={() => savePresets([...presets, { name: `Preset ${pad(presets.length + 1)}`, params: p }])}
                  >
                    Save
                  </Button>
                }
              >
                {presets.length === 0 ? (
                  <div className="bg-hatch flex h-14 items-center justify-center border border-line">
                    <span className="bg-surface px-1.5 py-[2px] font-mono text-[10px] tracking-label text-muted uppercase">
                      No presets — save current
                    </span>
                  </div>
                ) : (
                  <ul className="flex flex-col">
                    {presets.map((pr, i) => (
                      <li key={i} className="group flex h-8 items-center gap-2 border-b border-line last:border-b-0">
                        <button
                          type="button"
                          onClick={() => set((d) => ({ ...d, params: pr.params }))}
                          className="flex h-full flex-1 items-center gap-2.5 text-left text-[13px] hover:text-ink"
                        >
                          <span
                            className="h-3.5 w-3.5 border border-ink/20"
                            style={{
                              background: `linear-gradient(135deg, ${themeById(pr.params.theme).bg} 50%, ${themeById(pr.params.theme).line} 50%)`,
                            }}
                          />
                          <span className="flex-1">{pr.name}</span>
                          <span className="mono-label">{railModes.find((m) => m.value === pr.params.mode)?.label}</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${pr.name}`}
                          onClick={() => savePresets(presets.filter((_, j) => j !== i))}
                          className="flex h-6 w-6 items-center justify-center text-muted opacity-0 group-hover:opacity-100 hover:text-ink focus:opacity-100"
                        >
                          <Icon name="x" size={13} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>

              <Section title="Theme presets" index="08" right={<Meta>{theme.name}</Meta>}>
                <div className="grid grid-cols-4 gap-2 pt-1">
                  {themes.map((t) => {
                    const sel = t.id === p.theme;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        title={t.name}
                        aria-label={`Theme ${t.name}`}
                        aria-pressed={sel}
                        onClick={() => setParam("theme", t.id)}
                        className={cn(
                          "relative aspect-square border p-[3px] transition-colors",
                          sel ? "border-ink" : "border-line hover:border-muted",
                        )}
                      >
                        <span
                          className="block h-full w-full"
                          style={{
                            background: `linear-gradient(135deg, ${t.bg} 0 55%, ${t.line} 55% 78%, ${t.core} 78%)`,
                          }}
                        />
                        {sel && <span className="absolute -top-[3px] -right-[3px] h-[5px] w-[5px] bg-accent" />}
                      </button>
                    );
                  })}
                </div>
              </Section>

              <Section title="Templates" index="09" right={<Meta>{templateLabel(card.template)}</Meta>}>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {templates.map((t) => {
                    const sel = t.id === card.template;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={sel}
                        onClick={() => setCard({ template: t.id })}
                        className="group flex flex-col gap-1 text-left"
                      >
                        <span
                          className={cn(
                            "relative block aspect-[4/5] border transition-colors",
                            sel ? "border-ink" : "border-line group-hover:border-muted",
                          )}
                        >
                          <TemplateThumb id={t.id} />
                          {sel && <span className="absolute -top-[3px] -right-[3px] h-[5px] w-[5px] bg-accent" />}
                        </span>
                        <span className={cn("mono-label truncate", sel && "text-ink")}>{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </Section>

              <div className="flex items-center justify-between px-4 py-3">
                <Meta>Layouts 20+ · 09 shown</Meta>
                <Meta>§A.3</Meta>
              </div>
            </div>
          </aside>
        )}

        {/* ───────── Centre: stage ───────── */}
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-10 shrink-0 items-center gap-3 border-b border-line bg-surface/60 px-4">
            <Tag tone="ink">{modeLabel}</Tag>
            <Meta>Fig. 02 — Live preview</Meta>
            <span className="flex-1" />
            <Meta>4:5 · {OUT_W} × {OUT_H}</Meta>
            <Meta className="text-ink">Fit</Meta>
          </div>

          <div className="bg-dots relative min-h-0 flex-1 bg-canvas-wrap">
            <div className="absolute inset-0 px-14 pt-12 pb-12" style={{ containerType: "size" }}>
              <div className="flex h-full w-full items-center justify-center">
                <div className="relative" style={{ width: "min(100cqw, calc(100cqh * 0.8))", aspectRatio: "4 / 5" }}>
                  {/* rulers */}
                  <div className="absolute right-0 bottom-[calc(100%+6px)] left-0 overflow-hidden">
                    <Ruler length={1200} />
                  </div>
                  <div className="absolute top-0 right-[calc(100%+6px)] bottom-0 overflow-hidden">
                    <Ruler orientation="y" length={1400} />
                  </div>

                  <div
                    className="crosshair absolute inset-0 border border-ink/30"
                    style={{ containerType: "inline-size" }}
                    onMouseMove={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      setCoords({
                        x: Math.round(((e.clientX - r.left) / r.width) * OUT_W),
                        y: Math.round(((e.clientY - r.top) / r.height) * OUT_H),
                      });
                    }}
                    onMouseLeave={() => setCoords(null)}
                  >
                    <div className="absolute inset-0 overflow-hidden">
                      <ArtCanvas draw={drawLive} playing={playing} label={`${modeLabel} — card ${active + 1}`} />
                      <CardOverlay
                        template={card.template}
                        title={card.title}
                        theme={theme}
                        editable
                        onTitle={(title) => title !== card.title && setCard({ title })}
                        index={active}
                        total={doc.cards.length}
                      />
                    </div>
                  </div>

                  {/* meta under canvas */}
                  <div className="absolute top-[calc(100%+8px)] right-0 left-0 flex justify-between">
                    <Meta className={coords ? "text-ink" : undefined}>
                      X {pad(coords?.x ?? 0, 4)} · Y {pad(coords?.y ?? 0, 4)}
                    </Meta>
                    <Meta>Click title to edit</Meta>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {allCards && (
            <div className="flex h-[148px] shrink-0 items-stretch gap-3 overflow-x-auto border-t border-line bg-surface px-4 py-3">
              {doc.cards.map((c, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActive(i)}
                  aria-pressed={i === active}
                  className="group flex shrink-0 flex-col gap-1"
                >
                  <span
                    className={cn(
                      "relative block aspect-[4/5] h-[102px] overflow-hidden border",
                      i === active ? "border-accent" : "border-line group-hover:border-ink",
                    )}
                    style={{ containerType: "inline-size" }}
                  >
                    <LightrailsArt params={p} animated={false} />
                    <CardOverlay template={c.template} title={c.title} theme={theme} index={i} total={doc.cards.length} />
                  </span>
                  <span className={cn("mono-label text-left", i === active && "text-ink")}>
                    {pad(i + 1)} · {templateLabel(c.template)}
                  </span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  set((d) => ({ ...d, cards: [...d.cards, { template: "social", title: "New card" }] }));
                  setActive(doc.cards.length);
                }}
                className="bg-hatch flex aspect-[4/5] h-[102px] shrink-0 flex-col items-center justify-center gap-1 border border-dashed border-muted text-muted hover:border-ink hover:text-ink"
              >
                <Icon name="plus" size={16} />
                <span className="mono-label">Add card</span>
              </button>
            </div>
          )}

          {/* bottom bar */}
          <div className="flex h-12 shrink-0 items-center gap-2 border-t border-line bg-surface px-3">
            <Select<string>
              value={String(active)}
              onChange={(v) => setActive(Number(v))}
              className="w-[220px]"
              options={doc.cards.map((c, i) => ({
                value: String(i),
                label: `Card ${pad(i + 1)} · ${templateLabel(c.template)}`,
              }))}
            />
            <Button icon="layers" active={allCards} onClick={() => setAllCards((v) => !v)}>
              All cards
              <span className="font-mono text-[10px] tracking-label text-muted">{pad(doc.cards.length)}</span>
            </Button>
            <Divider />
            <Button
              variant="ghost"
              icon={playing ? "pause" : "play"}
              aria-label={playing ? "Pause" : "Play"}
              onClick={() => setPlaying((v) => !v)}
            />
            <Meta className="w-14">{playing ? "Playing" : "Paused"}</Meta>
            <span className="flex-1" />
            <Meta>Interface</Meta>
            <Toggle on={ui} onChange={setUi} label="Show interface panels" />
          </div>
        </main>

        {/* ───────── Right: Rails ───────── */}
        {ui && (
          <aside className="flex w-[320px] shrink-0 flex-col border-l border-line bg-surface">
            <PanelHeader
              title="Rails"
              code="§B"
              right={
                <span className="flex items-center gap-1.5">
                  <Pip />
                  <Meta className="text-ink">Live</Meta>
                </span>
              }
            />
            <div className="min-h-0 flex-1 overflow-y-auto">
              <Section title="Shape" index="B.1">
                <Select<RailMode>
                  value={p.mode}
                  onChange={(v) => setParam("mode", v)}
                  label="Motion"
                  className="mb-2"
                  options={railModes.map((m) => ({ value: m.value, label: m.label }))}
                  footer={
                    <div className="mt-1 border-t border-line px-2.5 pt-2 pb-1.5">
                      <span className="mono-label">+ 36 modes in build</span>
                    </div>
                  }
                />
                <SliderRow label="Base width" value={p.baseWidth} min={20} max={300} onChange={(v) => setParam("baseWidth", v)} unit="%" />
                <SliderRow label="Flare span" value={p.flareSpan} min={0} max={100} onChange={(v) => setParam("flareSpan", v)} unit="%" />
                <SliderRow label="Flare curve" value={p.flareCurve} min={-100} max={100} onChange={(v) => setParam("flareCurve", v)} />
              </Section>

              <Section title="Lines" index="B.2">
                <SliderRow label="Count" value={p.count} min={4} max={120} onChange={(v) => setParam("count", v)} />
                <SliderRow label="Core heat" value={p.coreHeat} onChange={(v) => setParam("coreHeat", v)} unit="%" />
                <SliderRow
                  label="Stroke width"
                  value={p.strokeWidth}
                  min={0.2}
                  max={4}
                  step={0.1}
                  onChange={(v) => setParam("strokeWidth", v)}
                  format={(v) => v.toFixed(1)}
                  unit="px"
                />
                <SliderRow label="Outer edge" value={p.outerEdge} onChange={(v) => setParam("outerEdge", v)} unit="%" />
                <ToggleRow label="Centre seam" on={p.centreSeam} onChange={(v) => setParam("centreSeam", v)} />
              </Section>

              <Section title="Gradient run" index="B.3">
                <SliderRow label="Speed" value={p.speed} min={0} max={300} onChange={(v) => setParam("speed", v)} unit="%" />
                <SliderRow label="Stretch" value={p.stretch} min={2} max={50} onChange={(v) => setParam("stretch", v)} unit="%" />
                <SliderRow label="Spread" value={p.spread} min={1} max={6} onChange={(v) => setParam("spread", v)} unit="×" />
                <SliderRow label="Jitter" value={p.jitter} onChange={(v) => setParam("jitter", v)} unit="%" />
              </Section>

              <Section title="Timing" index="B.4">
                <SliderRow
                  label="Period"
                  value={p.period}
                  min={0.5}
                  max={12}
                  step={0.5}
                  onChange={(v) => setParam("period", v)}
                  format={(v) => v.toFixed(1)}
                  unit="s"
                />
                <SliderRow label="Lifetime" value={p.lifetime} onChange={(v) => setParam("lifetime", v)} unit="%" />
                <div className="flex h-8 items-center gap-3">
                  <span className="mono-label w-[92px] shrink-0">Easing</span>
                  <Segmented<Easing>
                    full
                    mono
                    size="sm"
                    value={p.easing}
                    onChange={(v) => setParam("easing", v)}
                    options={[
                      { value: "linear", label: "Linear" },
                      { value: "ease", label: "Ease" },
                      { value: "steps", label: "Steps" },
                    ]}
                  />
                </div>
              </Section>

              <Section title="Look" index="B.5">
                <SliderRow label="Grain" value={p.grain} onChange={(v) => setParam("grain", v)} unit="%" />
                <SliderRow label="Blur" value={p.blur} onChange={(v) => setParam("blur", v)} unit="%" />
                <SliderRow label="Glow" value={p.glow} onChange={(v) => setParam("glow", v)} unit="%" />
              </Section>

              <div className="flex items-center justify-between px-4 py-3">
                <Meta>History {pad(steps)}</Meta>
                <Meta>Autosave off</Meta>
              </div>
            </div>
          </aside>
        )}
      </div>

      <ExportDialog open={exporting} onClose={() => setExporting(false)} tool={{ name: "Lightrails", code: "EXP—01" }} base={{ w: OUT_W, h: OUT_H }} draw={drawExport} hasOverlay loop={loopLen} defaultName={`lightrails-card-${pad(active + 1)}`} />

      <StatusBar
        state={playing ? "Running" : "Paused"}
        items={[
          <span key="q">4K · 30FPS · {OUT_W}×{OUT_H}</span>,
          <span key="m">Mode {modeLabel}</span>,
          <span key="c">
            Card {pad(active + 1)}/{pad(doc.cards.length)}
          </span>,
        ]}
        right={[
          <span key="xy">
            X {pad(coords?.x ?? 0, 4)} · Y {pad(coords?.y ?? 0, 4)}
          </span>,
          <span key="h">History {pad(steps)}</span>,
        ]}
      />
    </div>
  );
}
