import { connection } from "next/server";
import { safeFetch } from "@/lib/toolkit/netGuard";
import { checkAccess, json } from "@/lib/toolkit/server";
import type { SourceSignals } from "@/lib/toolkit/types";

export const maxDuration = 30;

/* GET ?url=… → brand signals read from a public website (title, copy, palette, fonts, logo). */

const decode = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
const clean = (s: string) => decode(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const attr = (tag: string, name: string) => tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"))?.slice(2).find((x) => x != null);

function meta(html: string, key: string) {
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    const t = m[0];
    const k = (attr(t, "property") ?? attr(t, "name") ?? "").toLowerCase();
    if (k === key) return decode(attr(t, "content") ?? "").trim();
  }
  return "";
}

function hex(raw: string): string | null {
  const s = raw.trim().toLowerCase();
  let m = s.match(/^#([0-9a-f]{3})$/);
  if (m) return ("#" + m[1].split("").map((c) => c + c).join("")).toUpperCase();
  m = s.match(/^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/);
  if (m) return ("#" + m[1]).toUpperCase();
  m = s.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+([\d.]+%?))?\s*\)$/);
  if (m) {
    if (m[4] != null && parseFloat(m[4]) < (m[4].endsWith("%") ? 50 : 0.5)) return null;
    return "#" + [m[1], m[2], m[3]].map((v) => Math.min(255, Number(v)).toString(16).padStart(2, "0")).join("").toUpperCase();
  }
  return null;
}

const COLOR = /#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba?\([^)]{5,40}\)/g;
const GENERIC_FONTS = /^(inherit|initial|unset|sans-serif|serif|monospace|system-ui|-apple-system|blinkmacsystemfont|ui-sans-serif|ui-serif|ui-monospace|segoe ui|roboto|helvetica neue|helvetica|arial|apple color emoji|segoe ui emoji|segoe ui symbol|noto color emoji|var\(.*)$/i;

function scanCss(css: string, colors: Map<string, { w: number; named?: string }>, fonts: Map<string, number>, base: number) {
  // brand-named custom properties count most
  for (const m of css.matchAll(/--([\w-]*(?:primary|brand|accent|secondary|main|highlight)[\w-]*)\s*:\s*([^;}]+)/gi)) {
    const h = hex(m[2]);
    if (!h) continue;
    const c = colors.get(h) ?? { w: 0 };
    c.w += 40 * base;
    c.named ??= m[1].toLowerCase();
    colors.set(h, c);
  }
  for (const m of css.matchAll(COLOR)) {
    const h = hex(m[0]);
    if (!h) continue;
    const c = colors.get(h) ?? { w: 0 };
    c.w += base;
    colors.set(h, c);
  }
  for (const m of css.matchAll(/font-family\s*:\s*([^;}]+)/gi)) {
    for (const part of m[1].split(",").slice(0, 2)) {
      const f = part.replace(/["']/g, "").replace(/!important/, "").trim();
      if (!f || GENERIC_FONTS.test(f) || f.length > 40 || /^__/.test(f)) continue;
      fonts.set(f.replace(/_Fallback.*$|Fallback$/i, "").trim(), (fonts.get(f) ?? 0) + base);
    }
  }
}

async function dataUrl(src: string, maxBytes: number) {
  try {
    const r = await safeFetch(src, { maxBytes, accept: "image/*", timeoutMs: 6000 });
    if (r.truncated || !/^image\/(png|jpe?g|webp|gif|svg\+xml)$/.test(r.type)) return null;
    return `data:${r.type};base64,${r.buf.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  await connection();
  const denied = checkAccess(req);
  if (denied) return denied;
  let target = new URL(req.url).searchParams.get("url")?.trim() ?? "";
  if (!target) return json({ error: "Add a website address." }, 400);
  if (!/^https?:\/\//i.test(target)) target = "https://" + target;
  let page;
  try {
    page = await safeFetch(target, { maxBytes: 1_500_000, accept: "text/html,application/xhtml+xml" });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Could not open that website." }, 400);
  }
  if (!/html|xml|text\/plain/.test(page.type)) return json({ error: "That link is not a web page." }, 400);
  const html = page.buf.toString("utf8");
  const base = page.url;
  const abs = (u?: string) => {
    if (!u) return null;
    try {
      const x = new URL(decode(u), base);
      return x.protocol === "http:" || x.protocol === "https:" ? x.href : null;
    } catch {
      return null;
    }
  };

  const colors = new Map<string, { w: number; named?: string }>();
  const fonts = new Map<string, number>();
  const theme = hex(meta(html, "theme-color"));
  if (theme) colors.set(theme, { w: 400, named: "theme-color" });

  for (const m of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) scanCss(m[1], colors, fonts, 2);
  for (const m of html.matchAll(/\bstyle\s*=\s*"([^"]{1,600})"/gi)) scanCss(m[1], colors, fonts, 1);

  // Google Fonts links name families directly
  for (const m of html.matchAll(/fonts\.googleapis\.com\/css2?\?([^"'>\s]+)/gi)) {
    for (const f of decode(m[1]).matchAll(/family=([^:&]+)/g)) fonts.set(decodeURIComponent(f[1].replace(/\+/g, " ")), (fonts.get(f[1]) ?? 0) + 50);
  }

  const sheets = [...html.matchAll(/<link\b[^>]*>/gi)]
    .map((m) => m[0])
    .filter((t) => /stylesheet/i.test(attr(t, "rel") ?? ""))
    .map((t) => abs(attr(t, "href")))
    .filter((u): u is string => !!u && !/fonts\.googleapis/.test(u))
    .slice(0, 4);
  await Promise.all(
    sheets.map(async (u) => {
      try {
        const r = await safeFetch(u, { maxBytes: 600_000, accept: "text/css", timeoutMs: 6000 });
        scanCss(r.buf.toString("utf8"), colors, fonts, 1);
      } catch {
        /* a stylesheet we can't read is fine */
      }
    }),
  );

  // logo: an <img>/<svg> that calls itself a logo, then touch icons
  let logo: string | null = null;
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const logoImg = imgs.find((t) => /logo|brand/i.test(`${attr(t, "class") ?? ""} ${attr(t, "id") ?? ""} ${attr(t, "alt") ?? ""} ${attr(t, "src") ?? ""}`));
  const logoSrc = logoImg ? abs(attr(logoImg, "src") ?? attr(logoImg, "data-src")) : null;
  if (logoSrc) logo = await dataUrl(logoSrc, 600_000);
  if (!logo) {
    const svg = html.match(/<svg\b[^>]*(?:logo|brand)[^>]*>[\s\S]{20,60000}?<\/svg>/i)?.[0] ?? html.match(/<a\b[^>]*(?:logo|brand|home)[^>]*>\s*(<svg\b[\s\S]{20,60000}?<\/svg>)/i)?.[1];
    if (svg && !/<script|on\w+\s*=/i.test(svg)) {
      const s = /xmlns=/.test(svg) ? svg : svg.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
      logo = `data:image/svg+xml;base64,${Buffer.from(s).toString("base64")}`;
    }
  }
  if (!logo) {
    const icons = [...html.matchAll(/<link\b[^>]*>/gi)]
      .map((m) => m[0])
      .filter((t) => /icon/i.test(attr(t, "rel") ?? ""))
      .map((t) => ({ href: abs(attr(t, "href")), size: parseInt(attr(t, "sizes") ?? "0") || (/apple/i.test(attr(t, "rel") ?? "") ? 180 : /\.svg/i.test(attr(t, "href") ?? "") ? 512 : 32) }))
      .filter((x) => x.href && !/\.ico(\?|$)/i.test(x.href))
      .sort((a, b) => b.size - a.size);
    if (icons[0] && icons[0].size >= 96) logo = await dataUrl(icons[0].href!, 400_000);
  }
  const ogImage = abs(meta(html, "og:image") || meta(html, "twitter:image"));
  const image = ogImage ? await dataUrl(ogImage, 2_500_000) : null;

  const body = html.replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, " ");
  const headings = [...body.matchAll(/<h([1-3])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => clean(m[2])).filter((t) => t.length > 2 && t.length < 200);
  const paras = [...body.matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => clean(m[2])).filter((t) => t.length > 30 && t.length < 600);
  const text = [...new Set([...headings.slice(0, 20), ...paras.slice(0, 40)])].join("\n").slice(0, 8000);

  const signals: SourceSignals = {
    kind: "website",
    url: base.href,
    title: clean(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").slice(0, 200),
    description: (meta(html, "description") || meta(html, "og:description")).slice(0, 500),
    siteName: (meta(html, "og:site_name") || meta(html, "application-name")).slice(0, 80),
    headline: headings[0]?.slice(0, 160),
    colors: [...colors.entries()]
      .map(([h, c]) => ({ hex: h, weight: c.w, named: c.named }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 18),
    fonts: [...fonts.entries()].sort((a, b) => b[1] - a[1]).map(([f]) => f).slice(0, 6),
    text,
    logo,
    image,
  };
  return json(signals);
}
