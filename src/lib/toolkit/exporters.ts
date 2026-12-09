"use client";

import { strToU8, zipSync } from "fflate";
import { googleFontsUrl, stack, weight } from "./fonts";
import { pageTheme, rgba } from "./theme";
import type { Project } from "./types";

/* ───────────── fonts embedded for rasterising ───────────── */

const fontCache = new Map<string, Promise<string>>();
const KEEP_SUBSETS = /\/\*\s*(latin|latin-ext|vietnamese)\s*\*\//;

/** Google Fonts CSS with the latin + vietnamese woff2 files inlined as data URLs. */
export function fontEmbedCSS(names: string[]) {
  const url = googleFontsUrl(names);
  if (!url) return Promise.resolve("");
  let p = fontCache.get(url);
  if (!p) {
    p = (async () => {
      try {
        const css = await (await fetch(url)).text();
        const blocks = css.split(/(?=\/\*\s*[\w-]+\s*\*\/)/).filter((b) => KEEP_SUBSETS.test(b));
        const out = await Promise.all(
          blocks.map(async (b) => {
            const m = b.match(/url\((https:[^)]+)\)/);
            if (!m) return b;
            const buf = await (await fetch(m[1])).arrayBuffer();
            return b.replace(m[1], `data:font/woff2;base64,${toBase64(new Uint8Array(buf))}`);
          }),
        );
        return out.join("\n");
      } catch {
        return "";
      }
    })();
    fontCache.set(url, p);
  }
  return p;
}

function toBase64(u8: Uint8Array) {
  let s = "";
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s);
}

export async function pagePng(el: HTMLElement, w: number, h: number, scale: number, fontCss: string) {
  const { toBlob } = await import("html-to-image");
  const blob = await toBlob(el, { width: w, height: h, pixelRatio: scale, fontEmbedCSS: fontCss, cacheBust: false, style: { transform: "none" } });
  if (!blob) throw new Error("Could not render the page.");
  return blob;
}

/* ───────────── PDF ───────────── */

/** Image PDF — every page rasterised; looks identical everywhere. */
export async function rasterPdf(pages: { el: HTMLElement; w: number; h: number }[], fontCss: string, onStep?: (i: number) => void) {
  const { jsPDF } = await import("jspdf");
  const first = pages[0];
  const pdf = new jsPDF({ unit: "px", format: [first.w, first.h], orientation: first.w > first.h ? "landscape" : "portrait", hotfixes: ["px_scaling"], compress: true });
  for (let i = 0; i < pages.length; i++) {
    onStep?.(i);
    const { el, w, h } = pages[i];
    if (i) pdf.addPage([w, h], w > h ? "landscape" : "portrait");
    const png = await pagePng(el, w, h, 2, fontCss);
    const img = await blobToDataUrl(png);
    pdf.addImage(img, "PNG", 0, 0, w, h, undefined, "FAST");
  }
  return pdf.output("blob");
}

const blobToDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });

/**
 * Vector PDF with real, selectable text: the pages are printed by the browser
 * ("Save as PDF" in the print dialog), one page per board at its exact size.
 */
export async function printPages(pages: { el: HTMLElement; w: number; h: number }[], fonts: string[], title: string) {
  const { w, h } = pages[0];
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  const font = googleFontsUrl(fonts);
  doc.open();
  doc.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title>${font ? `<link rel="stylesheet" href="${font}">` : ""}
<style>@page{size:${w}px ${h}px;margin:0}html,body{margin:0;padding:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}.pg{width:${w}px;height:${h}px;overflow:hidden;break-after:page;page-break-after:always}.pg:last-child{break-after:auto;page-break-after:auto}</style></head><body>
${pages.map((p) => `<div class="pg">${p.el.outerHTML}</div>`).join("\n")}</body></html>`);
  doc.close();
  await new Promise((r) => setTimeout(r, 60));
  await doc.fonts.ready;
  await Promise.all([...doc.images].map((i) => (i.complete ? null : i.decode().catch(() => null))));
  frame.contentWindow!.focus();
  frame.contentWindow!.print();
  setTimeout(() => frame.remove(), 60_000);
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/* ───────────── PPTX: walk the rendered slide into native, editable shapes ───────────── */

function parseColor(c: string): { hex: string; alpha: number } | null {
  const m = c.match(/rgba?\(([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\)/);
  if (!m) return null;
  const a = m[4] == null ? 1 : Number(m[4]);
  if (a <= 0.01) return null;
  const hex = [m[1], m[2], m[3]].map((v) => Math.round(Number(v)).toString(16).padStart(2, "0")).join("").toUpperCase();
  return { hex, alpha: a };
}

const firstFamily = (f: string) => f.split(",")[0].replace(/["']/g, "").trim();

function isTextBlock(el: HTMLElement) {
  if (!el.innerText?.trim()) return false;
  for (const c of el.querySelectorAll<HTMLElement>("*")) {
    if (c.tagName === "BR") continue;
    if (getComputedStyle(c).display !== "inline") return false;
  }
  return true;
}

type Slide = import("pptxgenjs").default.Slide;

/** A vertical CSS linear-gradient painted to a PNG (PowerPoint backgrounds take pictures, not gradients). */
function gradientPng(css: string, w: number, h: number) {
  const stops = [...css.matchAll(/rgba?\(([^)]+)\)\s*([\d.]+)%/g)].map((m) => ({ color: `rgb(${m[1]})`, at: parseFloat(m[2]) / 100 }));
  if (stops.length < 2) return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  for (const s of stops) g.addColorStop(Math.min(1, Math.max(0, s.at)), s.color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  return c.toDataURL("image/png");
}

/** The same picture with every visible pixel set to one grey level (white or black logo). */
async function solidImage(src: string, level: number) {
  const img = new Image();
  img.src = src;
  try {
    await img.decode();
  } catch {
    return null;
  }
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) d.data[i] = d.data[i + 1] = d.data[i + 2] = level;
  ctx.putImageData(d, 0, 0);
  return c.toDataURL("image/png");
}

/** WebP pictures don't open in Keynote, Google Slides or older PowerPoint: hand them over as PNG */
const pngCache = new Map<string, Promise<string>>();
function slideSafe(src: string) {
  if (!src.startsWith("data:image/webp")) return Promise.resolve(src);
  let p = pngCache.get(src);
  if (!p) {
    p = (async () => {
      const img = new Image();
      img.src = src;
      try {
        await img.decode();
      } catch {
        return src;
      }
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      c.getContext("2d")!.drawImage(img, 0, 0);
      return c.toDataURL("image/png");
    })();
    pngCache.set(src, p);
  }
  return p;
}

const imageSize = (src: string) =>
  new Promise<{ w: number; h: number } | null>((res) => {
    const img = new Image();
    img.onload = () => res({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => res(null);
    img.src = src;
  });

export async function deckPptx(project: Project, slides: HTMLElement[], fontCss: string) {
  const { default: PptxGenJS } = await import("pptxgenjs");
  const { toPng } = await import("html-to-image");
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE"; // 13.333 × 7.5 in
  pptx.title = project.brand.name;
  pptx.company = project.brand.name;
  const K = 13.333 / 1920; // inches per px
  const PT = 0.5; // points per px at this size

  for (let i = 0; i < slides.length; i++) {
    const root = slides[i];
    const data = project.deck[i];
    const slide: Slide = pptx.addSlide();
    const rootCs = getComputedStyle(root);
    const bg = parseColor(rootCs.backgroundColor);
    const grad = rootCs.backgroundImage.includes("gradient") ? gradientPng(rootCs.backgroundImage, 960, 540) : null;
    slide.background = grad ? { data: grad } : { color: bg?.hex ?? "FFFFFF" };
    const base = root.getBoundingClientRect();
    const k = root.offsetWidth / base.width;
    const box = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { x: (r.left - base.left) * k * K, y: (r.top - base.top) * k * K, w: r.width * k * K, h: r.height * k * K, pw: r.width * k, ph: r.height * k };
    };
    const visit = async (el: HTMLElement) => {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return;
      const b = box(el);
      if (b.pw < 1 || b.ph < 1) return;
      if (b.x > 13.4 || b.y > 7.6 || b.x + b.w < 0 || b.y + b.h < 0) return;
      const opacity = Number(cs.opacity);

      if (el.tagName === "IMG") {
        let src = (el as HTMLImageElement).src;
        // PowerPoint ignores CSS filters: bake the logo knock-out into the picture
        if (src.startsWith("data:") && cs.filter.includes("brightness(0)")) src = (await solidImage(src, cs.filter.includes("invert(1)") ? 255 : 0)) ?? src;
        if (src.startsWith("data:")) slide.addImage({ data: await slideSafe(src), x: b.x, y: b.y, w: b.w, h: b.h, sizing: { type: "contain", w: b.w, h: b.h } });
        return;
      }
      if (el !== root) {
        const img = cs.backgroundImage;
        if (img && img !== "none") {
          const found = img.match(/^url\("?(data:[^")]+)"?\)$/)?.[1];
          const url = found && (await slideSafe(found));
          if (url && cs.backgroundSize === "contain") {
            // a cut-out: placed whole inside the padded box, keeping its proportions
            const pl = parseFloat(cs.paddingLeft) || 0;
            const pt = parseFloat(cs.paddingTop) || 0;
            const iw = Math.max(1, b.pw - pl - (parseFloat(cs.paddingRight) || 0));
            const ih = Math.max(1, b.ph - pt - (parseFloat(cs.paddingBottom) || 0));
            const size = await imageSize(url);
            const s = size ? Math.min(iw / size.w, ih / size.h) : 1;
            const w = size ? size.w * s : iw;
            const h = size ? size.h * s : ih;
            slide.addImage({ data: url, x: b.x + (pl + (iw - w) / 2) * K, y: b.y + (pt + (ih - h) / 2) * K, w: w * K, h: h * K });
          } else if (url) slide.addImage({ data: url, x: b.x, y: b.y, w: b.w, h: b.h, sizing: { type: "cover", w: b.w, h: b.h }, rounding: false });
          else {
            // decorative gradient shapes: place as a picture
            const png = await toPng(el, { width: b.pw, height: b.ph, pixelRatio: 1.5, fontEmbedCSS: fontCss, style: { position: "static", margin: "0", transform: "none", opacity: "1" } }).catch(() => null);
            if (png) slide.addImage({ data: png, x: b.x, y: b.y, w: b.w, h: b.h, transparency: Math.round((1 - opacity) * 100) });
          }
        } else {
          const fill = parseColor(cs.backgroundColor);
          const borderW = parseFloat(cs.borderTopWidth) || 0;
          const border = borderW > 0 && cs.borderTopStyle !== "none" && parseFloat(cs.borderLeftWidth) > 0 ? parseColor(cs.borderTopColor) : null;
          if (fill || border) {
            const rRaw = cs.borderTopLeftRadius;
            const rad = rRaw.endsWith("%") ? (parseFloat(rRaw) / 100) * Math.min(b.pw, b.ph) : parseFloat(rRaw) || 0;
            const round = rad >= Math.min(b.pw, b.ph) / 2 - 1;
            const shape = round && Math.abs(b.pw - b.ph) < 2 ? pptx.ShapeType.ellipse : rad > 0 ? pptx.ShapeType.roundRect : pptx.ShapeType.rect;
            slide.addShape(shape, {
              x: b.x,
              y: b.y,
              w: b.w,
              h: b.h,
              fill: fill ? { color: fill.hex, transparency: Math.round((1 - fill.alpha * opacity) * 100) } : { type: "none" },
              line: border ? { color: border.hex, width: borderW * PT, transparency: Math.round((1 - border.alpha) * 100) } : { type: "none" },
              // pptxgenjs takes the corner radius in inches
              rectRadius: shape === pptx.ShapeType.roundRect ? Math.min(rad, Math.min(b.pw, b.ph) / 2) * K : undefined,
            });
          }
          // single-side rules (dividers drawn with border-top / border-left)
          for (const side of ["Top", "Left"] as const) {
            const wpx = parseFloat(cs[`border${side}Width`]);
            const col = parseColor(cs[`border${side}Color`]);
            if (border || !wpx || !col || cs[`border${side}Style`] === "none") continue;
            const horiz = side === "Top";
            slide.addShape(pptx.ShapeType.rect, { x: b.x, y: b.y, w: horiz ? b.w : wpx * K, h: horiz ? wpx * K : b.h, fill: { color: col.hex, transparency: Math.round((1 - col.alpha) * 100) }, line: { type: "none" } });
          }
        }
      }
      if (el !== root && isTextBlock(el)) {
        const col = parseColor(cs.color);
        const size = parseFloat(cs.fontSize);
        const lh = cs.lineHeight === "normal" ? 1.2 : parseFloat(cs.lineHeight) / size;
        let text = el.innerText.replace(/ /g, " ");
        if (cs.textTransform === "uppercase") text = text.toUpperCase();
        const align = cs.textAlign === "center" ? "center" : cs.textAlign === "right" || cs.textAlign === "end" ? "right" : "left";
        const middle = cs.display.includes("flex") && cs.alignItems === "center";
        slide.addText(text, {
          x: b.x - 0.02,
          y: b.y,
          w: b.w + 0.08,
          h: b.h,
          margin: 0,
          fontFace: firstFamily(cs.fontFamily),
          fontSize: Math.max(4, Math.round(size * PT * 10) / 10),
          bold: Number(cs.fontWeight) >= 600,
          color: col?.hex ?? "000000",
          transparency: col ? Math.round((1 - col.alpha * opacity) * 100) : 0,
          align,
          valign: middle ? "middle" : "top",
          lineSpacingMultiple: Math.round(lh * 100) / 100,
          charSpacing: (parseFloat(cs.letterSpacing) || 0) * PT,
          fit: "none",
          wrap: true,
        });
        return;
      }
      for (const c of el.children) await visit(c as HTMLElement);
    };
    await visit(root);
    if (data?.note && data.type !== "competition" && data.type !== "cover" && data.type !== "quote") slide.addNotes(data.note);
  }
  return (await pptx.write({ outputType: "blob", compression: true })) as Blob;
}

/* ───────────── coming-soon page as a standalone, responsive HTML file ───────────── */

const plain = (s: string) => esc(s.replace(/\[\[([^\]]+)\]\]/g, "$1"));

export function comingSoonHtml(p: Project) {
  const b = p.brand;
  const d = p.comingSoon;
  const t = pageTheme(b, "dark");
  const font = googleFontsUrl([b.fonts.heading, b.fonts.body]);
  const hw = weight(b.fonts.heading, 700);
  const r = Math.min(b.radius, 30);
  const logo = b.logo ? `<img class="logo" src="${b.logo}" alt="${esc(b.name)}">` : `<span class="mark">${esc(b.mark)}</span><span class="name">${esc(b.name)}</span>`;
  const art = b.image ? `<div class="art ${b.imageCutout ? "cutout" : "photo"}" style="background-image:url('${b.image}')"></div>` : `<div class="art"></div>`;
  const isVi = b.language === "Vietnamese";
  return `<!doctype html>
<html lang="${isVi ? "vi" : "en"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${plain(b.name)} — ${plain(d.headline)}</title>
<meta name="description" content="${plain(d.sub)}">
<meta name="theme-color" content="${t.bg}">
${font ? `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="${font}">` : ""}
<style>
*{box-sizing:border-box}html,body{margin:0}
body{min-height:100vh;background:${t.bg};color:${t.fg};font-family:${stack(b.fonts.body)};-webkit-font-smoothing:antialiased;display:flex;flex-direction:column}
.wrap{width:min(1280px,100% - 48px);margin:0 auto}
header{display:flex;justify-content:space-between;align-items:center;padding:32px 0}
.logo{height:34px;width:auto;${b.logoLum != null && b.logoLum < 0.45 ? "filter:brightness(0) invert(1);" : ""}}
.mark{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:${Math.min(r, 17)}px;background:${t.accent};color:${t.onAccent};font:${hw} 15px/1 ${stack(b.fonts.heading)};margin-right:10px}
.name{font:${hw} 18px/1 ${stack(b.fonts.heading)};vertical-align:middle}
.launch{color:${t.muted};font-size:15px}
main{flex:1;display:grid;grid-template-columns:1.1fr .9fr;gap:64px;align-items:center;padding:40px 0 64px}
.pill{display:inline-flex;align-items:center;gap:10px;padding:8px 14px;border:1.5px solid ${rgba(t.accent, 0.6)};border-radius:999px;color:${t.accent};font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase}
.pill::before{content:"";width:8px;height:8px;border-radius:50%;background:${t.accent}}
h1{font:${hw} clamp(44px,6.4vw,92px)/1.04 ${stack(b.fonts.heading)};letter-spacing:-.03em;margin:24px 0}
.sub{font-size:clamp(17px,1.6vw,21px);line-height:1.5;color:${t.muted};max-width:600px;margin:0 0 32px}
form{display:flex;gap:10px;max-width:560px}
input{flex:1;min-width:0;height:58px;padding:0 20px;border-radius:${Math.min(r, 29)}px;border:1.5px solid ${t.line};background:${rgba(t.fg, 0.04)};color:${t.fg};font:inherit;font-size:17px}
input:focus{outline:2px solid ${t.accent};outline-offset:2px}
button{height:58px;padding:0 28px;border:0;border-radius:${Math.min(r, 29)}px;background:${t.accent};color:${t.onAccent};font:inherit;font-size:17px;font-weight:600;cursor:pointer;white-space:nowrap}
.note{color:${t.muted};font-size:14px;margin-top:14px}
.art{aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 30% 30%,${b.colors.accent} 0 22%,transparent 22.5%),radial-gradient(circle at 70% 68%,${b.colors.secondary} 0 30%,transparent 30.5%),${rgba(b.colors.primary, 0.35)}}
.art.photo{aspect-ratio:4/5;border-radius:${r}px;background-size:cover;background-position:center}
.art.cutout{aspect-ratio:1;border-radius:0;background:center/contain no-repeat}
.features{display:grid;grid-template-columns:repeat(3,1fr);gap:40px;border-top:1.5px solid ${t.line};padding:28px 0 48px}
.f{display:flex;gap:16px}.f b{color:${t.accent};font-family:${stack(b.fonts.heading)}}
.f strong{display:block;font-size:17px;margin-bottom:4px}.f span{color:${t.muted};font-size:14px;line-height:1.45}
@media (max-width:820px){main{grid-template-columns:1fr;gap:32px;padding-top:8px}.art{order:-1;max-width:280px;width:70%;justify-self:end}.art.photo{max-width:none;width:100%;aspect-ratio:16/10}form{flex-direction:column}button,input{height:52px}.features{grid-template-columns:1fr;gap:20px}}
</style>
</head>
<body>
<div class="wrap">
<header><div>${logo}</div>${d.launch ? `<span class="launch">${plain(d.launch)}</span>` : ""}</header>
<main>
<section>
${d.eyebrow ? `<span class="pill">${plain(d.eyebrow)}</span>` : ""}
<h1>${plain(d.headline)}</h1>
<p class="sub">${plain(d.sub)}</p>
<!-- Point this form at your email provider (Mailchimp, ConvertKit, Formspree…) by setting action="…". -->
<form onsubmit="event.preventDefault();this.innerHTML='<p class=&quot;sub&quot; style=&quot;margin:0&quot;>${isVi ? "Cảm ơn bạn! Chúng tôi sẽ báo khi ra mắt." : "Thanks — we’ll let you know when we launch."}</p>'">
<input type="email" required placeholder="${isVi ? "Email của bạn" : "you@company.com"}" aria-label="Email">
<button type="submit">${plain(d.cta || "Join")}</button>
</form>
${d.note ? `<p class="note">${plain(d.note)}</p>` : ""}
</section>
${art}
</main>
${d.features.length ? `<div class="features">${d.features.map((f, i) => `<div class="f"><b>${plain(f.value || String(i + 1).padStart(2, "0"))}</b><div><strong>${plain(f.label)}</strong><span>${plain(f.text)}</span></div></div>`).join("")}</div>` : ""}
</div>
</body>
</html>`;
}

/* ───────────── zip ───────────── */

export async function zipFiles(files: { name: string; data: Blob | string }[]) {
  const entries: Record<string, Uint8Array> = {};
  for (const f of files) entries[f.name] = typeof f.data === "string" ? strToU8(f.data) : new Uint8Array(await f.data.arrayBuffer());
  const out = zipSync(entries, { level: 6 });
  return new Blob([out as BlobPart], { type: "application/zip" });
}

export function projectJson(p: Project) {
  return JSON.stringify({ kind: "stealth-support-toolkit", ...p }, null, 2);
}
