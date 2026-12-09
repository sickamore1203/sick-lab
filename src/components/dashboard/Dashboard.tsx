"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { categories, seedUsage, tools, type Category, type ToolId } from "@/lib/tools";
import { cn, pad } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import { Input, Kbd, Meta, NavItem, Pip, Ruler, Segmented, Select } from "@/components/ui/primitives";
import { Logo, StatusBar, ToolCard } from "@/components/ui/lab";

type Sort = "recent" | "name" | "opens";
type View = "grid" | "list";
type Scope = "all" | "favourites";
type Usage = Record<ToolId, { opens: number; last: number }>;

const FAV_KEY = "sicklab.favourites";
const USAGE_KEY = "sicklab.usage";
/** The sidebar changelog ("Lab log") is hidden for now; flip to bring it back. */
const SHOW_CHANGELOG = false;

const countFor = (c: Category) => tools.filter((t) => t.categories.includes(c)).length;

export function Dashboard() {
  const [category, setCategory] = useState<"all" | Category>("all");
  const [scope, setScope] = useState<Scope>("all");
  const [sort, setSort] = useState<Sort>("recent");
  const [view, setView] = useState<View>("grid");
  const [query, setQuery] = useState("");
  const [favs, setFavs] = useState<ToolId[]>(["lightrails", "inflate"]);
  const [usage, setUsage] = useState<Usage>(seedUsage);
  const searchRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [xy, setXy] = useState({ x: 0, y: 0 });

  // hydrate persisted state after mount (SSR-safe)
  useEffect(() => {
    try {
      const f = localStorage.getItem(FAV_KEY);
      const u = localStorage.getItem(USAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of persisted state
      if (f) setFavs((JSON.parse(f) as ToolId[]).filter((id) => tools.some((t) => t.id === id)));
      if (u) setUsage({ ...seedUsage, ...JSON.parse(u) });
    } catch {}
  }, []);

  // Ctrl/⌘ K → search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
      if (e.key === "Escape" && document.activeElement === searchRef.current) {
        setQuery("");
        searchRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleFav = (id: ToolId) => {
    setFavs((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem(FAV_KEY, JSON.stringify(next));
      return next;
    });
  };

  const recordOpen = (id: ToolId) => {
    const top = Math.max(...Object.values(usage).map((u) => u.last));
    const next = { ...usage, [id]: { opens: usage[id].opens + 1, last: top + 1 } };
    setUsage(next);
    localStorage.setItem(USAGE_KEY, JSON.stringify(next));
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = tools.filter(
      (t) =>
        (scope === "all" || favs.includes(t.id)) &&
        (category === "all" || t.categories.includes(category)) &&
        (!q || `${t.name} ${t.description} ${t.tag} ${t.code}`.toLowerCase().includes(q)),
    );
    return [...list].sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : sort === "opens"
          ? usage[b.id].opens - usage[a.id].opens
          : usage[b.id].last - usage[a.id].last,
    );
  }, [query, scope, favs, category, sort, usage]);

  const pageTitle = scope === "favourites" ? "My favourites" : category === "all" ? "Dashboard" : categories.find((c) => c.value === category)!.label;

  return (
    <div className="bg-grid flex h-full flex-col">
      <div className="flex min-h-0 flex-1 gap-3 p-3">
        {/* ───────── Sidebar ───────── */}
        <aside className="crosshair crosshair-muted hidden w-[280px] shrink-0 flex-col border border-line bg-surface md:flex">
          <div className="flex h-14 items-center justify-between border-b border-line px-4">
            <Logo />
            <Meta>v0.1</Meta>
          </div>

          <nav className="flex flex-col gap-0.5 p-2" aria-label="Main">
            <div className="flex items-center justify-between px-2.5 pt-2 pb-1.5">
              <Meta>Index</Meta>
              <Meta>§01</Meta>
            </div>
            <NavItem
              label="Dashboard"
              icon="grid"
              active={scope === "all" && category === "all"}
              onClick={() => {
                setScope("all");
                setCategory("all");
              }}
            />
            <NavItem
              label="My favourites"
              icon="heart"
              count={favs.length}
              active={scope === "favourites"}
              onClick={() => {
                setScope("favourites");
                setCategory("all");
              }}
            />
            <NavItem
              label="All tools"
              icon="folder"
              count={tools.length}
              onClick={() => {
                setScope("all");
                setCategory("all");
                setQuery("");
              }}
            />
            <NavItem label="Stealth Support Toolkit" icon="book" showCount={false} onClick={() => router.push("/toolkit")} />
            <NavItem label="Grid explorer" icon="hash" badge="Soon" showCount={false} disabled />
          </nav>

          <div className="flex flex-col gap-0.5 border-t border-line p-2">
            <div className="flex items-center justify-between px-2.5 pt-2 pb-1.5">
              <Meta>Collections</Meta>
              <Meta>§02</Meta>
            </div>
            {categories.map((c) => (
              <NavItem
                key={c.value}
                label={c.label}
                swatch={c.swatch}
                count={countFor(c.value)}
                active={scope === "all" && category === c.value}
                onClick={() => {
                  setScope("all");
                  setCategory(c.value);
                }}
              />
            ))}
          </div>

          <div className="flex-1" />

          {/* Lab log — hidden for now (SHOW_CHANGELOG) */}
          {SHOW_CHANGELOG && <div className="m-3 border border-line">
            <div className="flex h-8 items-center justify-between border-b border-line px-3">
              <Meta className="text-ink">Lab log</Meta>
              <Meta>2026.12</Meta>
            </div>
            <ul className="flex flex-col">
              {[
                ["12.08", "Ad Banner Creator joins the lab"],
                ["12.08", "Seven instruments online"],
                ["12.08", "Source: SVG · CSS · GLB"],
              ].map(([d, t], i) => (
                <li key={i} className="flex items-baseline gap-3 border-b border-line px-3 py-2 last:border-b-0">
                  <span className="font-mono text-[10px] tracking-label text-muted">{d}</span>
                  <span className="text-[12px] leading-snug">{t}</span>
                </li>
              ))}
            </ul>
          </div>}
          <div className="flex items-center justify-between border-t border-line px-4 py-2.5">
            <Meta>Build 2026.12</Meta>
            <Meta>{pad(tools.length)} Tools</Meta>
          </div>
        </aside>

        {/* ───────── Main panel ───────── */}
        <main className="crosshair crosshair-muted flex min-w-0 flex-1 flex-col border border-line bg-surface">
          {/* top bar */}
          <header className="flex h-14 shrink-0 items-center gap-4 border-b border-line px-5">
            <div className="flex min-w-0 items-center gap-2 font-mono text-[11px] tracking-label uppercase">
              <span className="text-muted">Sick Lab</span>
              <span className="text-line">/</span>
              <span className="truncate text-ink">{pageTitle}</span>
            </div>
            <div className="flex-1" />
            <Input
              icon="search"
              placeholder="Search tools"
              value={query}
              onChange={setQuery}
              kbd="Ctrl K"
              inputRef={searchRef}
              className="w-[300px] max-w-[40vw]"
            />
            <Button variant="ghost" icon="star">
              Rate
            </Button>
          </header>
          <Ruler className="border-b border-line" length={3000} />

          <div className="min-h-0 flex-1 overflow-auto">
            {/* hero */}
            <section
              className="bg-dots relative border-b border-line px-8 pt-10 pb-8"
              onMouseMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setXy({ x: Math.round(e.clientX - r.left), y: Math.round(e.clientY - r.top) });
              }}
            >
              <div className="flex flex-wrap items-end justify-between gap-8">
                <div className="max-w-[560px]">
                  <div className="flex items-center gap-2">
                    <Pip />
                    <Meta className="text-ink">Fig. 01 — Index of experiments</Meta>
                  </div>
                  <h1 className="text-display mt-4 text-[56px]">Explore tools</h1>
                  <p className="mt-4 max-w-[460px] text-[14px] text-muted">
                    Instruments for light, line, form, layout and brand kits. Pick one, tune every parameter, export the
                    result.
                  </p>
                </div>
                <dl className="grid grid-cols-3 border border-line bg-surface">
                  {[
                    ["Tools", pad(tools.length)],
                    ["Live", pad(tools.filter((t) => t.live).length)],
                    ["Exports", pad(new Set(tools.flatMap((t) => t.exports)).size)],
                  ].map(([k, v], i) => (
                    <div key={k} className={cn("flex w-[104px] flex-col gap-3 px-3 py-2.5", i > 0 && "border-l border-line")}>
                      <dt className="mono-label">{k}</dt>
                      <dd className="text-[28px] leading-none font-medium tracking-[-0.04em] tabular-nums">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <Meta className="absolute top-3 right-4 tabular-nums">
                X {pad(xy.x, 4)} · Y {pad(xy.y, 4)}
              </Meta>
            </section>

            {/* controls */}
            <div className="flex flex-wrap items-center gap-3 border-b border-line px-8 py-4">
              <Segmented
                ariaLabel="Category"
                value={category}
                onChange={(v) => {
                  setCategory(v);
                  setScope("all");
                }}
                options={[
                  { value: "all", label: "All", count: tools.length },
                  ...categories.map((c) => ({ value: c.value, label: c.label, count: countFor(c.value) })),
                ]}
              />
              <div className="flex-1" />
              <Meta>Sort</Meta>
              <Select<Sort>
                value={sort}
                onChange={setSort}
                align="right"
                className="w-[176px]"
                options={[
                  { value: "recent", label: "Recently used" },
                  { value: "name", label: "Name A–Z" },
                  { value: "opens", label: "Most opened" },
                ]}
              />
              <Segmented<View>
                ariaLabel="View"
                value={view}
                onChange={setView}
                options={[
                  { value: "grid", icon: "grid", ariaLabel: "Grid view" },
                  { value: "list", icon: "list", ariaLabel: "List view" },
                ]}
                size="md"
              />
            </div>

            {/* results meta */}
            <div className="flex items-center justify-between px-8 pt-5 pb-3">
              <Meta>
                Showing {pad(visible.length)} / {pad(tools.length)}
                {query && <> · Query “{query}”</>}
              </Meta>
              <Meta>Fig. 02 — Instruments</Meta>
            </div>

            {visible.length === 0 ? (
              <div className="mx-8 mb-8 flex h-60 flex-col items-center justify-center gap-3 border border-line bg-hatch">
                <span className="bg-surface px-2 py-1 font-mono text-[11px] tracking-label uppercase">
                  No match — 00 / {pad(tools.length)}
                </span>
                <Button
                  size="sm"
                  onClick={() => {
                    setQuery("");
                    setScope("all");
                    setCategory("all");
                  }}
                >
                  Clear filters
                </Button>
              </div>
            ) : view === "grid" ? (
              <div className="grid grid-cols-1 gap-5 px-8 pb-10 sm:grid-cols-2 xl:grid-cols-3">
                {visible.map((t) => (
                  <ToolCard
                    key={t.id}
                    tool={t}
                    favourite={favs.includes(t.id)}
                    onFavourite={() => toggleFav(t.id)}
                    onOpen={() => recordOpen(t.id)}
                  />
                ))}
              </div>
            ) : (
              <div className="mx-8 mb-10 border border-line">
                {visible.map((t) => (
                  <ToolCard
                    key={t.id}
                    view="list"
                    tool={t}
                    favourite={favs.includes(t.id)}
                    onFavourite={() => toggleFav(t.id)}
                    onOpen={() => recordOpen(t.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      <StatusBar
        items={[<span key="t">{pad(tools.length)} Tools</span>, <span key="v">View {view}</span>, <span key="s">Sort {sort}</span>]}
        right={[
          <span key="k" className="flex items-center gap-1.5">
            <Kbd>Ctrl K</Kbd> Search
          </span>,
          <span key="b">Build 2026.12</span>,
        ]}
      />
    </div>
  );
}
