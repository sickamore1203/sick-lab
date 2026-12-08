"use client";

import { useState, type ReactNode } from "react";
import { cn, pad } from "@/lib/cn";
import { tools } from "@/lib/tools";
import { Button } from "@/components/ui/Button";
import { Icon, iconNames } from "@/components/ui/Icon";
import {
  Input,
  Meta,
  NavItem,
  Pip,
  Ruler,
  Section,
  SectionHeader,
  Segmented,
  Select,
  SliderRow,
  Tag,
  Toggle,
  ToggleRow,
} from "@/components/ui/primitives";
import { FlowNode, LetterTile, Logo, StatusBar, ToolCard } from "@/components/ui/lab";

const tokenGroups: { name: string; tokens: [string, string][] }[] = [
  {
    name: "Surfaces",
    tokens: [
      ["--bg", "#EDEDE8"],
      ["--surface", "#F8F8F4"],
      ["--subtle", "#E4E4DE"],
      ["--border", "#D3D3CC"],
      ["--canvas-wrap", "#E2E2DC"],
    ],
  },
  {
    name: "Text",
    tokens: [
      ["--ink", "#0B0B0C"],
      ["--muted", "#76767A"],
      ["--on-ink", "#F8F8F4"],
    ],
  },
  {
    name: "Brand / art",
    tokens: [
      ["--accent", "#FF4A1C"],
      ["--blue", "#2F4BFF"],
      ["--blue-soft", "#B9CCFF"],
      ["--navy", "#05051A"],
      ["--pink", "#F4C4E8"],
    ],
  },
  {
    name: "Grid",
    tokens: [
      ["--grid", "ink / 5.5%"],
      ["--grid-strong", "ink / 12%"],
    ],
  },
  {
    name: "Flow",
    tokens: [
      ["--flow-screen", "#E3E7FF"],
      ["--flow-action", "#F8F8F4"],
      ["--flow-decision", "#F3EEDA"],
      ["--flow-outcome", "#E1F1E6"],
    ],
  },
];

function Block({ no, title, children, note }: { no: string; title: string; children: ReactNode; note?: string }) {
  return (
    <section className="crosshair crosshair-muted border border-line bg-surface">
      <div className="flex h-11 items-center gap-3 border-b border-line px-5">
        <span className="font-mono text-[11px] tracking-label text-muted">{no}</span>
        <h2 className="text-title text-[16px]">{title}</h2>
        <span className="flex-1" />
        {note && <Meta>{note}</Meta>}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Spec({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Meta>{label}</Meta>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}

const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".split("");

export function Styleguide() {
  const [seg, setSeg] = useState("video");
  const [cat, setCat] = useState("all");
  const [slider, setSlider] = useState(64);
  const [slider2, setSlider2] = useState(12);
  const [tog, setTog] = useState(true);
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState("recent");
  const [fav, setFav] = useState(true);
  const [glyph, setGlyph] = useState("H");
  const [text, setText] = useState("");

  return (
    <div className="bg-grid min-h-full">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-line bg-surface px-6">
        <Logo />
        <span className="h-5 w-px bg-line" />
        <span className="font-mono text-[11px] tracking-label uppercase">Styleguide</span>
        <span className="flex-1" />
        <Meta>Light only · radius 0 · no shadow</Meta>
        <Button href="/" variant="secondary" size="sm" icon="grid">
          Dashboard
        </Button>
        <Button href="/lightrails" variant="primary" size="sm" icon="zap">
          Lightrails
        </Button>
      </header>

      <div className="mx-auto flex max-w-[1240px] flex-col gap-8 px-6 py-10">
        <div className="flex items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2">
              <Pip />
              <Meta className="text-ink">Fig. 00 — Design system</Meta>
            </div>
            <h1 className="text-display mt-4 text-[56px]">Sick Lab Styleguide</h1>
            <p className="mt-3 max-w-[560px] text-muted">
              Tokens, lab patterns and components. Hairlines instead of shadows, squares instead of circles, mono
              uppercase for every label. Orange is a signal — use it sparingly.
            </p>
          </div>
          <Meta>Build 2026.12 · §3–5</Meta>
        </div>

        {/* 01 tokens */}
        <Block no="01" title="Colour tokens" note="§3">
          <div className="flex flex-col gap-6">
            {tokenGroups.map((g) => (
              <div key={g.name} className="flex flex-col gap-2">
                <Meta>{g.name}</Meta>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  {g.tokens.map(([name, val]) => (
                    <div key={name} className="flex flex-col border border-line">
                      <div className="h-16 border-b border-line" style={{ background: `var(${name})` }} />
                      <div className="flex items-center justify-between px-2.5 py-2">
                        <span className="font-mono text-[11px]">{name}</span>
                        <Meta>{val}</Meta>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Block>

        {/* 02 type */}
        <Block no="02" title="Typography" note="Geist · Geist Mono">
          <div className="flex flex-col divide-y divide-line">
            {[
              ["Display · Geist Medium 56 / −4%", <span key="d" className="text-display text-[56px]">Explore tools</span>],
              ["Title · Geist Medium 17 / −2%", <span key="t" className="text-title text-[17px]">Logo Grid Motion</span>],
              [
                "Body · Geist Regular 14",
                <span key="b" className="text-[14px]">
                  Turn SVG, a letter or a sketch into a puffy 3D fabric object.
                </span>,
              ],
              ["Label · Geist Mono 10 upper / +4%", <span key="l" className="mono-label">Stroke width · Gradient run · EXP—01</span>],
              [
                "Value · Mono on ink",
                <span key="v" className="bg-ink px-1.5 py-[3px] font-mono text-[10px] tracking-label text-on-ink">
                  2160 × 3648
                </span>,
              ],
            ].map(([k, v], i) => (
              <div key={i} className="flex items-center gap-6 py-4">
                <span className="mono-label w-[220px] shrink-0">{k}</span>
                {v}
              </div>
            ))}
          </div>
        </Block>

        {/* 03 patterns */}
        <Block no="03" title="Grid line & pattern" note="§4">
          <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
            {[
              [".bg-grid", "bg-grid", "40 / 200"],
              [".bg-grid-fine", "bg-grid-fine", "8 / 40 / 200"],
              [".bg-dots", "bg-dots", "1px · 16"],
              [".bg-hatch", "bg-hatch", "45° · 6"],
            ].map(([name, cls, meta]) => (
              <div key={name} className="flex flex-col gap-2">
                <div className={cn("h-36 border border-line bg-surface", cls)} />
                <div className="flex justify-between">
                  <span className="font-mono text-[11px]">{name}</span>
                  <Meta>{meta}</Meta>
                </div>
              </div>
            ))}
            <div className="flex flex-col gap-2">
              <div className="flex h-36 items-center justify-center border border-line bg-surface">
                <div className="crosshair h-16 w-24 border border-line bg-bg" />
              </div>
              <div className="flex justify-between">
                <span className="font-mono text-[11px]">.crosshair</span>
                <Meta>9×9 · −4px</Meta>
              </div>
            </div>
            <div className="col-span-2 flex flex-col gap-2 lg:col-span-3">
              <div className="flex h-36 border border-line bg-surface">
                <Ruler orientation="y" length={200} className="border-r border-line" />
                <div className="flex flex-1 flex-col">
                  <Ruler length={1200} className="border-b border-line" />
                  <div className="bg-dots flex flex-1 items-center justify-center gap-3">
                    {["EXP—01", "BUILD 2026.12", "X 0420 · Y 0210", "FIG. 03", "06 TOOLS"].map((m) => (
                      <Meta key={m} className="border border-line bg-surface px-1.5 py-[2px] text-ink">
                        {m}
                      </Meta>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex justify-between">
                <span className="font-mono text-[11px]">&lt;Ruler /&gt; · meta labels</span>
                <Meta>tick 10 · long 50 · number 100</Meta>
              </div>
            </div>
          </div>
          <div className="mt-6 border border-line">
            <StatusBar items={["4K", "30FPS", "2160×3648"]} right={["X 0420 · Y 0210"]} />
          </div>
        </Block>

        {/* 04 icons */}
        <Block no="04" title="Icon" note={`${iconNames.length} · 16px · stroke 2 · square caps`}>
          <div className="grid grid-cols-4 gap-px border border-line bg-line sm:grid-cols-6 lg:grid-cols-9">
            {iconNames.map((n) => (
              <div key={n} className="flex h-20 flex-col items-center justify-center gap-2 bg-surface">
                <Icon name={n} />
                <Meta>{n}</Meta>
              </div>
            ))}
          </div>
        </Block>

        {/* 05 buttons */}
        <Block no="05" title="Button" note="primary · secondary · ghost">
          <div className="grid gap-6 md:grid-cols-3">
            {(["primary", "secondary", "ghost"] as const).map((v) => (
              <Spec key={v} label={v}>
                <Button variant={v} icon="download">
                  Export
                </Button>
                <Button variant={v} icon="download" showIcon={false}>
                  Export
                </Button>
                <Button variant={v} icon="star" aria-label="Star" />
                <Button variant={v} size="sm" icon="plus">
                  Small
                </Button>
                <Button variant={v} icon="lock" disabled>
                  Disabled
                </Button>
              </Spec>
            ))}
          </div>
        </Block>

        {/* 06 nav / tag / tabs */}
        <div className="grid gap-8 lg:grid-cols-2">
          <Block no="06" title="NavItem">
            <div className="flex w-[260px] flex-col gap-0.5">
              <NavItem label="Dashboard" icon="grid" active />
              <NavItem label="My favourites" icon="heart" count={2} />
              <NavItem label="All tools" icon="folder" count={6} />
              <NavItem label="Brand guidelines" icon="book" badge="Soon" disabled showCount={false} />
              <NavItem label="Motion" swatch="var(--blue)" count={3} />
            </div>
          </Block>
          <Block no="07" title="Tag · Tab / Segmented">
            <div className="flex flex-col gap-6">
              <Spec label="Tag">
                <Tag>Motion</Tag>
                <Tag tone="outline">Soon</Tag>
                <Tag tone="ink">Perspective fan</Tag>
                <Tag tone="accent">Beta</Tag>
              </Spec>
              <Spec label="Segmented">
                <Segmented
                  value={cat}
                  onChange={setCat}
                  options={[
                    { value: "all", label: "All", count: 6 },
                    { value: "motion", label: "Motion", count: 3 },
                    { value: "grids", label: "Grids", count: 2 },
                  ]}
                />
              </Spec>
              <Spec label="Tabs (mono, full)">
                <Segmented
                  full
                  mono
                  value={seg}
                  onChange={setSeg}
                  options={["image", "video", "sequence", "gif", "settings"].map((v) => ({ value: v, label: v }))}
                />
              </Spec>
            </div>
          </Block>
        </div>

        {/* 08 controls */}
        <div className="grid gap-8 lg:grid-cols-2">
          <Block no="08" title="SliderRow · Toggle">
            <div className="flex w-full max-w-[320px] flex-col gap-1">
              <SliderRow label="Core heat" value={slider} onChange={setSlider} unit="%" />
              <SliderRow label="Count" value={slider2} min={4} max={120} onChange={setSlider2} />
              <ToggleRow label="Centre seam" on={tog} onChange={setTog} />
              <div className="mt-3 flex items-center gap-3">
                <Toggle on />
                <Meta>On</Meta>
                <Toggle on={false} />
                <Meta>Off</Meta>
                <Toggle on disabled />
                <Meta>Disabled</Meta>
              </div>
            </div>
          </Block>
          <Block no="09" title="SectionHeader · Input · Select">
            <div className="flex max-w-[320px] flex-col gap-4">
              <div className="border border-line">
                <Section title="Gradient run" index="B.3">
                  <SliderRow label="Speed" value={slider} onChange={setSlider} unit="%" />
                </Section>
                <div className="px-4">
                  <SectionHeader title="Timing" index="B.4" open={open} onToggle={() => setOpen(!open)} />
                  {open && (
                    <div className="pb-3">
                      <SliderRow label="Period" value={slider2} min={4} max={120} onChange={setSlider2} unit="s" />
                    </div>
                  )}
                </div>
              </div>
              <Input icon="search" placeholder="Search tools" kbd="Ctrl K" value={text} onChange={setText} />
              <Input placeholder="Type one letter to inflate" />
              <Select
                value={sel}
                onChange={setSel}
                options={[
                  { value: "recent", label: "Recently used" },
                  { value: "name", label: "Name A–Z" },
                  { value: "opens", label: "Most opened" },
                ]}
              />
            </div>
          </Block>
        </div>

        {/* 10 tool card */}
        <Block no="10" title="ToolCard" note="grid · list">
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {tools.slice(0, 3).map((t, i) => (
              <ToolCard key={t.id} tool={t} favourite={i === 0 ? fav : false} onFavourite={() => setFav(!fav)} />
            ))}
          </div>
          <div className="mt-6 border border-line">
            {tools.slice(3).map((t) => (
              <ToolCard key={t.id} tool={t} view="list" favourite={false} onFavourite={() => {}} />
            ))}
          </div>
        </Block>

        {/* 11 letter tile */}
        <Block no="11" title="LetterTile" note={`selected ${glyph}`}>
          <div className="grid grid-cols-6 gap-2 sm:grid-cols-9 lg:grid-cols-12">
            {glyphs.map((g, i) => (
              <LetterTile key={g} glyph={g} index={i + 1} selected={g === glyph} onClick={() => setGlyph(g)} />
            ))}
          </div>
        </Block>

        {/* 12 flow */}
        <Block no="12" title="FlowNode" note="screen · action · decision · outcome">
          <div className="bg-dots flex flex-wrap items-center gap-3 border border-line p-6">
            <FlowNode type="screen" kind="Screen 01" title="Dashboard" subtitle="Pick a tool" />
            <Icon name="chevron-right" className="text-muted" />
            <FlowNode type="action" kind="Action" title="Customise" subtitle="Templates, sliders, timing" />
            <Icon name="chevron-right" className="text-muted" />
            <FlowNode type="decision" kind="Decision" title="Which format?" subtitle="Image / Video / GIF / SVG / GLB" />
            <Icon name="chevron-right" className="text-muted" />
            <FlowNode type="outcome" kind="Outcome" title="Download file" subtitle="4K · no mark · no limit" />
          </div>
        </Block>

        <div className="flex justify-between py-4">
          <Meta>Sick Lab · Styleguide · {pad(12)} sections</Meta>
          <Meta>End of document</Meta>
        </div>
      </div>
    </div>
  );
}
