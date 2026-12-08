import { fonts } from "@/lib/export";

/* ═════════════════════════════ Catalog ═════════════════════════════ */

export type AdSize = { name: string; w: number; h: number };
export type AdPlatform = { id: string; name: string; sizes: AdSize[] };

export const adPlatforms: AdPlatform[] = [
  {
    id: "meta",
    name: "Facebook / Instagram",
    sizes: [
      { name: "Landscape feed", w: 1200, h: 628 },
      { name: "Square feed", w: 1080, h: 1080 },
      { name: "Portrait feed", w: 1080, h: 1350 },
      { name: "Story / Reels", w: 1080, h: 1920 },
      { name: "Page cover", w: 820, h: 312 },
    ],
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    sizes: [
      { name: "Single image", w: 1200, h: 627 },
      { name: "Square", w: 1200, h: 1200 },
      { name: "Vertical", w: 628, h: 1200 },
      { name: "Page cover", w: 1128, h: 191 },
    ],
  },
  {
    id: "x",
    name: "X",
    sizes: [
      { name: "Single image", w: 1600, h: 900 },
      { name: "Square", w: 1200, h: 1200 },
      { name: "Website card", w: 800, h: 418 },
      { name: "Header", w: 1500, h: 500 },
    ],
  },
  {
    id: "reddit",
    name: "Reddit",
    sizes: [
      { name: "Landscape feed", w: 1200, h: 628 },
      { name: "Square", w: 1080, h: 1080 },
      { name: "Vertical", w: 1080, h: 1350 },
      { name: "Wide banner", w: 1920, h: 384 },
    ],
  },
  {
    id: "youtube",
    name: "YouTube",
    sizes: [
      { name: "Thumbnail", w: 1280, h: 720 },
      { name: "Display ad", w: 1200, h: 628 },
      { name: "Channel art", w: 2560, h: 1440 },
    ],
  },
  {
    id: "tiktok",
    name: "TikTok / Shorts",
    sizes: [
      { name: "Vertical video", w: 1080, h: 1920 },
      { name: "Vertical cover", w: 1080, h: 1440 },
    ],
  },
  {
    id: "pinterest",
    name: "Pinterest",
    sizes: [
      { name: "Standard pin 2:3", w: 1000, h: 1500 },
      { name: "Square pin", w: 1080, h: 1080 },
    ],
  },
  {
    id: "gdn",
    name: "Google Display (IAB)",
    sizes: [
      { name: "Medium rectangle", w: 300, h: 250 },
      { name: "Large rectangle", w: 336, h: 280 },
      { name: "Leaderboard", w: 728, h: 90 },
      { name: "Billboard", w: 970, h: 250 },
      { name: "Half page", w: 300, h: 600 },
      { name: "Wide skyscraper", w: 160, h: 600 },
      { name: "Mobile banner", w: 320, h: 50 },
      { name: "Large mobile", w: 320, h: 100 },
      { name: "Banner", w: 468, h: 60 },
      { name: "Small square", w: 250, h: 250 },
    ],
  },
  {
    id: "web",
    name: "Web / Email / Dev",
    sizes: [
      { name: "OG image", w: 1200, h: 630 },
      { name: "Website hero", w: 1920, h: 600 },
      { name: "Email header", w: 600, h: 200 },
      { name: "GitHub social preview", w: 1280, h: 640 },
      { name: "Docs cover", w: 1600, h: 840 },
      { name: "Conference slide", w: 1920, h: 1080 },
    ],
  },
];

export type AdSizeRef = AdSize & { key: string; plat: string; platName: string };
export const adSizes: AdSizeRef[] = adPlatforms.flatMap((p) => p.sizes.map((s, i) => ({ ...s, key: `${p.id}:${i}`, plat: p.id, platName: p.name })));
export const findSize = (key: string) => adSizes.find((s) => s.key === key);

export type AdField = "eyebrow" | "title" | "subtitle" | "body" | "cta";
export const adFields: AdField[] = ["eyebrow", "title", "subtitle", "body", "cta"];

export type AdTopicId = "react" | "typescript" | "kubernetes" | "rust" | "postgres" | "ai" | "docker" | "webgpu";
export type AdTopic = { id: AdTopicId; name: string; tag: string; lang: string; tx: Record<AdField, string>; code: string[] };

/** Template copy — technology topics, no sales copy. */
export const adTopics: AdTopic[] = [
  {
    id: "react",
    name: "React",
    tag: "</>",
    lang: "tsx",
    tx: {
      eyebrow: "Frontend · React 19",
      title: "Server Components, streamed to the browser",
      subtitle: "Fetch data where it lives and ship less JavaScript.",
      body: "Async components, Suspense boundaries and Actions — one mental model from the database to the button.",
      cta: "Read the guide",
    },
    code: ["export default async function Page() {", "  const posts = await db.posts.list();", "  return (", "    <Suspense fallback={<Skeleton />}>", "      <Feed posts={posts} />", "    </Suspense>", "  );", "}"],
  },
  {
    id: "typescript",
    name: "TypeScript",
    tag: "TS",
    lang: "ts",
    tx: {
      eyebrow: "Language · TypeScript",
      title: "Types that scale with your codebase",
      subtitle: "Catch bugs at compile time and refactor without fear.",
      body: "Inference, generics and strict null checks keep a million-line codebase honest.",
      cta: "Explore the docs",
    },
    code: ["type Result<T, E = Error> =", "  | { ok: true; value: T }", "  | { ok: false; error: E };", "", "function parse(raw: string): Result<User> {", "  const data = JSON.parse(raw);", "  return { ok: true, value: data };", "}"],
  },
  {
    id: "kubernetes",
    name: "Kubernetes",
    tag: "K8s",
    lang: "yaml",
    tx: {
      eyebrow: "Infrastructure · Kubernetes",
      title: "From one container to a thousand pods",
      subtitle: "Declarative deploys, self-healing workloads, rolling updates.",
      body: "Describe the state you want in YAML and let the control loop keep the cluster there.",
      cta: "View the manifest",
    },
    code: ["apiVersion: apps/v1", "kind: Deployment", "metadata:", "  name: api", "spec:", "  replicas: 3", "  strategy:", "    type: RollingUpdate"],
  },
  {
    id: "rust",
    name: "Rust",
    tag: "RS",
    lang: "rs",
    tx: {
      eyebrow: "Systems · Rust",
      title: "Memory safety without a garbage collector",
      subtitle: "Fearless concurrency and zero-cost abstractions.",
      body: "The borrow checker turns whole classes of runtime bugs into compile errors.",
      cta: "Start the book",
    },
    code: ["fn main() {", "    let langs = vec![\"rust\", \"wasm\"];", "    let handles: Vec<_> = langs", "        .into_iter()", "        .map(|l| thread::spawn(move || build(l)))", "        .collect();", "    for h in handles { h.join().unwrap(); }", "}"],
  },
  {
    id: "postgres",
    name: "PostgreSQL",
    tag: "SQL",
    lang: "sql",
    tx: {
      eyebrow: "Data · PostgreSQL",
      title: "One database for rows, JSON and vectors",
      subtitle: "Relational at its core, extensible everywhere else.",
      body: "Transactions, JSONB and pgvector side by side — query embeddings next to your users table.",
      cta: "See the schema",
    },
    code: ["SELECT id, title,", "       embedding <=> $1 AS distance", "FROM docs", "WHERE team_id = $2", "ORDER BY distance", "LIMIT 5;"],
  },
  {
    id: "ai",
    name: "AI agents",
    tag: "LLM",
    lang: "ts",
    tx: {
      eyebrow: "AI · Large language models",
      title: "Build agents that use real tools",
      subtitle: "Prompts, tool calls and evals in one loop.",
      body: "Give the model a search tool, a test runner and a budget — then measure every run with evals.",
      cta: "Watch the talk",
    },
    code: ["const run = await agent.start({", "  task: \"Fix the failing test\",", "  tools: [search, readFile, runTests],", "  maxSteps: 20,", "});", "", "console.log(run.summary);"],
  },
  {
    id: "docker",
    name: "Docker",
    tag: "OCI",
    lang: "dockerfile",
    tx: {
      eyebrow: "DevOps · Docker",
      title: "The same build on every machine",
      subtitle: "Package the app, its runtime and its tools together.",
      body: "Multi-stage builds keep images small; one tag runs the same on a laptop, in CI and in production.",
      cta: "Read the docs",
    },
    code: ["FROM node:22-alpine AS build", "WORKDIR /app", "COPY package*.json ./", "RUN npm ci", "COPY . .", "RUN npm run build", "", "FROM gcr.io/distroless/nodejs22"],
  },
  {
    id: "webgpu",
    name: "WebGPU",
    tag: "GPU",
    lang: "wgsl",
    tx: {
      eyebrow: "Graphics · WebGPU",
      title: "GPU compute, right in the browser",
      subtitle: "Modern shaders and compute pipelines on the web.",
      body: "Run physics, ML inference and rendering on the GPU with WGSL — no plugins, no native app.",
      cta: "Try the samples",
    },
    code: ["@group(0) @binding(0) var<storage> a: array<f32>;", "@group(0) @binding(1) var<storage, read_write> out: array<f32>;", "", "@compute @workgroup_size(64)", "fn main(@builtin(global_invocation_id) id: vec3u) {", "  out[id.x] = a[id.x] * 2.0;", "}"],
  },
];
export const findTopic = (id: string) => adTopics.find((t) => t.id === id) ?? adTopics[0];

export type AdThemeId = "ink" | "paper" | "signal" | "blueprint" | "terminal" | "mint" | "grape" | "clay" | "steel" | "navy";
export type AdTheme = { id: AdThemeId; name: string; bg: string; ink: string; acc: string; accInk: string };
export const adThemes: AdTheme[] = [
  { id: "ink", name: "Ink", bg: "#121212", ink: "#FAFAFA", acc: "#FFC400", accInk: "#141414" },
  { id: "paper", name: "Paper", bg: "#F8F8F4", ink: "#0B0B0C", acc: "#FF4A1C", accInk: "#FFFFFF" },
  { id: "signal", name: "Signal", bg: "#05051A", ink: "#F8F8F4", acc: "#FF4A1C", accInk: "#FFFFFF" },
  { id: "blueprint", name: "Blueprint", bg: "#2F4BFF", ink: "#FFFFFF", acc: "#B9CCFF", accInk: "#05051A" },
  { id: "terminal", name: "Terminal", bg: "#0B0F0C", ink: "#E6F5EA", acc: "#3DFF8A", accInk: "#04210F" },
  { id: "mint", name: "Mint", bg: "#08262A", ink: "#EAFBF4", acc: "#35E0A1", accInk: "#04211C" },
  { id: "grape", name: "Grape", bg: "#1B1030", ink: "#F6F0FF", acc: "#FF5FA2", accInk: "#2A0A1B" },
  { id: "clay", name: "Clay", bg: "#F2EADF", ink: "#2A211A", acc: "#B4542A", accInk: "#FFF6EE" },
  { id: "steel", name: "Steel", bg: "#ECECEA", ink: "#17171A", acc: "#2F4BFF", accInk: "#FFFFFF" },
  { id: "navy", name: "Navy", bg: "#0C2340", ink: "#F2F6FB", acc: "#F5C518", accInk: "#0C2340" },
];

type FontSpec = { f: string; w: number; ls?: number };
export type AdFontId = "geist" | "mono" | "grotesk" | "archivo" | "plex" | "editorial" | "anton" | "poppins";
export type AdFontset = { id: AdFontId; name: string; disp: FontSpec; body: FontSpec; cta: FontSpec };
/** `$sans` / `$mono` resolve to the Lab's Geist faces at render time. */
export const adFontsets: AdFontset[] = [
  { id: "geist", name: "Geist", disp: { f: "$sans", w: 700, ls: -0.035 }, body: { f: "$sans", w: 400 }, cta: { f: "$sans", w: 600 } },
  { id: "mono", name: "Geist Mono", disp: { f: "$mono", w: 600, ls: -0.04 }, body: { f: "$sans", w: 400 }, cta: { f: "$mono", w: 600 } },
  { id: "grotesk", name: "Space Grotesk", disp: { f: '"Space Grotesk"', w: 700, ls: -0.02 }, body: { f: '"IBM Plex Sans"', w: 400 }, cta: { f: '"Space Grotesk"', w: 700 } },
  { id: "archivo", name: "Archivo", disp: { f: "Archivo", w: 800, ls: -0.024 }, body: { f: "Archivo", w: 400 }, cta: { f: "Archivo", w: 600 } },
  { id: "plex", name: "IBM Plex", disp: { f: '"IBM Plex Sans"', w: 700, ls: -0.018 }, body: { f: '"IBM Plex Sans"', w: 400 }, cta: { f: '"IBM Plex Mono"', w: 500 } },
  { id: "editorial", name: "Playfair", disp: { f: '"Playfair Display"', w: 800, ls: -0.012 }, body: { f: '"Source Sans 3"', w: 400 }, cta: { f: '"Source Sans 3"', w: 600 } },
  { id: "anton", name: "Anton", disp: { f: "Anton", w: 400, ls: 0 }, body: { f: "Barlow", w: 400 }, cta: { f: "Barlow", w: 600 } },
  { id: "poppins", name: "Poppins", disp: { f: "Poppins", w: 700, ls: -0.022 }, body: { f: "Poppins", w: 400 }, cta: { f: "Poppins", w: 600 } },
];
export const adFontUrl =
  "https://fonts.googleapis.com/css2?family=Archivo:wght@400;600;800&family=Space+Grotesk:wght@500;700&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500&family=Playfair+Display:wght@800&family=Source+Sans+3:wght@400;500;600&family=Anton&family=Barlow:wght@400;500;600&family=Poppins:wght@400;500;600;700&display=swap";

export type AdLayout = "auto" | "overlay" | "split" | "band" | "card" | "type" | "wide" | "tall";
export const adLayouts: { id: AdLayout; label: string }[] = [
  { id: "auto", label: "Auto" },
  { id: "overlay", label: "Full bleed" },
  { id: "split", label: "Split" },
  { id: "band", label: "Band" },
  { id: "card", label: "Inset" },
  { id: "type", label: "Type-led" },
  { id: "wide", label: "Wide strip" },
  { id: "tall", label: "Tall column" },
];

export type AdState = {
  w: number;
  h: number;
  sizeKey: string;
  plat: string;
  topic: AdTopicId;
  on: Record<AdField, boolean>;
  tx: Record<AdField, string>;
  ctaStyle: "solid" | "outline" | "light" | "link";
  eyebrowStyle: "caps" | "rule" | "plain";
  logoPos: "inline" | "tl" | "tr" | "bl" | "br";
  logoSize: number;
  logoPlate: boolean;
  layout: AdLayout;
  swap: boolean;
  splitRatio: number;
  theme: AdThemeId;
  custom: { bg: string | null; ink: string | null; acc: string | null };
  font: AdFontId;
  upper: boolean;
  grad: boolean;
  align: "left" | "center" | "right";
  valign: "top" | "center" | "bottom";
  scrim: number;
  radius: number;
  focus: [number, number];
  fit: "cover" | "contain";
  imgOpacity: number;
  transparentBg: boolean;
  visual: "code" | "grid" | "none";
  kit: string[];
};

export const defaultAdState: AdState = {
  w: 1200,
  h: 628,
  sizeKey: "meta:0",
  plat: "meta",
  topic: "react",
  on: { eyebrow: true, title: true, subtitle: true, body: false, cta: true },
  tx: { ...adTopics[0].tx },
  ctaStyle: "solid",
  eyebrowStyle: "caps",
  logoPos: "inline",
  logoSize: 9,
  logoPlate: false,
  layout: "auto",
  swap: false,
  splitRatio: 0.52,
  theme: "signal",
  custom: { bg: null, ink: null, acc: null },
  font: "geist",
  upper: false,
  grad: false,
  align: "left",
  valign: "bottom",
  scrim: 52,
  radius: 0,
  focus: [0.5, 0.5],
  fit: "cover",
  imgOpacity: 100,
  transparentBg: false,
  visual: "code",
  kit: ["meta:0", "meta:1", "meta:3", "gdn:2", "gdn:0"],
};

export type AdImage = { el: HTMLImageElement | HTMLCanvasElement; w: number; h: number };
export type AdAssets = { image?: AdImage | null; logo?: AdImage | null; logoLuminance?: number };

/* ═════════════════════════════ Colour helpers ═════════════════════════════ */

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0];
}
function lum(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function mix(a: string, b: string, t: number) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return "#" + [0, 1, 2].map((i) => Math.round(A[i] + (B[i] - A[i]) * t).toString(16).padStart(2, "0")).join("");
}
function rgba(hex: string, a: number) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
const bestInk = (bg: string) => (lum(bg) > 0.42 ? "#111316" : "#FFFFFF");
/** WCAG contrast ratio, used for the readability readout. */
export function contrast(a: string, b: string) {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

export type AdPalette = { bg: string; ink: string; acc: string; accInk: string; muted: string };
export function adPalette(s: Pick<AdState, "theme" | "custom">): AdPalette {
  const base = adThemes.find((t) => t.id === s.theme) ?? adThemes[0];
  const bg = s.custom.bg || base.bg;
  const ink = s.custom.ink || (s.custom.bg ? bestInk(bg) : base.ink);
  const acc = s.custom.acc || base.acc;
  const accInk = s.custom.acc || s.custom.bg ? bestInk(acc) : base.accInk;
  return { bg, ink, acc, accInk, muted: mix(ink, bg, 0.34) };
}

/* ═════════════════════════════ Layout resolution ═════════════════════════════ */

/** Single source of truth for "auto" — the UI and the renderer both call this. */
export function resolveLayout(s: Pick<AdState, "layout" | "w" | "h">): Exclude<AdLayout, "auto"> {
  if (s.layout !== "auto") return s.layout;
  const r = s.w / s.h;
  if (r >= 2.6) return "wide";
  if (r <= 0.42) return "tall";
  if (r >= 1.5) return "split";
  if (r >= 0.95) return "card";
  return "overlay";
}

export const ratioLabel = (w: number, h: number) => {
  const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
  const d = g(w, h);
  const [a, b] = [w / d, h / d];
  return a > 50 || b > 50 ? `${(w / h).toFixed(2)}:1` : `${a}:${b}`;
};

/* ═════════════════════════════ Renderer ═════════════════════════════ */

const RATIOS: Record<AdField, number> = { eyebrow: 0.3, title: 1, subtitle: 0.52, body: 0.36, cta: 0.34 };
const LH: Record<Exclude<AdField, "cta">, number> = { eyebrow: 1.25, title: 1.08, subtitle: 1.28, body: 1.45 };
const GAP: Record<AdField, number> = { eyebrow: 0.3, title: 0.3, subtitle: 0.28, body: 0.28, cta: 0.5 };

type Box = { x: number; y: number; w: number; h: number };
type Item = { k: AdField | "logo"; lines: string[]; size: number; lh: number; spec: FontSpec | null; h: number; gap: number };
type Cta = { size: number; w: number; h: number; gap: number; spec: FontSpec };
type Model = { out: Item[]; cta: Cta | null; total: number; S: number; truncated: boolean };
type Colors = { ink: string; soft: string; eyeb: string; ctaBg: string; ctaInk: string; ctaOutline: string; ctaLightBg: string; ctaLightInk: string; ctaLink: string };

export type RenderResult = { layout: Exclude<AdLayout, "auto">; truncated: boolean; dropped: AdField[] };

function family(f: string) {
  if (f === "$sans") return fonts.sans();
  if (f === "$mono") return fonts.mono();
  return `${f}, ${fonts.sans()}`;
}

/** The font strings a fontset needs — awaited before exporting so files never fall back. */
export function fontQueries(id: AdFontId) {
  const fs = adFontsets.find((f) => f.id === id) ?? adFontsets[0];
  return [fs.disp, fs.body, fs.cta, { ...fs.body, w: 500 }, { ...fs.body, w: 600 }].map((s) => `${s.w} 40px ${family(s.f)}`);
}

export function renderBanner(ctx: CanvasRenderingContext2D, W: number, H: number, state: AdState, assets: AdAssets = {}): RenderResult {
  const s = state;
  const IMG = assets.image ?? null;
  const LOGO = assets.logo ?? null;
  const LOGO_LUM = assets.logoLuminance ?? 0.5;
  const fs = adFontsets.find((f) => f.id === s.font) ?? adFontsets[0];
  const topic = findTopic(s.topic);
  const ratio = W / H;
  const L = resolveLayout({ layout: s.layout, w: W, h: H });
  let truncated = false;
  const dropped = new Set<AdField>();
  const hasLetterSpacing = "letterSpacing" in ctx;

  const setFont = (spec: FontSpec, size: number) => {
    ctx.font = `${spec.w} ${Math.max(4, size).toFixed(2)}px ${family(spec.f)}`;
    if (hasLetterSpacing) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${((spec.ls ?? 0) * size).toFixed(2)}px`;
  };
  const resetSpacing = () => {
    if (hasLetterSpacing) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
  };
  const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    if (r <= 0) ctx.rect(x, y, w, h);
    else ctx.roundRect(x, y, w, h, r);
  };

  function wrapLines(text: string, maxW: number) {
    const out: string[] = [];
    for (const para of String(text).split(/\n/)) {
      const words = para.trim().split(/\s+/).filter(Boolean);
      if (!words.length) continue;
      let line = "";
      for (const word of words) {
        const t = line ? `${line} ${word}` : word;
        if (ctx.measureText(t).width <= maxW) {
          line = t;
          continue;
        }
        if (line) out.push(line);
        // hard-break a single word that is wider than the box
        if (ctx.measureText(word).width > maxW) {
          let chunk = "";
          for (const ch of word) {
            if (chunk && ctx.measureText(chunk + ch).width > maxW) {
              out.push(chunk);
              chunk = ch;
            } else chunk += ch;
          }
          line = chunk;
        } else line = word;
      }
      if (line) out.push(line);
    }
    return out;
  }

  /* ───── text engine: binary-search the largest scale that fits the box ───── */
  function textModel(boxW: number, boxH: number, opts: { compact?: boolean; noCta?: boolean; logoInline?: boolean } = {}): Model {
    const order: Exclude<AdField, "cta">[] = ["eyebrow", "title", "subtitle", "body"];
    const tiny = boxH < 130;
    const MAXL = { eyebrow: 1, title: tiny ? 2 : 5, subtitle: tiny ? 1 : 3, body: tiny ? 1 : 5 };
    const skip = new Set<AdField>();
    if (boxH < 62) ["eyebrow", "subtitle", "body"].forEach((k) => skip.add(k as AdField));
    else if (boxH < 105) ["eyebrow", "body"].forEach((k) => skip.add(k as AdField));
    else if (boxH < 150) skip.add("body");
    if (opts.noCta) skip.add("cta");
    const has = (k: AdField) => s.on[k] && !skip.has(k) && String(s.tx[k] ?? "").trim().length > 0;
    const logoInline = opts.logoInline !== false && LOGO && s.logoPos === "inline" && boxH >= 62;

    const build = (S: number) => {
      const out: Item[] = [];
      let total = 0;
      let first = true;
      let trunc = false;
      let split = false;
      if (logoInline) {
        const lh = Math.max(11, S * 0.62);
        out.push({ k: "logo", lines: [], size: lh, lh: 1, spec: null, h: lh, gap: 0 });
        total += lh;
        first = false;
      }
      for (const k of order) {
        if (!has(k)) continue;
        const size = Math.max(5, S * RATIOS[k] * (opts.compact && k === "body" ? 0.92 : 1));
        const spec: FontSpec =
          k === "title" ? fs.disp : k === "eyebrow" ? { f: fs.body.f, w: 600, ls: s.eyebrowStyle === "plain" ? 0.01 : 0.13 } : k === "subtitle" ? { f: fs.body.f, w: 500 } : fs.body;
        setFont(spec, size);
        let txt = s.tx[k];
        if (k === "title" && s.upper) txt = txt.toUpperCase();
        if (k === "eyebrow" && s.eyebrowStyle !== "plain") txt = txt.toUpperCase();
        if (txt.split(/\s+/).some((wd) => ctx.measureText(wd).width > boxW)) split = true;
        let lines = wrapLines(txt, boxW);
        if (lines.length > MAXL[k]) {
          lines = lines.slice(0, MAXL[k]);
          let last = lines[lines.length - 1];
          while (last.length > 1 && ctx.measureText(last + "…").width > boxW) last = last.slice(0, -1);
          lines[lines.length - 1] = last.replace(/[\s,.;:–-]+$/, "") + "…";
          trunc = true;
        }
        let h = lines.length * size * LH[k];
        if (k === "eyebrow" && s.eyebrowStyle === "rule") h += size * 1.15;
        const gap = first ? 0 : S * GAP[k];
        first = false;
        out.push({ k, lines, size, lh: LH[k], spec, h, gap });
        total += gap + h;
      }
      let cta: Cta | null = null;
      if (has("cta")) {
        const size = Math.max(8, S * RATIOS.cta);
        setFont(fs.cta, size);
        const link = s.ctaStyle === "link";
        const tw = ctx.measureText(s.tx.cta).width;
        const padX = link ? 0 : size * 0.95;
        const padY = link ? 0 : size * 0.72;
        cta = { size, w: tw + padX * 2 + (link ? size * 1.3 : 0), h: size * 1.32 + padY * 2, spec: fs.cta, gap: out.length ? S * GAP.cta : 0 };
        total += cta.gap + cta.h;
      }
      resetSpacing();
      return { out, cta, total, trunc, split };
    };

    const search = () => {
      let lo = 6;
      let hi = Math.max(10, boxH);
      let best: (ReturnType<typeof build> & { S: number }) | null = null;
      for (let i = 0; i < 22; i++) {
        const mid = (lo + hi) / 2;
        const r = build(mid);
        if (r.total <= boxH && !r.split && (!r.cta || r.cta.w <= boxW)) {
          best = { ...r, S: mid };
          lo = mid;
        } else hi = mid;
      }
      return best ?? { ...build(6), S: 6 };
    };

    let best = search();
    const floorS = Math.min(12, Math.max(8, boxH * 0.09));
    const dropOrder: AdField[] = ["body", "eyebrow", "subtitle"];
    while (best.S < floorS) {
      const k = dropOrder.find((x) => has(x));
      if (!k) break;
      skip.add(k);
      best = search();
    }
    for (const k of adFields) if (s.on[k] && String(s.tx[k] ?? "").trim() && skip.has(k) && !(k === "cta" && opts.noCta)) dropped.add(k);
    const finalS = Math.min(best.S * 0.94, boxH * 0.72, boxW * 0.6);
    const m = build(finalS);
    truncated = truncated || m.trunc;
    return { out: m.out, cta: m.cta, total: m.total, S: finalS, truncated: m.trunc };
  }

  function drawCta(c: Cta, bx: number, cy: number, colors: Colors) {
    setFont(c.spec, c.size);
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const midY = cy + c.h / 2;
    const label = s.tx.cta;
    if (s.ctaStyle === "link") {
      ctx.fillStyle = colors.ctaLink;
      ctx.fillText(label, bx, midY);
      const tw = ctx.measureText(label).width;
      ctx.strokeStyle = colors.ctaLink;
      ctx.lineWidth = Math.max(1, c.size * 0.07);
      ctx.beginPath();
      ctx.moveTo(bx, midY + c.size * 0.72);
      ctx.lineTo(bx + tw, midY + c.size * 0.72);
      const ax = bx + tw + c.size * 0.55;
      ctx.moveTo(ax, midY);
      ctx.lineTo(ax + c.size * 0.55, midY);
      ctx.moveTo(ax + c.size * 0.28, midY - c.size * 0.28);
      ctx.lineTo(ax + c.size * 0.56, midY);
      ctx.lineTo(ax + c.size * 0.28, midY + c.size * 0.28);
      ctx.stroke();
    } else {
      roundRect(bx, cy, c.w, c.h, Math.min(c.h / 2, s.radius * (c.h / 60)));
      if (s.ctaStyle === "outline") {
        ctx.strokeStyle = colors.ctaOutline;
        ctx.lineWidth = Math.max(1.2, c.size * 0.1);
        ctx.stroke();
        ctx.fillStyle = colors.ctaOutline;
      } else {
        ctx.fillStyle = s.ctaStyle === "light" ? colors.ctaLightBg : colors.ctaBg;
        ctx.fill();
        ctx.fillStyle = s.ctaStyle === "light" ? colors.ctaLightInk : colors.ctaInk;
      }
      ctx.textAlign = "center";
      ctx.fillText(label, bx + c.w / 2, midY + c.size * 0.04);
    }
    resetSpacing();
    ctx.textAlign = "left";
  }

  function drawTextBlock(model: Model, box: Box, colors: Colors, align: AdState["align"], valign: AdState["valign"]) {
    const { x, y, w, h } = box;
    let cy = valign === "center" ? y + (h - model.total) / 2 : valign === "bottom" ? y + h - model.total : y;
    cy = Math.max(y, cy);
    const ax = align === "center" ? x + w / 2 : align === "right" ? x + w : x;
    for (const item of model.out) {
      cy += item.gap;
      if (item.k === "logo") {
        if (LOGO) {
          const lw = item.size * (LOGO.w / LOGO.h);
          ctx.drawImage(LOGO.el, align === "center" ? ax - lw / 2 : align === "right" ? ax - lw : ax, cy, lw, item.size);
        }
        cy += item.size;
        continue;
      }
      setFont(item.spec!, item.size);
      ctx.textAlign = align;
      ctx.textBaseline = "top";
      ctx.fillStyle = item.k === "eyebrow" ? colors.eyeb : item.k === "title" ? colors.ink : colors.soft;
      if (item.k === "eyebrow" && s.eyebrowStyle === "rule") {
        const rw = item.size * 2.6;
        const rx = align === "center" ? ax - rw / 2 : align === "right" ? ax - rw : ax;
        ctx.fillRect(rx, cy + item.size * 0.35, rw, Math.max(1.2, item.size * 0.15));
        cy += item.size * 1.15;
      }
      for (const line of item.lines) {
        ctx.fillText(line, ax, cy + (item.size * item.lh - item.size) * 0.12);
        cy += item.size * item.lh;
      }
      resetSpacing();
    }
    if (model.cta) {
      cy += model.cta.gap;
      const c = model.cta;
      drawCta(c, align === "center" ? ax - c.w / 2 : align === "right" ? ax - c.w : ax, cy, colors);
    }
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
  }

  /* ───── visuals ───── */
  function clip(x: number, y: number, w: number, h: number, r: number) {
    roundRect(x, y, w, h, r);
    ctx.clip();
  }

  function drawImage(img: AdImage, x: number, y: number, w: number, h: number, r: number, p: AdPalette) {
    ctx.save();
    clip(x, y, w, h, r);
    if (s.fit === "contain") {
      if (!s.transparentBg) {
        ctx.fillStyle = mix(p.bg, p.ink, 0.06);
        ctx.fillRect(x, y, w, h);
      }
      const pad = Math.min(w, h) * 0.09;
      const sc = Math.min((w - pad * 2) / img.w, (h - pad * 2) / img.h);
      const dw = img.w * sc;
      const dh = img.h * sc;
      ctx.drawImage(img.el, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    } else {
      const sc = Math.max(w / img.w, h / img.h);
      const dw = img.w * sc;
      const dh = img.h * sc;
      ctx.drawImage(img.el, x + (w - dw) * s.focus[0], y + (h - dh) * s.focus[1], dw, dh);
    }
    ctx.restore();
  }

  /** Placeholder visual built from the topic: a code window (panel) or a grid + tag field (backdrop). */
  function drawTech(x: number, y: number, w: number, h: number, r: number, p: AdPalette, backdrop: boolean) {
    if (s.visual === "none") {
      if (!backdrop && !s.transparentBg) {
        ctx.fillStyle = mix(p.bg, p.ink, 0.05);
        ctx.fillRect(x, y, w, h);
      }
      return;
    }
    ctx.save();
    clip(x, y, w, h, r);
    const dark = lum(p.bg) < 0.4;
    if (!(s.transparentBg && backdrop)) {
      const g = ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, mix(p.bg, p.acc, backdrop ? 0.18 : 0.32));
      g.addColorStop(1, mix(p.bg, dark ? "#000000" : p.ink, backdrop ? 0.04 : 0.1));
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
    }
    const sMin = Math.min(w, h);
    // blueprint grid
    const cell = Math.max(6, Math.max(W, H) / 28);
    ctx.strokeStyle = rgba(p.ink, dark ? 0.08 : 0.1);
    ctx.lineWidth = Math.max(0.5, Math.max(W, H) / 1600);
    ctx.beginPath();
    for (let gx = x - (x % cell); gx <= x + w; gx += cell) {
      ctx.moveTo(gx + 0.5, y);
      ctx.lineTo(gx + 0.5, y + h);
    }
    for (let gy = y - (y % cell); gy <= y + h; gy += cell) {
      ctx.moveTo(x, gy + 0.5);
      ctx.lineTo(x + w, gy + 0.5);
    }
    ctx.stroke();

    // code window geometry — if the code would be unreadably small, use the tag visual instead
    const pad = Math.max(6, sMin * 0.09);
    const ww = w - pad * 2;
    const wh = h - pad * 2;
    const bar = Math.max(8, Math.min(wh * 0.12, 34));
    const mono = fonts.mono();
    const lines = topic.code;
    ctx.font = `500 100px ${mono}`;
    const longest = Math.max(...lines.map((l) => ctx.measureText(l).width), 1);
    const inner = { x: x + pad + bar * 0.6, y: y + pad + bar * 1.6, w: ww - bar * 1.2, h: wh - bar * 2.1 };
    let fsz = Math.min((inner.w / longest) * 100, inner.h / (lines.length * 1.55));
    const tooSmall = ww < 60 || wh < 48 || fsz < 4.5 * Math.max(1, Math.max(W, H) / 1200);

    if (s.visual === "grid" || backdrop || tooSmall) {
      // oversized tag set in the display face, cropped by the frame
      let size = Math.min(h * 0.9, (w * 1.1) / Math.max(1.5, topic.tag.length * 0.62));
      setFont({ ...fs.disp, ls: -0.04 }, size);
      const tw = ctx.measureText(topic.tag).width;
      if (tw > w * 0.92) {
        size *= (w * 0.92) / tw;
        setFont({ ...fs.disp, ls: -0.04 }, size);
      }
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = "right";
      ctx.fillStyle = rgba(p.acc, backdrop ? 0.2 : 0.85);
      // backdrops keep the tag away from the copy: opposite the text block
      const ty = backdrop ? (s.valign === "top" ? y + h * 0.94 : y + Math.min(h * 0.42, size * 0.9)) : y + h * 0.7;
      ctx.fillText(topic.tag, x + w * 0.97, ty);
      resetSpacing();
      // registration marks
      ctx.fillStyle = rgba(p.ink, 0.5);
      const mk = Math.max(2, sMin * 0.012);
      for (const [mx, my] of [
        [x + cell, y + cell],
        [x + w - cell, y + cell],
        [x + cell, y + h - cell],
        [x + w - cell, y + h - cell],
      ])
        ctx.fillRect(mx - mk / 2, my - mk / 2, mk, mk);
      if (!backdrop && sMin > 120) {
        ctx.font = `500 ${Math.max(7, sMin * 0.04).toFixed(1)}px ${fonts.mono()}`;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillStyle = rgba(p.ink, 0.65);
        ctx.fillText(`${topic.name.toUpperCase()} · .${topic.lang}`, x + cell * 1.4, y + cell * 1.4);
      }
      ctx.restore();
      return;
    }

    // code window
    const winBg = dark ? mix(p.bg, "#000000", 0.35) : mix(p.bg, "#FFFFFF", 0.7);
    const winInk = dark ? "#E8E8EC" : "#18181B";
    const wr = Math.min(s.radius * (sMin / 600), 18);
    roundRect(x + pad, y + pad, ww, wh, wr);
    ctx.fillStyle = winBg;
    ctx.fill();
    ctx.strokeStyle = rgba(p.ink, 0.22);
    ctx.lineWidth = Math.max(1, sMin / 400);
    ctx.stroke();
    // title bar
    ctx.fillStyle = rgba(winInk, 0.06);
    ctx.fillRect(x + pad, y + pad, ww, bar);
    ctx.fillStyle = rgba(winInk, 0.14);
    ctx.fillRect(x + pad, y + pad + bar, ww, Math.max(1, sMin / 500));
    const dot = bar * 0.16;
    ["#FF5F57", "#FEBC2E", "#28C840"].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x + pad + bar * 0.55 + i * dot * 3.2, y + pad + bar / 2, dot, 0, Math.PI * 2);
      ctx.fill();
    });
    if (bar > 14) {
      ctx.font = `500 ${(bar * 0.38).toFixed(1)}px ${mono}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = rgba(winInk, 0.55);
      ctx.fillText(`${topic.id}.${topic.lang}`, x + pad + ww / 2, y + pad + bar / 2);
    }
    // code: fit the longest line to the window width
    const minFs = 5;
    let shown = lines;
    if (fsz < minFs) {
      fsz = minFs;
      shown = lines.slice(0, Math.max(1, Math.floor(inner.h / (fsz * 1.55))));
    }
    ctx.font = `500 ${fsz.toFixed(2)}px ${mono}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    const KW = /\b(export|default|async|await|function|return|const|let|type|fn|for|in|of|var|SELECT|FROM|WHERE|ORDER|BY|LIMIT|AS|FROM|WORKDIR|COPY|RUN|apiVersion|kind|metadata|spec|true|false)\b/g;
    const accentInk = Math.abs(lum(p.acc) - lum(winBg)) > 0.2 ? p.acc : dark ? "#FFB49A" : "#C2410C";
    const strInk = dark ? "#9FE6B8" : "#15803D";
    ctx.save();
    ctx.beginPath();
    ctx.rect(inner.x, inner.y, inner.w + bar * 0.6, inner.h + bar * 0.5);
    ctx.clip();
    shown.forEach((line, i) => {
      const ly = inner.y + i * fsz * 1.55;
      // gutter numbers
      ctx.fillStyle = rgba(winInk, 0.28);
      ctx.textAlign = "right";
      ctx.fillText(String(i + 1), inner.x - bar * 0.15, ly);
      ctx.textAlign = "left";
      // token colouring: keywords · strings · rest
      let cx = inner.x + bar * 0.2;
      const parts = line.split(/("[^"]*"|\b(?:export|default|async|await|function|return|const|let|type|fn|for|in|of|var|SELECT|FROM|WHERE|ORDER|BY|LIMIT|AS|WORKDIR|COPY|RUN|apiVersion|kind|metadata|spec|true|false)\b)/g);
      for (const part of parts) {
        if (!part) continue;
        KW.lastIndex = 0;
        ctx.fillStyle = part.startsWith('"') ? strInk : KW.test(part) ? accentInk : winInk;
        ctx.fillText(part, cx, ly);
        cx += ctx.measureText(part).width;
      }
    });
    ctx.restore();
    ctx.restore();
  }

  function drawVisual(x: number, y: number, w: number, h: number, r: number, p: AdPalette, backdrop = false) {
    if (w <= 1 || h <= 1) return;
    ctx.save();
    if (IMG) {
      ctx.globalAlpha = clamp(s.imgOpacity, 0, 100) / 100;
      drawImage(IMG, x, y, w, h, r, p);
    } else drawTech(x, y, w, h, r, p, backdrop);
    ctx.restore();
  }

  function colorsOn(p: AdPalette, onImage: boolean): Colors {
    if (onImage) {
      const light = lum(p.bg) > 0.42 && s.scrim < 25;
      const ink = light ? "#111316" : "#FFFFFF";
      return { ink, soft: rgba(ink, 0.82), eyeb: lum(p.acc) > 0.25 ? p.acc : ink, ctaBg: p.acc, ctaInk: p.accInk, ctaOutline: ink, ctaLightBg: "#FFFFFF", ctaLightInk: "#111316", ctaLink: ink };
    }
    return {
      ink: p.ink,
      soft: mix(p.ink, p.bg, 0.22),
      eyeb: Math.abs(lum(p.acc) - lum(p.bg)) > 0.12 ? p.acc : mix(p.ink, p.bg, 0.28),
      ctaBg: p.acc,
      ctaInk: p.accInk,
      ctaOutline: p.ink,
      ctaLightBg: p.ink,
      ctaLightInk: p.bg,
      ctaLink: Math.abs(lum(p.acc) - lum(p.bg)) > 0.12 ? p.acc : p.ink,
    };
  }

  function paintBg(p: AdPalette) {
    if (s.transparentBg) return;
    if (s.grad) {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, mix(p.bg, p.acc, 0.34));
      g.addColorStop(1, p.bg);
      ctx.fillStyle = g;
    } else ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);
  }

  function scrim(p: AdPalette) {
    const a = s.scrim / 100;
    if (a <= 0.01 || (s.transparentBg && (!IMG || s.fit === "contain"))) return;
    const c = lum(p.bg) > 0.42 && s.scrim < 25 ? "255,255,255" : "0,0,0";
    if (s.valign === "center") ctx.fillStyle = `rgba(${c},${a * 0.78})`;
    else {
      const g = ctx.createLinearGradient(0, s.valign === "top" ? 0 : H, 0, s.valign === "top" ? H : 0);
      g.addColorStop(0, `rgba(${c},${a})`);
      g.addColorStop(0.55, `rgba(${c},${a * 0.55})`);
      g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g;
    }
    ctx.fillRect(0, 0, W, H);
  }

  /* ───── corner logo — computed first so text boxes can make room for it ───── */
  const corner = (() => {
    if (!LOGO || s.logoPos === "inline") return null;
    const m = clamp(Math.round(Math.min(W, H) * 0.055), 7, 58);
    const lh = clamp((Math.min(W, H) * s.logoSize) / 100, 11, Math.min(W, H) * 0.32);
    const lw = lh * (LOGO.w / LOGO.h);
    const left = s.logoPos[1] === "l";
    const top = s.logoPos[0] === "t";
    return { x: left ? m : W - m - lw, y: top ? m : H - m - lh, w: lw, h: lh, top, left, pad: s.logoPlate ? lh * 0.42 : 0 };
  })();
  /** Shrink a text box vertically if it would collide with the corner logo. */
  const avoidLogo = (b: Box): Box => {
    if (!corner) return b;
    const lx0 = corner.x - corner.pad;
    const lx1 = corner.x + corner.w + corner.pad;
    if (lx1 < b.x || lx0 > b.x + b.w) return b;
    const gap = corner.h * 0.5 + corner.pad;
    if (corner.top) {
      const bottom = corner.y + corner.h + gap;
      return bottom > b.y ? { ...b, y: bottom, h: Math.max(10, b.h - (bottom - b.y)) } : b;
    }
    const topEdge = corner.y - gap;
    return topEdge < b.y + b.h ? { ...b, h: Math.max(10, topEdge - b.y) } : b;
  };

  const p = adPalette(s);
  const m = clamp(Math.round(Math.min(W, H) * 0.075), 8, 78);
  const rad = Math.round(s.radius * (Math.min(W, H) / 620) * 1.6);
  ctx.save();
  ctx.clearRect(0, 0, W, H);

  if (L === "overlay") {
    paintBg(p);
    drawVisual(0, 0, W, H, 0, p, true);
    if (IMG) scrim(p);
    const box = avoidLogo({ x: m, y: m, w: W - m * 2, h: H - m * 2 });
    const cap = ratio <= 0.8 ? 0.6 : ratio >= 1.6 ? 0.8 : 0.68;
    drawTextBlock(textModel(box.w, box.h * cap), box, colorsOn(p, !!IMG), s.align, s.valign);
  } else if (L === "split") {
    paintBg(p);
    const horiz = ratio >= 0.95;
    let imgBox: Box;
    let txtBox: Box;
    if (horiz) {
      const iw = Math.round(W * s.splitRatio);
      imgBox = s.swap ? { x: W - iw, y: 0, w: iw, h: H } : { x: 0, y: 0, w: iw, h: H };
      txtBox = s.swap ? { x: 0, y: 0, w: W - iw, h: H } : { x: iw, y: 0, w: W - iw, h: H };
    } else {
      const ih = Math.round(H * s.splitRatio);
      imgBox = s.swap ? { x: 0, y: H - ih, w: W, h: ih } : { x: 0, y: 0, w: W, h: ih };
      txtBox = s.swap ? { x: 0, y: 0, w: W, h: H - ih } : { x: 0, y: ih, w: W, h: H - ih };
    }
    drawVisual(imgBox.x, imgBox.y, imgBox.w, imgBox.h, 0, p);
    const inner = avoidLogo({ x: txtBox.x + m, y: txtBox.y + m, w: txtBox.w - m * 2, h: txtBox.h - m * 2 });
    drawTextBlock(textModel(inner.w, inner.h), inner, colorsOn(p, false), s.align, horiz ? "center" : s.valign);
  } else if (L === "band") {
    paintBg(p);
    const horiz = ratio >= 2.2;
    if (horiz) {
      const bw = Math.round(W * 0.44);
      const bx = s.swap ? 0 : W - bw;
      drawVisual(s.swap ? bw : 0, 0, W - bw, H, 0, p);
      const inner = avoidLogo({ x: bx + m, y: m, w: bw - m * 2, h: H - m * 2 });
      drawTextBlock(textModel(inner.w, inner.h), inner, colorsOn(p, false), s.align, "center");
    } else {
      const top = s.valign === "top";
      const model = textModel(W - m * 2, H * 0.46 - m * 1.4);
      const bh = Math.min(H * 0.62, model.total + m * 1.9);
      const by = top ? 0 : H - bh;
      drawVisual(0, top ? bh : 0, W, H - bh, 0, p);
      if (!s.transparentBg) {
        ctx.fillStyle = p.bg;
        ctx.fillRect(0, by, W, bh);
        ctx.fillStyle = p.acc;
        ctx.fillRect(0, top ? bh - Math.max(2, H * 0.006) : by, W, Math.max(2, H * 0.006));
      }
      drawTextBlock(model, { x: m, y: by + m * 0.95, w: W - m * 2, h: bh - m * 1.9 }, colorsOn(p, false), s.align, "center");
    }
  } else if (L === "card") {
    paintBg(p);
    const horiz = ratio >= 1.25;
    const g = Math.round(m * 0.9);
    if (horiz) {
      const iw = Math.round((W - m * 2 - g) * 0.46);
      const ix = s.swap ? m : W - m - iw;
      const tx = s.swap ? m + iw + g : m;
      drawVisual(ix, m, iw, H - m * 2, rad, p);
      const inner = avoidLogo({ x: tx, y: m, w: W - m * 2 - iw - g, h: H - m * 2 });
      drawTextBlock(textModel(inner.w, inner.h), inner, colorsOn(p, false), s.align, "center");
    } else {
      const ih = Math.round((H - m * 2 - g) * 0.5);
      const iy = s.swap ? H - m - ih : m;
      const ty = s.swap ? m : m + ih + g;
      drawVisual(m, iy, W - m * 2, ih, rad, p);
      const inner = avoidLogo({ x: m, y: ty, w: W - m * 2, h: H - m * 2 - ih - g });
      drawTextBlock(textModel(inner.w, inner.h), inner, colorsOn(p, false), s.align, "center");
    }
  } else if (L === "type") {
    paintBg(p);
    const vw = Math.min(W, H) * 0.34;
    const vx = s.swap ? m : W - m - vw;
    drawVisual(vx, m, vw, vw, s.radius > 34 ? vw / 2 : rad, p);
    const inner = avoidLogo({ x: m, y: m + vw + m * 0.5, w: W - m * 2, h: H - m * 2 - vw - m * 0.5 });
    drawTextBlock(textModel(inner.w, inner.h), inner, colorsOn(p, false), s.align, "bottom");
  } else if (L === "wide") {
    // short, wide strips: visual · text · CTA in one row
    paintBg(p);
    const pad = clamp(Math.round(H * 0.14), 6, 34);
    const vw = Math.round(Math.min(H * 1.25, W * 0.28));
    drawVisual(s.swap ? W - vw : 0, 0, vw, H, 0, p);
    const zoneX = s.swap ? pad : vw + pad;
    const zoneW = W - vw - pad * 2;
    let cta: Cta | null = null;
    if (s.on.cta && s.tx.cta.trim()) {
      let size = clamp(H * 0.24, 8, 30);
      setFont(fs.cta, size);
      let tw = ctx.measureText(s.tx.cta).width;
      // the CTA may use at most 38% of the text zone; shrink, then drop it
      const maxW = zoneW * 0.38;
      if (tw + size * 1.9 > maxW) {
        size = Math.max(8, (size * maxW) / (tw + size * 1.9));
        setFont(fs.cta, size);
        tw = ctx.measureText(s.tx.cta).width;
      }
      if (tw + size * 1.9 <= maxW) cta = { size, w: tw + size * 1.9, h: Math.min(H - pad, size * 2.4), gap: 0, spec: fs.cta };
      else dropped.add("cta");
      resetSpacing();
    }
    const textW = Math.max(20, zoneW - (cta ? cta.w + pad : 0));
    const textBox = avoidLogo({ x: zoneX, y: pad * 0.6, w: textW, h: H - pad * 1.2 });
    const model = textModel(textBox.w, textBox.h, { compact: true, noCta: true });
    drawTextBlock(model, textBox, colorsOn(p, false), "left", "center");
    if (cta) {
      const bx = zoneX + textW + pad;
      if (s.ctaStyle === "link") drawCta({ ...cta, w: cta.w - cta.size * 1.9 + cta.size * 1.3 }, bx, H / 2 - cta.h / 2, colorsOn(p, false));
      else drawCta(cta, bx, H / 2 - cta.h / 2, colorsOn(p, false));
    }
  } else {
    // tall: skyscrapers — visual on top, text stacked below
    paintBg(p);
    const pad = clamp(Math.round(W * 0.09), 7, 26);
    const ih = Math.round(H * 0.4);
    const iy = s.swap ? H - ih : 0;
    drawVisual(0, iy, W, ih, 0, p);
    const inner = avoidLogo({ x: pad, y: (s.swap ? 0 : ih) + pad, w: W - pad * 2, h: H - ih - pad * 2 });
    drawTextBlock(textModel(inner.w, inner.h, { compact: true }), inner, colorsOn(p, false), s.align === "right" ? "left" : s.align, s.swap ? "bottom" : "top");
  }

  if (corner && LOGO) {
    if (s.logoPlate) {
      const pd = corner.pad;
      ctx.fillStyle = LOGO_LUM > 0.5 ? "#15171A" : "#FFFFFF";
      roundRect(corner.x - pd, corner.y - pd, corner.w + pd * 2, corner.h + pd * 2, Math.min((corner.h + pd * 2) / 2, pd * 1.1 * (s.radius > 0 ? 1 : 0)));
      ctx.fill();
    }
    ctx.drawImage(LOGO.el, corner.x, corner.y, corner.w, corner.h);
  }
  ctx.restore();
  return { layout: L, truncated, dropped: [...dropped] };
}

/* ═════════════════════════════ Media ═════════════════════════════ */

/** Strip scripts, external references and handlers from an uploaded SVG; give it an intrinsic size. */
export function sanitizeSvg(text: string): Blob {
  const doc = new DOMParser().parseFromString(text, "image/svg+xml");
  const svg = doc.documentElement;
  if (svg.localName !== "svg" || doc.querySelector("parsererror")) throw new Error("This SVG can't be read");
  svg.querySelectorAll("script,foreignObject,iframe,object,embed,animate,set,animateTransform,animateMotion").forEach((n) => n.remove());
  for (const node of [svg, ...Array.from(svg.querySelectorAll("*"))])
    for (const attr of Array.from(node.attributes)) {
      const name = attr.name.toLowerCase();
      const value = attr.value.trim();
      if (name.startsWith("on") || ((name === "href" || name === "xlink:href") && !value.startsWith("#")) || (/url\s*\(/i.test(value) && !/^url\(\s*['"]?#/i.test(value))) node.removeAttribute(attr.name);
    }
  svg.querySelectorAll("style").forEach((st) => /@import|url\s*\(/i.test(st.textContent ?? "") && st.remove());
  const vb = (svg.getAttribute("viewBox") ?? "").split(/[\s,]+/).map(Number);
  const hasBox = vb.length === 4 && vb.every(Number.isFinite) && vb[2] > 0 && vb[3] > 0;
  let w = parseFloat(svg.getAttribute("width") ?? "");
  let h = parseFloat(svg.getAttribute("height") ?? "");
  if (!w || !h || svg.getAttribute("width")?.includes("%") || svg.getAttribute("height")?.includes("%")) {
    w = hasBox ? vb[2] : 512;
    h = hasBox ? vb[3] : 512;
  }
  if (!hasBox) svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  // rasterise vectors large enough for a 4K export
  const scale = 2048 / Math.max(w, h);
  svg.setAttribute("width", String(Math.max(1, Math.round(w * scale))));
  svg.setAttribute("height", String(Math.max(1, Math.round(h * scale))));
  svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  return new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" });
}

export type LoadedMedia = AdImage & { url: string; svg: boolean; name: string };

export async function decodeMedia(file: File): Promise<LoadedMedia> {
  if (file.size > 25 * 1024 * 1024) throw new Error("Choose an image under 25 MB");
  const svg = file.type === "image/svg+xml" || /\.svg$/i.test(file.name);
  if (!svg && !file.type.startsWith("image/")) throw new Error("Unsupported file type");
  const blob = svg ? sanitizeSvg(await file.text()) : file;
  const url = URL.createObjectURL(blob);
  const el = new Image();
  try {
    el.src = url;
    await el.decode();
    return { el, w: el.naturalWidth || 512, h: el.naturalHeight || 512, url, svg, name: file.name };
  } catch {
    URL.revokeObjectURL(url);
    throw new Error("This image can't be decoded");
  }
}

export function imageLuminance(img: AdImage) {
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 24;
    const x = c.getContext("2d", { willReadFrequently: true })!;
    x.drawImage(img.el, 0, 0, 24, 24);
    const d = x.getImageData(0, 0, 24, 24).data;
    let light = 0;
    let total = 0;
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3] / 255;
      light += ((d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722) / 255) * a;
      total += a;
    }
    return total ? light / total : 0.5;
  } catch {
    return 0.5;
  }
}

export function fileSlug(v: string) {
  return (
    String(v || "banner")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase()
      .slice(0, 40) || "banner"
  );
}

/** Validate a stored / imported draft against the schema; unknown or out-of-range values fall back to defaults. */
export function normalizeAdState(raw: unknown): AdState {
  const s: AdState = JSON.parse(JSON.stringify(defaultAdState));
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return s;
  const r = raw as Record<string, unknown>;
  const pick = <K extends keyof AdState>(key: K, options: readonly AdState[K][]) => {
    if (options.includes(r[key] as AdState[K])) s[key] = r[key] as AdState[K];
  };
  pick("topic", adTopics.map((t) => t.id));
  pick("plat", adPlatforms.map((p) => p.id));
  pick("layout", adLayouts.map((l) => l.id));
  pick("theme", adThemes.map((t) => t.id));
  pick("font", adFontsets.map((f) => f.id));
  pick("ctaStyle", ["solid", "outline", "light", "link"]);
  pick("eyebrowStyle", ["caps", "rule", "plain"]);
  pick("logoPos", ["inline", "tl", "tr", "bl", "br"]);
  pick("align", ["left", "center", "right"]);
  pick("valign", ["top", "center", "bottom"]);
  pick("fit", ["cover", "contain"]);
  pick("visual", ["code", "grid", "none"]);
  for (const k of ["swap", "logoPlate", "upper", "grad", "transparentBg"] as const) if (typeof r[k] === "boolean") s[k] = r[k] as boolean;
  const num = (v: unknown, lo: number, hi: number, fb: number) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? clamp(Number(v), lo, hi) : fb);
  s.w = Math.round(num(r.w, 40, 6000, s.w));
  s.h = Math.round(num(r.h, 40, 6000, s.h));
  s.splitRatio = num(r.splitRatio, 0.25, 0.75, s.splitRatio);
  s.logoSize = num(r.logoSize, 4, 22, s.logoSize);
  s.imgOpacity = num(r.imgOpacity, 10, 100, s.imgOpacity);
  s.scrim = num(r.scrim, 0, 90, s.scrim);
  s.radius = num(r.radius, 0, 48, s.radius);
  if (typeof r.sizeKey === "string") s.sizeKey = findSize(r.sizeKey) ? r.sizeKey : "custom";
  const tx = (r.tx ?? {}) as Record<string, unknown>;
  const on = (r.on ?? {}) as Record<string, unknown>;
  for (const k of adFields) {
    if (typeof tx[k] === "string") s.tx[k] = (tx[k] as string).slice(0, k === "body" ? 600 : k === "title" ? 200 : 120);
    if (typeof on[k] === "boolean") s.on[k] = on[k] as boolean;
  }
  const custom = (r.custom ?? {}) as Record<string, unknown>;
  for (const k of ["bg", "ink", "acc"] as const) s.custom[k] = typeof custom[k] === "string" && /^#[\da-f]{6}$/i.test(custom[k] as string) ? (custom[k] as string) : null;
  if (Array.isArray(r.focus) && r.focus.length === 2) s.focus = [num(r.focus[0], 0, 1, 0.5), num(r.focus[1], 0, 1, 0.5)];
  if (Array.isArray(r.kit)) s.kit = [...new Set(r.kit.filter((k): k is string => typeof k === "string" && !!findSize(k)))];
  // keep the size record consistent
  const ref = findSize(s.sizeKey);
  if (ref && (ref.w !== s.w || ref.h !== s.h)) s.sizeKey = "custom";
  return s;
}
