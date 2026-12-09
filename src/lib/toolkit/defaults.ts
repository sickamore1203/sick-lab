import { findFont } from "./fonts";
import { isHex } from "./theme";
import { slideTypes, type Brand, type ComingSoon, type Item, type LinkedIn, type LinkedInPost, type OnePager, type Project, type Slide, type SlideType, type Tone } from "./types";

/* Everything that enters a project — AI output, brand files, drafts in storage, edits — passes through here. */

export const uid = () => Math.random().toString(36).slice(2, 10);
const str = (v: unknown, max = 400, fb = "") => (typeof v === "string" ? v.replace(/\u0000/g, "").slice(0, max) : fb);
const tones: Tone[] = ["light", "dark", "brand"];

export const emptyBrand: Brand = {
  name: "Untitled",
  tagline: "",
  description: "",
  industry: "",
  audience: "",
  voice: "Clear, confident, specific",
  language: "English",
  website: "",
  email: "",
  notes: "",
  colors: { primary: "#2F4BFF", secondary: "#B9CCFF", accent: "#FF4A1C", ink: "#0B0B0C", paper: "#F8F8F4" },
  fonts: { heading: "Manrope", body: "Inter" },
  logo: null,
  logoLum: null,
  mark: "U",
  image: null,
  imageCutout: false,
  surface: "flat",
  radius: 12,
};

export function normalizeItem(v: unknown): Item {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return { label: str(o.label, 120), value: str(o.value, 60), text: str(o.text, 360) };
}
const items = (v: unknown, max: number) => (Array.isArray(v) ? v.slice(0, max).map(normalizeItem) : []);

export function normalizeSlide(v: unknown): Slide {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const type = slideTypes.includes(o.type as SlideType) ? (o.type as SlideType) : "solution";
  return {
    id: typeof o.id === "string" && o.id ? o.id.slice(0, 20) : uid(),
    type,
    tone: tones.includes(o.tone as Tone) ? (o.tone as Tone) : defaultTone(type),
    eyebrow: str(o.eyebrow, 60),
    title: str(o.title, 160),
    body: str(o.body, 600),
    items: items(o.items, 6),
    note: str(o.note, 160),
  };
}

export function defaultTone(type: SlideType): Tone {
  return type === "cover" || type === "closing" ? "brand" : type === "section" || type === "quote" || type === "ask" ? "dark" : "light";
}

export function normalizeBrand(v: unknown): Brand {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const c = (o.colors && typeof o.colors === "object" ? o.colors : {}) as Record<string, unknown>;
  const f = (o.fonts && typeof o.fonts === "object" ? o.fonts : {}) as Record<string, unknown>;
  const e = emptyBrand;
  const color = (k: keyof Brand["colors"]) => (isHex(c[k]) ? (c[k] as string).toUpperCase() : e.colors[k]);
  const font = (k: keyof Brand["fonts"]) => findFont(str(f[k], 60))?.name ?? e.fonts[k];
  const img = (x: unknown, max: number) => (typeof x === "string" && /^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,/.test(x) && x.length < max ? x : null);
  const name = str(o.name, 60).trim() || e.name;
  return {
    name,
    tagline: str(o.tagline, 140),
    description: str(o.description, 900),
    industry: str(o.industry, 80),
    audience: str(o.audience, 200),
    voice: str(o.voice, 140) || e.voice,
    language: o.language === "Vietnamese" ? "Vietnamese" : "English",
    website: str(o.website, 200),
    email: str(o.email, 120),
    notes: str(o.notes, 6000),
    colors: { primary: color("primary"), secondary: color("secondary"), accent: color("accent"), ink: color("ink"), paper: color("paper") },
    fonts: { heading: font("heading"), body: font("body") },
    logo: img(o.logo, 1_500_000),
    logoLum: typeof o.logoLum === "number" && o.logoLum >= 0 && o.logoLum <= 1 ? o.logoLum : null,
    mark: (str(o.mark, 3).trim() || monogram(name)).slice(0, 3),
    image: img(o.image, 3_000_000),
    imageCutout: o.imageCutout === true,
    surface: o.surface === "gradient" ? "gradient" : "flat",
    radius: typeof o.radius === "number" && Number.isFinite(o.radius) ? Math.max(0, Math.min(32, Math.round(o.radius))) : e.radius,
  };
}

export const monogram = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "•";

function post(v: unknown): LinkedInPost {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return { title: str(o.title, 140), body: str(o.body, 300), value: str(o.value, 40), caption: str(o.caption, 1300) };
}

export function normalizeOnePager(v: unknown): OnePager {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return {
    eyebrow: str(o.eyebrow, 60),
    headline: str(o.headline, 140),
    summary: str(o.summary, 500),
    problem: str(o.problem, 420),
    solution: str(o.solution, 420),
    features: items(o.features, 4),
    stats: items(o.stats, 3),
    quote: str(o.quote, 280),
    quoteName: str(o.quoteName, 60),
    quoteRole: str(o.quoteRole, 80),
    cta: str(o.cta, 140),
  };
}

export function normalizeComingSoon(v: unknown): ComingSoon {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return { eyebrow: str(o.eyebrow, 60), headline: str(o.headline, 120), sub: str(o.sub, 260), launch: str(o.launch, 60), cta: str(o.cta, 40), features: items(o.features, 3), note: str(o.note, 160) };
}

export function normalizeLinkedIn(v: unknown): LinkedIn {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return { headline: str(o.headline, 100), tagline: str(o.tagline, 140), announce: post(o.announce), stat: post(o.stat), quote: post(o.quote) };
}

export function normalizeProject(v: unknown): Project {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const brand = normalizeBrand(o.brand);
  const draft = draftCopy(brand);
  const deck = Array.isArray(o.deck) && o.deck.length ? o.deck.slice(0, 20).map(normalizeSlide) : draft.deck;
  return {
    v: 1,
    brand,
    deck,
    onePager: o.onePager ? normalizeOnePager(o.onePager) : draft.onePager,
    comingSoon: o.comingSoon ? normalizeComingSoon(o.comingSoon) : draft.comingSoon,
    linkedin: o.linkedin ? normalizeLinkedIn(o.linkedin) : draft.linkedin,
  };
}

/* ───────────── "To fill in" ───────────── */
export const PH = /\[\[([^\]]{1,80})\]\]/g;

export type Gap = { kit: "deck" | "onePager" | "comingSoon" | "linkedin"; page: number; label: string };

/** Every placeholder across the project, with where it lives. */
export function gaps(p: Project): Gap[] {
  const out: Gap[] = [];
  const scan = (kit: Gap["kit"], page: number, v: unknown) => {
    const txt = JSON.stringify(v);
    for (const m of txt.matchAll(PH)) out.push({ kit, page, label: m[1] });
  };
  p.deck.forEach((s, i) => scan("deck", i, s));
  scan("onePager", 0, p.onePager);
  scan("comingSoon", 0, p.comingSoon);
  const li = p.linkedin;
  scan("linkedin", 0, { h: li.headline, t: li.tagline });
  scan("linkedin", 4, li.announce);
  scan("linkedin", 5, li.stat);
  scan("linkedin", 6, li.quote);
  return out;
}

/* ───────────── Local draft (no AI) ───────────── */
const sentence = (s: string) => s.trim().replace(/\s+/g, " ").replace(/[.\s]*$/, ".");
const firstSentence = (s: string) => (s.match(/[^.!?]+[.!?]/)?.[0] ?? s).trim();

/**
 * A complete, honest first draft built only from what the brand form says.
 * Facts we don't know stay as [[placeholders]] instead of being invented.
 */
export function draftCopy(b: Brand): Pick<Project, "deck" | "onePager" | "comingSoon" | "linkedin"> {
  const name = b.name || "Your company";
  const tagline = b.tagline || "[[One-line tagline]]";
  const what = b.description ? sentence(b.description) : `${name} [[does what, for whom]].`;
  const who = b.audience || "[[your audience]]";
  const short = firstSentence(what);
  const S = (type: SlideType, x: Partial<Slide>): Slide => ({ id: uid(), type, tone: defaultTone(type), eyebrow: "", title: "", body: "", items: [], note: "", ...x });
  const deck: Slide[] = [
    S("cover", { eyebrow: b.industry || "Company overview", title: name, body: tagline, note: `[[Presenter name]] · ${new Date().getFullYear()}` }),
    S("problem", {
      eyebrow: "The problem",
      title: `${who[0]?.toUpperCase() ?? ""}${who.slice(1)} deserve better than the status quo`,
      items: [
        { label: "[[Pain point one]]", value: "01", text: "[[What it costs them today — time, money or risk]]" },
        { label: "[[Pain point two]]", value: "02", text: "[[Why existing tools fall short]]" },
        { label: "[[Pain point three]]", value: "03", text: "[[What happens if nothing changes]]" },
      ],
    }),
    S("solution", {
      eyebrow: "Our answer",
      title: tagline,
      body: what,
      items: [
        { label: "[[Pillar one]]", value: "", text: "[[How it works in one line]]" },
        { label: "[[Pillar two]]", value: "", text: "[[The benefit customers feel]]" },
        { label: "[[Pillar three]]", value: "", text: "[[What makes it hard to copy]]" },
      ],
    }),
    S("product", { eyebrow: "Product", title: `Inside ${name}`, body: short, items: [{ label: "[[Feature]]", value: "", text: "[[What it does]]" }, { label: "[[Feature]]", value: "", text: "[[What it does]]" }, { label: "[[Feature]]", value: "", text: "[[What it does]]" }] }),
    S("how", { eyebrow: "How it works", title: "Up and running in three steps", items: [{ label: "Connect", value: "01", text: "[[First step]]" }, { label: "Configure", value: "02", text: "[[Second step]]" }, { label: "Grow", value: "03", text: "[[Outcome]]" }] }),
    S("market", { eyebrow: "Market", title: "A large and growing opportunity", items: [{ label: "TAM", value: "[[$X B]]", text: "[[Total addressable market]]" }, { label: "SAM", value: "[[$X B]]", text: "[[Serviceable market]]" }, { label: "SOM", value: "[[$X M]]", text: "[[Obtainable in 3 years]]" }] }),
    S("traction", { eyebrow: "Traction", title: "Early signals are strong", items: [{ label: "[[Customers]]", value: "[[000]]", text: "" }, { label: "[[Monthly growth]]", value: "[[00%]]", text: "" }, { label: "[[Retention]]", value: "[[00%]]", text: "" }] }),
    S("business", { eyebrow: "Business model", title: "Simple pricing that scales with value", items: [{ label: "Starter", value: "[[$0]]", text: "[[Who it's for]]" }, { label: "Team", value: "[[$00/mo]]", text: "[[Who it's for]]" }, { label: "Enterprise", value: "Custom", text: "[[Who it's for]]" }] }),
    S("competition", { eyebrow: "Landscape", title: `Where ${name} fits`, note: "Simple → Powerful | Generic → Built for the job", items: [{ label: name, value: "82,80", text: "" }, { label: "[[Competitor A]]", value: "30,65", text: "" }, { label: "[[Competitor B]]", value: "70,28", text: "" }, { label: "[[Competitor C]]", value: "22,22", text: "" }] }),
    S("team", { eyebrow: "Team", title: "The people building it", items: [{ label: "[[Name]]", value: "[[CEO]]", text: "[[Previously …]]" }, { label: "[[Name]]", value: "[[CTO]]", text: "[[Previously …]]" }, { label: "[[Name]]", value: "[[Role]]", text: "[[Previously …]]" }] }),
    S("roadmap", { eyebrow: "Roadmap", title: "What comes next", items: [{ label: "[[Milestone]]", value: "[[Q1]]", text: "" }, { label: "[[Milestone]]", value: "[[Q2]]", text: "" }, { label: "[[Milestone]]", value: "[[Q3]]", text: "" }, { label: "[[Milestone]]", value: "[[Q4]]", text: "" }] }),
    S("ask", { eyebrow: "The ask", title: "Raising [[$X M]] to [[goal]]", items: [{ label: "Product", value: "[[40%]]", text: "" }, { label: "Go to market", value: "[[35%]]", text: "" }, { label: "Operations", value: "[[25%]]", text: "" }] }),
    S("closing", { eyebrow: "Thank you", title: tagline, body: [b.website, b.email].filter(Boolean).join("  ·  ") || "[[website]]  ·  [[email]]" }),
  ];
  const onePager: OnePager = {
    eyebrow: b.industry || "Company overview",
    headline: tagline,
    summary: what,
    problem: `${who[0]?.toUpperCase() ?? ""}${who.slice(1)} [[face what problem, and what it costs them]].`,
    solution: `${name} [[solves it how — the one-sentence mechanism]].`,
    features: [
      { label: "[[Feature]]", value: "", text: "[[Benefit in one line]]" },
      { label: "[[Feature]]", value: "", text: "[[Benefit in one line]]" },
      { label: "[[Feature]]", value: "", text: "[[Benefit in one line]]" },
    ],
    stats: [
      { label: "[[Metric]]", value: "[[00]]", text: "" },
      { label: "[[Metric]]", value: "[[00%]]", text: "" },
      { label: "[[Metric]]", value: "[[0×]]", text: "" },
    ],
    quote: "[[A short customer quote]]",
    quoteName: "[[Name]]",
    quoteRole: "[[Role, Company]]",
    cta: [b.website, b.email].filter(Boolean).join(" · ") || "[[website · email]]",
  };
  const comingSoon: ComingSoon = {
    eyebrow: "Coming soon",
    headline: tagline,
    sub: short,
    launch: "[[Launch date]]",
    cta: "Join the waitlist",
    features: [
      { label: "[[Benefit]]", value: "01", text: "[[One line]]" },
      { label: "[[Benefit]]", value: "02", text: "[[One line]]" },
      { label: "[[Benefit]]", value: "03", text: "[[One line]]" },
    ],
    note: "No spam. One email when we launch.",
  };
  const linkedin: LinkedIn = {
    headline: tagline,
    tagline: b.industry ? `${b.industry} · ${b.website || name}` : b.website || name,
    announce: { title: `Introducing ${name}`, body: short, value: "", caption: `Today we're introducing ${name}. ${what}\n\n[[What you want readers to do next]]` },
    stat: { title: "[[What the number measures]]", body: "[[Context for the number]]", value: "[[00%]]", caption: "[[The story behind this number]]" },
    quote: { title: "[[A short customer quote]]", body: "[[Name, Role at Company]]", value: "", caption: "[[Why this feedback matters to us]]" },
  };
  return { deck, onePager, comingSoon, linkedin };
}

/* ───────────── Sample brands ───────────── */
export const sampleBrands: Brand[] = [
  normalizeBrand({
    name: "Northwind",
    tagline: "Logistics data, finally in one place",
    description: "Northwind connects carriers, warehouses and ERPs into one live view of every shipment, so operations teams catch delays before customers do.",
    industry: "Supply-chain software",
    audience: "operations teams at mid-size retailers",
    voice: "Calm, precise, practical",
    website: "northwind.example",
    email: "hello@northwind.example",
    notes: "Seed round closed 2026. 40 pilot customers. 18% fewer late deliveries in pilots.",
    colors: { primary: "#1F3A5F", secondary: "#9CC5E0", accent: "#F2A541", ink: "#101820", paper: "#F6F4EF" },
    fonts: { heading: "Sora", body: "Inter" },
    radius: 10,
  }),
  normalizeBrand({
    name: "Pebble",
    tagline: "A calmer way to learn a language",
    description: "Pebble is a mobile app that teaches languages through ten-minute stories read aloud by native speakers, adapting to what each learner already knows.",
    industry: "Consumer education",
    audience: "busy adults learning a second language",
    voice: "Warm, playful, encouraging",
    website: "pebble.example",
    email: "team@pebble.example",
    colors: { primary: "#3FB27F", secondary: "#FFD166", accent: "#EF476F", ink: "#1B2A2F", paper: "#FFFBF2" },
    fonts: { heading: "Nunito", body: "Nunito" },
    radius: 24,
  }),
];

export function newProject(brand: Brand = emptyBrand): Project {
  return { v: 1, brand, ...draftCopy(brand) };
}
