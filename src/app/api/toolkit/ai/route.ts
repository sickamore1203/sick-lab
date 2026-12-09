import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { connection } from "next/server";
import type { z } from "zod";
import { BrandOut, ComingSoonOut, DeckOut, LinkedInOut, OnePagerOut, SlideOut } from "@/lib/toolkit/schema";
import { checkAccess, json, locked } from "@/lib/toolkit/server";

export const maxDuration = 300;

const MODEL = process.env.TOOLKIT_MODEL || "claude-opus-5-5";
const MAX_BODY = 250_000;
/** brand books send page pictures along */
const MAX_BODY_IMAGES = 4_000_000;

type Kit = "deck" | "onePager" | "comingSoon" | "linkedin";
const kitSchema = { deck: DeckOut, onePager: OnePagerOut, comingSoon: ComingSoonOut, linkedin: LinkedInOut } as const;

export async function GET(req: Request) {
  await connection();
  const denied = checkAccess(req);
  const enabled = !!process.env.ANTHROPIC_API_KEY;
  return json({ enabled, model: enabled ? MODEL : null, locked: locked(), ok: !denied });
}

/* ───────────── prompts ───────────── */

const RULES = `You are the copywriter and layout director inside a brand kit tool.

Ground rules — follow them exactly:
- Use only facts present in the brand profile, the notes and the source material. Never invent numbers, metrics, prices, dates, customer names, quotes, testimonials, team members, investors, competitors or awards.
- Wherever a fact is needed but missing, write a placeholder in double square brackets with a short label of what belongs there, e.g. [[Monthly active users]], [[Launch date]], [[CTO name]]. A placeholder can sit inside a sentence. The user fills these in later, so a clearly marked gap is always better than a plausible guess.
- Write like a sharp human copywriter: concrete, specific, short. No buzzword soup, no exclamation marks, no emoji, no hashtags inside designs.
- Headlines: at most about 9 words. Body copy: at most about 40 words per field unless a field says otherwise.
- Match the brand voice described in the profile.
- Use an empty string for any field that the layout does not need.`;

const DECK_GUIDE = `Write a pitch deck of 10 to 14 slides. Choose which slide types to use and their order so the story fits this company. The first slide must be "cover" and the last "closing". Each type uses the fields like this:
- cover: eyebrow = category, title = company name, body = tagline, note = presenter line like "[[Presenter name]] · [[Date]]".
- agenda: title, items = 3–6 sections (label only).
- problem: title, items = 3 pain points (label = pain, text = cost or consequence, value = "01".."03").
- solution: title, body = the mechanism in one or two sentences, items = 3 pillars (label, text).
- product: title, body, items = 3–4 features (label, text).
- how: title, items = 3–4 steps (value = "01".., label = step, text = detail).
- market: title, items = exactly 3 (label = TAM / SAM / SOM, value = amount, text = definition).
- traction: title, items = 3–4 metrics (value = the number, label = what it measures).
- business: title, body optional, items = 2–3 pricing tiers or revenue streams (label, value = price, text = who it is for).
- competition: title, note = "low x → high x | low y → high y" axis labels, items = this company first then 2–4 alternatives (label = name, value = "x,y" coordinates 0–100 where higher is better on both axes).
- team: title, items = 2–4 people (label = name, value = role, text = previous experience).
- roadmap: title, items = 3–5 milestones (value = when, label = milestone).
- quote: title = the quote itself, note = "Name, Role at Company".
- ask: title = the raise, body optional, items = 2–4 uses of funds (label, value = share).
- section: eyebrow = section number, title = section name. Use at most two.
- closing: eyebrow, title = closing line, body = website and email.
Tones: "brand" uses the brand colour as background (good for cover, closing, one standout slide), "dark" for emphasis (quote, ask, section), "light" for most content. Avoid more than two dark or brand slides in a row.`;

const BRAND_GUIDE = `Your task now is to build a brand profile from the material provided. Prefer what the source states; keep the existing profile's values when the source says nothing better. For fields with no evidence, write a sensible neutral description rather than invented facts; never invent metrics.

Name: the company or product the material is about, spelled as the brand writes it. A document title such as "Brand Guideline" or "Mini brand book" is not the name.

Business: tagline, description, industry and audience describe the company's business — what it sells, to whom and why — as the material states it (look for "What is …", "About", mission, positioning, "In one line", product and feature wording). Never describe the brand book or the brand identity itself, and never infer the field from the name or the colours alone. industry is a short category in the market's own words, e.g. "AI security" or "Cybersecurity". Use the brand's own one-liner as the tagline when it has one.

Colours: when the book specifies colours, use its exact hex values; never introduce a hue the brand doesn't use. The kit uses each role like this, so pick by role, not by how often a colour appears:
- primary: fills the brand pages (cover, closing, standout slides) and marks key words. Use the colour the brand puts on its own branded surfaces and calls its main brand colour.
- secondary: soft supporting fills and charts; a tint or companion of primary that the brand uses.
- accent: small highlights (numbers, chips, rules, buttons) on light and dark pages. It must look clearly different from primary: take the brand's secondary or "energy" colour if it has one, otherwise a deeper or lighter shade of primary.
- ink: the dark colour the brand uses for text and dark backgrounds (it also fills the dark pages). Very dark.
- paper: the light background the brand uses (its white or light neutral). Very light.
surface: "gradient" when the brand's own covers and hero areas run as a gradient from the primary colour into the dark colour; "flat" otherwise.

Fonts: the detected fonts are the ones embedded in the file, which is often just the layout font of the document. Prefer the typefaces the material names as the brand's own. When a named typeface isn't in the allowed list, choose the closest one in shape (geometric, grotesque, humanist, serif, rounded).`;

const PAGES_GUIDE = `Pictures of the brand book's pages come first, each labelled with its page number. Read them as a designer would: the logo, colour swatches and their roles, type specimens, graphic elements, key visuals and examples of the brand in use. Give the logo and visual regions on these pictures in thousandths of the picture's width and height. A region may be loose (empty margin is trimmed automatically) but must not cut into the artwork or include anything else such as captions, labels, panel edges or other elements.`;

const KIT_GUIDE: Record<Kit, string> = {
  deck: DECK_GUIDE,
  onePager: `Write a one-page A4 company overview. eyebrow = category; headline ≤ 9 words; summary = 2–3 sentences; problem and solution = 2 sentences each; features = exactly 3 (label, text); stats = exactly 3 (value = number, label = what it measures); quote with quoteName and quoteRole; cta = how to get in touch (website, email).`,
  comingSoon: `Write a coming-soon landing page. eyebrow (e.g. "Coming soon"); headline ≤ 8 words; sub = one or two sentences; launch = launch date or season; cta = button label for joining a waitlist (2–4 words); features = exactly 3 short benefits (value = "01".."03", label, text); note = one reassuring line under the form.`,
  linkedin: `Write a LinkedIn kit. headline = banner headline ≤ 7 words; tagline = banner sub-line ≤ 10 words. Three post designs, each with title (the big text on the image), body (small supporting line), value (the large number for the stat post, empty otherwise) and caption (the post text published with the image, 40–120 words, line breaks allowed, at most 3 hashtags at the end):
- announce: introducing the company or its latest news.
- stat: one striking number (value) and what it means.
- quote: a customer or founder quote as title, body = "Name, Role".`,
};

const brandProfile = (b: Record<string, unknown>) =>
  JSON.stringify(
    {
      name: b.name,
      tagline: b.tagline,
      description: b.description,
      industry: b.industry,
      audience: b.audience,
      voice: b.voice,
      website: b.website,
      email: b.email,
      notes: b.notes,
    },
    null,
    1,
  );

const langLine = (b: Record<string, unknown>) =>
  b.language === "Vietnamese" ? "Write every piece of copy in natural Vietnamese (with full diacritics). Keep brand and product names as they are." : "Write every piece of copy in English.";

/* ───────────── handler ───────────── */

export async function POST(req: Request) {
  const denied = checkAccess(req);
  if (denied) return denied;
  if (!process.env.ANTHROPIC_API_KEY) return json({ error: "AI is not configured on this deployment.", code: "disabled" }, 503);

  const raw = await req.text();
  if (raw.length > MAX_BODY_IMAGES || (raw.length > MAX_BODY && !raw.includes('"action":"brand"'))) return json({ error: "Request too large." }, 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "Invalid JSON." }, 400);
  }
  const brand = (body.brand && typeof body.brand === "object" ? body.brand : {}) as Record<string, unknown>;
  const action = body.action;

  try {
    if (action === "brand") {
      const source = typeof body.source === "string" ? body.source.slice(0, 40_000) : "";
      const pages = pageImages(body.pages);
      const content: Anthropic.Beta.BetaContentBlockParam[] = [];
      for (const p of pages) content.push({ type: "text", text: `Page ${p.page}:` }, { type: "image", source: { type: "base64", media_type: "image/jpeg", data: p.data } });
      content.push({
        type: "text",
        text: `Existing profile:\n${brandProfile(brand)}\nExisting colours: ${JSON.stringify(brand.colors ?? {})}\n\nSource material:\n${source || "(none — work from the profile)"}\n\n${langLine(brand)}`,
      });
      const out = await ask(BrandOut, `${RULES}\n\n${BRAND_GUIDE}${pages.length ? `\n\n${PAGES_GUIDE}` : ""}`, content, pages.length ? "high" : "medium");
      return json({ brand: out });
    }

    if (action === "copy") {
      const kit = body.kit as Kit;
      if (!(kit in kitSchema)) return json({ error: "Unknown kit." }, 400);
      const out = await ask(kitSchema[kit], `${RULES}\n\n${KIT_GUIDE[kit]}`, `Brand profile:\n${brandProfile(brand)}\n\n${langLine(brand)}`, kit === "deck" ? "high" : "medium");
      return json({ kit, content: out });
    }

    if (action === "revise") {
      const kit = body.kit as Kit;
      if (!(kit in kitSchema)) return json({ error: "Unknown kit." }, 400);
      const instruction = typeof body.instruction === "string" ? body.instruction.slice(0, 2000).trim() : "";
      if (!instruction) return json({ error: "Tell the AI what to change." }, 400);
      const slide = kit === "deck" && body.slide && typeof body.slide === "object";
      const schema = slide ? SlideOut : kitSchema[kit];
      const context = slide && Array.isArray(body.outline) ? `\nThe deck around it (slide titles in order): ${JSON.stringify(body.outline.slice(0, 20))}` : "";
      const out = await ask(
        schema,
        `${RULES}\n\n${KIT_GUIDE[kit]}\n\nYou are revising existing copy. Apply the user's instruction, keep everything they did not ask to change, keep placeholders that are still unknown, and replace a placeholder only when the instruction or the notes supply the fact.${slide ? " Return the single revised slide; you may change its type if the instruction asks for a different layout." : ""}`,
        `Brand profile:\n${brandProfile(brand)}\n${context}\n\nCurrent ${slide ? "slide" : "content"}:\n${JSON.stringify(slide ? body.slide : body.current).slice(0, 60_000)}\n\nInstruction: ${instruction}\n\n${langLine(brand)}`,
        "medium",
      );
      return json({ kit, content: out, slide: !!slide });
    }

    return json({ error: "Unknown action." }, 400);
  } catch (e) {
    return failure(e);
  }
}

const client = () => new Anthropic();

/** Page pictures from a brand book: JPEG data URLs, at most 12, each of a sane size. */
function pageImages(v: unknown) {
  if (!Array.isArray(v)) return [];
  const out: { page: number; data: string }[] = [];
  for (const x of v.slice(0, 12)) {
    const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
    const m = typeof o.url === "string" ? o.url.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/) : null;
    const page = Number(o.page);
    if (m && m[1].length < 700_000 && Number.isInteger(page) && page > 0) out.push({ page, data: m[1] });
  }
  return out;
}

async function ask<T extends z.ZodType>(schema: T, system: string, user: string | Anthropic.Beta.BetaContentBlockParam[], effort: "medium" | "high"): Promise<z.infer<T>> {
  const msg = await client().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    thinking: { type: "adaptive" },
    output_config: { format: betaZodOutputFormat(schema), effort },
    system,
    messages: [{ role: "user", content: user }],
  });
  if (msg.stop_reason === "refusal") throw new Refused();
  if (msg.stop_reason === "max_tokens") throw new Error("The answer was cut off. Try a shorter brief.");
  if (msg.parsed_output == null) throw new Error("The AI returned something unreadable. Try again.");
  return msg.parsed_output as z.infer<T>;
}

class Refused extends Error {}

function failure(e: unknown) {
  if (e instanceof Refused) return json({ error: "The AI declined this request. Try rewording the brief." }, 422);
  if (e instanceof Anthropic.AuthenticationError) return json({ error: "The API key on the server is invalid." }, 502);
  if (e instanceof Anthropic.RateLimitError) return json({ error: "The AI is busy (rate limit). Wait a moment and try again." }, 429);
  if (e instanceof Anthropic.APIError) return json({ error: `AI request failed (${e.status ?? "network"}).` }, 502);
  return json({ error: e instanceof Error ? e.message : "Something went wrong." }, 500);
}
