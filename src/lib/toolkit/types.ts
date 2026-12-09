/**
 * Stealth Support Toolkit — data model.
 * A project is one brand plus the copy for four kits. Every page is rendered from this data,
 * so AI output, manual edits, brand files and exports all share one shape.
 *
 * Placeholders: any text may contain `[[label]]` — a fact nobody has supplied yet
 * (a metric, a name, a date). Templates highlight them and the studio lists them under "To fill in".
 */

export type Tone = "light" | "dark" | "brand";

export type Item = { label: string; value: string; text: string };

export const slideTypes = [
  "cover",
  "agenda",
  "problem",
  "solution",
  "product",
  "how",
  "market",
  "traction",
  "business",
  "competition",
  "team",
  "roadmap",
  "quote",
  "ask",
  "section",
  "closing",
] as const;
export type SlideType = (typeof slideTypes)[number];

export type Slide = {
  id: string;
  type: SlideType;
  tone: Tone;
  eyebrow: string;
  title: string;
  body: string;
  items: Item[];
  /** free slot: competition axes "x label | y label", cover presenter line, etc. */
  note: string;
};

export type OnePager = {
  eyebrow: string;
  headline: string;
  summary: string;
  problem: string;
  solution: string;
  features: Item[];
  stats: Item[];
  quote: string;
  quoteName: string;
  quoteRole: string;
  cta: string;
};

export type ComingSoon = {
  eyebrow: string;
  headline: string;
  sub: string;
  launch: string;
  cta: string;
  features: Item[];
  note: string;
};

export type LinkedInPost = { title: string; body: string; value: string; caption: string };

export type LinkedIn = {
  headline: string;
  tagline: string;
  announce: LinkedInPost;
  stat: LinkedInPost;
  quote: LinkedInPost;
};

export type Brand = {
  name: string;
  tagline: string;
  description: string;
  industry: string;
  audience: string;
  voice: string;
  language: "English" | "Vietnamese";
  website: string;
  email: string;
  /** facts the copywriter may use verbatim: metrics, team, funding, dates */
  notes: string;
  colors: { primary: string; secondary: string; accent: string; ink: string; paper: string };
  fonts: { heading: string; body: string };
  logo: string | null;
  /** average lightness of the logo (0–1), used to knock it out on dark pages */
  logoLum: number | null;
  /** 1–3 letter monogram used when there is no logo */
  mark: string;
  /** a hero / product image (data URL) */
  image: string | null;
  /** the image is a cut-out on a transparent background: show it whole, without a frame */
  imageCutout: boolean;
  /** brand pages: a flat primary fill, or a gradient from primary into ink */
  surface: "flat" | "gradient";
  radius: number;
};

export type Project = {
  v: 1;
  brand: Brand;
  deck: Slide[];
  onePager: OnePager;
  comingSoon: ComingSoon;
  linkedin: LinkedIn;
};

export type KitId = "deck" | "onePager" | "comingSoon" | "linkedin";

export const kits: { id: KitId; label: string; short: string }[] = [
  { id: "deck", label: "Pitch deck", short: "Deck" },
  { id: "onePager", label: "One-pager", short: "One-pager" },
  { id: "comingSoon", label: "Coming soon", short: "Coming soon" },
  { id: "linkedin", label: "LinkedIn kit", short: "LinkedIn" },
];

export type SourceSignals = {
  kind: "website" | "pdf" | "description";
  url?: string;
  title?: string;
  description?: string;
  siteName?: string;
  colors: { hex: string; weight: number; named?: string }[];
  fonts: string[];
  text: string;
  logo?: string | null;
  image?: string | null;
  /** what the company does, as a brand book states it */
  tagline?: string;
  industry?: string;
  /** largest type on the first page of a brand book */
  headline?: string;
  /** page renders (JPEG data URLs) the AI can look at, brand books only */
  shots?: { page: number; url: string }[];
};
