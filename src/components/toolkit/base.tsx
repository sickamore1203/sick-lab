"use client";

import { createContext, useContext, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { stack, weight } from "@/lib/toolkit/fonts";
import { logoFilter, pageTheme, rgba, type PageTheme } from "@/lib/toolkit/theme";
import type { Brand, Tone } from "@/lib/toolkit/types";

/*
 * Building blocks for every kit page. Pages are plain DOM with inline styles only, so the same
 * node can be shown scaled in the studio, rasterised to PNG, printed to a vector PDF and walked
 * into an editable PPTX.
 */

type Ctx = { brand: Brand; t: PageTheme; gaps: boolean };
const PageCtx = createContext<Ctx | null>(null);
export const GapsCtx = createContext(true);
export const usePage = () => useContext(PageCtx)!;

export function Board({ brand, tone, w, h, children, style, theme }: { brand: Brand; tone: Tone; w: number; h: number; children: ReactNode; style?: CSSProperties; theme?: PageTheme }) {
  const gaps = useContext(GapsCtx);
  const t = theme ?? pageTheme(brand, tone);
  return (
    <PageCtx.Provider value={{ brand, t, gaps }}>
      <div
        data-board=""
        style={{
          position: "relative",
          width: w,
          height: h,
          overflow: "hidden",
          backgroundColor: t.bg,
          backgroundImage: t.bgImage,
          color: t.fg,
          fontFamily: stack(brand.fonts.body),
          fontWeight: weight(brand.fonts.body, 400),
          lineHeight: 1.4,
          WebkitFontSmoothing: "antialiased",
          textRendering: "geometricPrecision",
          ...style,
        }}
      >
        {children}
      </div>
    </PageCtx.Provider>
  );
}

/** Heading type in the brand's heading font. */
export function hs(brand: Brand, size: number, extra?: CSSProperties): CSSProperties {
  const w = weight(brand.fonts.heading, 700);
  const serif = w <= 400;
  return {
    fontFamily: stack(brand.fonts.heading),
    fontWeight: w,
    fontSize: size,
    lineHeight: serif ? 1.04 : 1.06,
    letterSpacing: serif ? "-0.01em" : size > 60 ? "-0.03em" : "-0.015em",
    margin: 0,
    ...extra,
  };
}
export function bs(brand: Brand, size: number, extra?: CSSProperties): CSSProperties {
  return { fontFamily: stack(brand.fonts.body), fontSize: size, lineHeight: 1.45, margin: 0, ...extra };
}
export const strong = (brand: Brand) => weight(brand.fonts.body, 600);

const PH = /(\[\[[^\]]{1,80}\]\])/g;

/** Text with [[placeholders]] shown as dashed chips. */
export function Rich({ text }: { text: string }) {
  const { t, gaps } = usePage();
  if (!text) return null;
  const parts = text.split(PH);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("[[") && p.endsWith("]]") ? (
          <span
            key={i}
            data-gap=""
            style={
              gaps
                ? { background: t.ph, outline: `1.5px dashed ${rgba(t.accent, 0.7)}`, outlineOffset: -1, borderRadius: "0.18em", padding: "0 0.18em", WebkitBoxDecorationBreak: "clone", boxDecorationBreak: "clone" }
                : undefined
            }
          >
            {p.slice(2, -2)}
          </span>
        ) : (
          p.split("\n").map((line, j, arr) => (
            <span key={`${i}-${j}`}>
              {line}
              {j < arr.length - 1 && <br />}
            </span>
          ))
        ),
      )}
    </>
  );
}

/**
 * A text box that shrinks its type until it fits. Give it a fixed or max height.
 * Runs after every render so it follows edits and late-loading fonts. Inline glyph boxes poke
 * slightly past tight line-heights, so a little vertical overflow is tolerated.
 */
export function Fit({ children, style, min = 0.45, as: As = "div" }: { children: ReactNode; style: CSSProperties; min?: number; as?: "div" | "h1" | "h2" | "p" }) {
  const ref = useRef<HTMLElement>(null);
  const start = typeof style.fontSize === "number" ? style.fontSize : null;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (start) el.style.fontSize = `${start}px`;
    const base = start ?? parseFloat(getComputedStyle(el).fontSize);
    let size = base;
    for (let i = 0; i < 24 && size > base * min && (el.scrollHeight > el.clientHeight + size * 0.24 || el.scrollWidth > el.clientWidth + 1); i++) {
      size *= 0.93;
      el.style.fontSize = `${size}px`;
    }
  });
  return (
    <As ref={ref as never} style={{ overflow: "hidden", overflowWrap: "break-word", ...style }}>
      {children}
    </As>
  );
}

/** The brand's logo, or its monogram when there is none. */
export function BrandLogo({ height, mono = false, plain = false }: { height: number; mono?: boolean; plain?: boolean }) {
  const { brand, t } = usePage();
  if (brand.logo && !mono)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={brand.logo} alt={brand.name} style={{ height, width: "auto", maxWidth: height * 5, objectFit: "contain", display: "block", filter: logoFilter(t.bg, brand.logoLum) }} />;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: height * 0.32 }}>
      <span
        style={{
          width: height,
          height,
          borderRadius: Math.min(brand.radius * (height / 48), height / 2),
          background: t.accent,
          color: t.onAccent,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          ...hs(brand, height * (brand.mark.length > 1 ? 0.42 : 0.56), { lineHeight: 1, letterSpacing: 0 }),
        }}
      >
        {brand.mark}
      </span>
      {!plain && <span style={hs(brand, height * 0.5, { lineHeight: 1, letterSpacing: "-0.01em" })}>{brand.name}</span>}
    </span>
  );
}

export function Eyebrow({ text, size, style }: { text: string; size: number; style?: CSSProperties }) {
  const { brand, t } = usePage();
  if (!text) return null;
  return (
    <div style={{ ...bs(brand, size, { fontWeight: strong(brand), letterSpacing: "0.12em", textTransform: "uppercase", color: t.accent, lineHeight: 1.2 }), ...style }}>
      <Rich text={text} />
    </div>
  );
}

/** Brand image as a cover-cropped panel. */
export function Picture({ style }: { style: CSSProperties }) {
  const { brand, t } = usePage();
  if (!brand.image) return null;
  // a cut-out (a 3D object, an illustration) is shown whole and unframed; a photo fills its panel
  if (brand.imageCutout)
    return <div aria-hidden data-cutout="" style={{ ...style, backgroundImage: `url(${brand.image})`, backgroundSize: "contain", backgroundPosition: "center", backgroundRepeat: "no-repeat", backgroundOrigin: "content-box", boxSizing: "border-box", padding: "4%", backgroundColor: "transparent", borderRadius: 0 }} />;
  return <div aria-hidden style={{ backgroundImage: `url(${brand.image})`, backgroundSize: "cover", backgroundPosition: "center", backgroundColor: t.surface, borderRadius: brand.radius, ...style }} />;
}

/** A soft brand-coloured shape used where there is no picture. */
export function Shape({ style, variant = 0 }: { style: CSSProperties; variant?: number }) {
  const { brand, t } = usePage();
  const c = brand.colors;
  // the brand's own graphic element (a cut-out from its book) beats generic circles; cropped by the page edge like a key visual
  if (brand.image && brand.imageCutout)
    return <div aria-hidden data-cutout="" style={{ ...style, backgroundImage: `url(${brand.image})`, backgroundSize: "contain", backgroundPosition: "center", backgroundRepeat: "no-repeat", backgroundColor: "transparent", borderRadius: 0, opacity: Math.max(0.9, Number(style.opacity ?? 1)) }} />;
  // circles stay inside the round container so nothing gets clipped
  const fills = [
    `radial-gradient(circle at 34% 34%, ${c.accent} 0 20%, transparent 20.5%), radial-gradient(circle at 64% 64%, ${c.secondary} 0 26%, transparent 26.5%), ${t.dark ? rgba(c.primary, 0.35) : c.primary}`,
    `radial-gradient(circle at 50% 50%, ${c.secondary} 0 70%, transparent 70.5%)`,
    `radial-gradient(circle at 50% 50%, ${c.accent} 0 18%, ${c.secondary} 18% 40%, ${c.primary} 40% 100%)`,
  ];
  return <div aria-hidden style={{ background: fills[variant % fills.length], borderRadius: brand.radius * 2, ...style }} />;
}

export const initials = (s: string) =>
  s
    .replace(/\[\[[^\]]*\]\]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/* ─────────── a page drawn at full size, scaled to its box ─────────── */
export function Scaled({ w, h, children }: { w: number; h: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [s, setS] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setS(Math.min(el.clientWidth / w, el.clientHeight / h));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [w, h]);
  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden">
      <div style={{ width: w, height: h, transform: `scale(${s})`, transformOrigin: "0 0", visibility: s ? "visible" : "hidden" }}>{children}</div>
    </div>
  );
}
