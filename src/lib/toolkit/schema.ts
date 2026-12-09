import { z } from "zod";
import { fontNames } from "./fonts";
import { slideTypes } from "./types";

/*
 * Shapes the model must return. No length or count constraints here: structured outputs
 * strip them from the schema sent to the API and would then reject otherwise good answers.
 * Lengths and counts are clamped afterwards by normalize*() in defaults.ts.
 */

const item = z.object({
  label: z.string().describe("Short label or name"),
  value: z.string().describe("A number, metric, step number, price, role or coordinate; empty string if not needed"),
  text: z.string().describe("One supporting line; empty string if not needed"),
});

const region = z.object({
  page: z.number().describe("Page number, as labelled above the page images; 0 when no page shows it"),
  x: z.number().describe("Left edge, in thousandths of that page image's width (0–1000)"),
  y: z.number().describe("Top edge, in thousandths of that page image's height (0–1000)"),
  w: z.number().describe("Width, in thousandths of the page image's width"),
  h: z.number().describe("Height, in thousandths of the page image's height"),
});

export const BrandOut = z.object({
  name: z.string(),
  tagline: z.string().describe("Under 8 words"),
  description: z.string().describe("Two or three plain sentences: what it is, for whom, why it matters"),
  industry: z.string(),
  audience: z.string().describe("Who buys or uses it, lowercase noun phrase"),
  voice: z.string().describe("Three adjectives describing the brand voice"),
  facts: z.string().describe("Concrete facts the source states outright (metrics, customers, funding, dates, team, locations, contact details), one per line; empty string if none"),
  colors: z.object({
    primary: z.string().describe("#RRGGBB main brand colour"),
    secondary: z.string().describe("#RRGGBB supporting colour"),
    accent: z.string().describe("#RRGGBB highlight colour"),
    ink: z.string().describe("#RRGGBB near-black text colour"),
    paper: z.string().describe("#RRGGBB near-white background colour"),
  }),
  fonts: z.object({ heading: z.enum(fontNames), body: z.enum(fontNames) }),
  surface: z.enum(["flat", "gradient"]).describe("gradient when the brand's own surfaces (covers, hero, brand moments) are a gradient running from the primary colour into the dark ink colour; flat otherwise"),
  logo: region.describe("Where the cleanest full logo (symbol + wordmark as a lockup, or the wordmark alone) appears on a plain flat background, with generous empty margin around it but no other element inside the box; page 0 if none"),
  visual: region.describe("Where the brand's key visual appears best on its own: its signature illustration, 3D object, graphic element or hero image, without text, logos, captions or UI around it; prefer an instance on a plain background; page 0 if none"),
});

export const SlideOut = z.object({
  type: z.enum(slideTypes),
  tone: z.enum(["light", "dark", "brand"]),
  eyebrow: z.string(),
  title: z.string(),
  body: z.string(),
  items: z.array(item),
  note: z.string(),
});

export const DeckOut = z.object({ slides: z.array(SlideOut) });

export const OnePagerOut = z.object({
  eyebrow: z.string(),
  headline: z.string(),
  summary: z.string(),
  problem: z.string(),
  solution: z.string(),
  features: z.array(item),
  stats: z.array(item),
  quote: z.string(),
  quoteName: z.string(),
  quoteRole: z.string(),
  cta: z.string(),
});

export const ComingSoonOut = z.object({
  eyebrow: z.string(),
  headline: z.string(),
  sub: z.string(),
  launch: z.string(),
  cta: z.string(),
  features: z.array(item),
  note: z.string(),
});

const post = z.object({ title: z.string(), body: z.string(), value: z.string(), caption: z.string() });
export const LinkedInOut = z.object({ headline: z.string(), tagline: z.string(), announce: post, stat: post, quote: post });
