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
