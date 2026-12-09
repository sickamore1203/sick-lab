"use client";

import type { CSSProperties, ReactNode } from "react";
import { pageTheme, rgba } from "@/lib/toolkit/theme";
import type { Brand, Item, Slide } from "@/lib/toolkit/types";
import { Board, BrandLogo, bs, Eyebrow, Fit, hs, initials, Picture, Rich, Shape, strong, usePage } from "./base";

export const DECK_W = 1920;
export const DECK_H = 1080;
const X = 120;

type P = { s: Slide; brand: Brand; index: number; total: number };

export function DeckSlide({ s, brand, index, total }: P) {
  const theme = pageTheme(brand, s.tone);
  const Body = layouts[s.type] ?? Generic;
  const bare = s.type === "cover" || s.type === "closing" || s.type === "section";
  return (
    <Board brand={brand} tone={s.tone} theme={theme} w={DECK_W} h={DECK_H}>
      {!bare && <Chrome s={s} index={index} total={total} />}
      <Body s={s} brand={brand} index={index} total={total} />
    </Board>
  );
}

function Chrome({ s, index, total }: { s: Slide; index: number; total: number }) {
  const { brand, t } = usePage();
  return (
    <>
      <div style={{ position: "absolute", top: 72, left: X, right: X, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 40 }}>
        <Eyebrow text={s.eyebrow} size={22} />
        <BrandLogo height={36} />
      </div>
      <div style={{ position: "absolute", bottom: 60, left: X, right: X, display: "flex", justifyContent: "space-between", ...bs(brand, 18, { color: t.muted, letterSpacing: "0.04em" }) }}>
        <span>{brand.name}</span>
        <span>
          {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
        </span>
      </div>
    </>
  );
}

/** content area between the chrome rows */
const area = (extra?: CSSProperties): CSSProperties => ({ position: "absolute", top: 160, bottom: 130, left: X, right: X, display: "flex", flexDirection: "column", ...extra });

function Title({ text, size = 76, maxH = 260, style }: { text: string; size?: number; maxH?: number; style?: CSSProperties }) {
  const { brand } = usePage();
  return (
    <Fit as="h2" style={{ ...hs(brand, size), maxHeight: maxH, flexShrink: 0, ...style }}>
      <Rich text={text} />
    </Fit>
  );
}

function Para({ text, size = 30, maxH = 220, style }: { text: string; size?: number; maxH?: number; style?: CSSProperties }) {
  const { brand, t } = usePage();
  if (!text) return null;
  return (
    <Fit as="p" style={{ ...bs(brand, size, { color: t.muted }), maxHeight: maxH, ...style }}>
      <Rich text={text} />
    </Fit>
  );
}

function Card({ children, style, fill }: { children: ReactNode; style?: CSSProperties; fill?: boolean }) {
  const { brand, t } = usePage();
  return (
    <div
      style={{
        background: fill ? t.accent : t.surface,
        color: fill ? t.onAccent : t.fg,
        borderRadius: brand.radius,
        padding: 40,
        display: "flex",
        flexDirection: "column",
        gap: 14,
        minWidth: 0,
        overflow: "hidden",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function ItemText({ it, labelSize = 32, textSize = 22, valueSize, fill }: { it: Item; labelSize?: number; textSize?: number; valueSize?: number; fill?: boolean }) {
  const { brand, t } = usePage();
  return (
    <>
      {it.value && valueSize ? (
        <div style={hs(brand, valueSize, { color: fill ? t.onAccent : t.accent, lineHeight: 1 })}>
          <Rich text={it.value} />
        </div>
      ) : null}
      {it.label && (
        <Fit style={{ ...hs(brand, labelSize, { lineHeight: 1.15 }), maxHeight: labelSize * 3.6 }}>
          <Rich text={it.label} />
        </Fit>
      )}
      {it.text && (
        <Fit style={{ ...bs(brand, textSize, { color: fill ? rgba(t.onAccent, 0.75) : t.muted }), maxHeight: textSize * 1.45 * 5 }}>
          <Rich text={it.text} />
        </Fit>
      )}
    </>
  );
}

const row = (gap = 32): CSSProperties => ({ display: "flex", gap, flex: 1, minHeight: 0, alignItems: "stretch" });

/* ───────────── layouts ───────────── */

function Cover({ s, brand }: P) {
  const { t } = usePage();
  const pic = !!brand.image;
  return (
    <>
      <div style={{ position: "absolute", top: 96, left: X }}>
        <BrandLogo height={56} />
      </div>
      {pic ? <Picture style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: 760, borderRadius: 0 }} /> : <Shape style={{ position: "absolute", right: -160, top: -160, width: 820, height: 820, borderRadius: "50%", opacity: t.tone === "brand" ? 0.5 : 0.9 }} />}
      <div style={{ position: "absolute", left: X, bottom: 150, width: pic ? 900 : 1300, display: "flex", flexDirection: "column", gap: 28 }}>
        <Eyebrow text={s.eyebrow} size={24} />
        <Fit as="h1" style={{ ...hs(brand, 150), maxHeight: 340 }}>
          <Rich text={s.title} />
        </Fit>
        <Fit as="p" style={{ ...bs(brand, 40, { color: t.muted }), maxHeight: 130, maxWidth: 1100 }}>
          <Rich text={s.body} />
        </Fit>
      </div>
      {s.note && (
        <div style={{ position: "absolute", left: X, bottom: 72, ...bs(brand, 20, { color: t.muted, letterSpacing: "0.04em" }) }}>
          <Rich text={s.note} />
        </div>
      )}
    </>
  );
}

function Closing({ s, brand }: P) {
  const { t } = usePage();
  return (
    <>
      <Shape variant={2} style={{ position: "absolute", left: -220, bottom: -260, width: 640, height: 640, borderRadius: "50%", opacity: 0.55 }} />
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 36, padding: `0 ${X * 2}px` }}>
        <BrandLogo height={64} />
        <Eyebrow text={s.eyebrow} size={24} />
        <Fit as="h1" style={{ ...hs(brand, 110), maxHeight: 400, maxWidth: 1500 }}>
          <Rich text={s.title} />
        </Fit>
        {s.body && (
          <Fit as="p" style={{ ...bs(brand, 32, { color: t.muted }), maxHeight: 120 }}>
            <Rich text={s.body} />
          </Fit>
        )}
      </div>
    </>
  );
}

function Section({ s, brand }: P) {
  const { t } = usePage();
  return (
    <>
      <div style={{ position: "absolute", top: 96, left: X }}>
        <BrandLogo height={40} />
      </div>
      <div style={{ position: "absolute", left: X, right: X, bottom: 160, display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={hs(brand, 220, { color: t.accent, lineHeight: 0.9 })}>
          <Rich text={s.eyebrow || "—"} />
        </div>
        <Fit as="h1" style={{ ...hs(brand, 120), maxHeight: 280 }}>
          <Rich text={s.title} />
        </Fit>
        {s.body && <Para text={s.body} size={32} maxH={120} />}
      </div>
    </>
  );
}

function Agenda({ s, brand }: P) {
  const { t } = usePage();
  return (
    <div style={area({ flexDirection: "row", gap: 120 })}>
      <div style={{ width: 640, display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 24 }}>
        <Title text={s.title || "Agenda"} size={96} maxH={420} />
        <Para text={s.body} />
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
        {s.items.map((it, i) => (
          <div key={i} style={{ display: "flex", alignItems: "baseline", gap: 40, padding: "26px 0", borderTop: `2px solid ${t.line}` }}>
            <span style={hs(brand, 30, { color: t.accent, width: 60 })}>{String(i + 1).padStart(2, "0")}</span>
            <Fit style={{ ...hs(brand, 44), maxHeight: 110, flex: 1 }}>
              <Rich text={it.label} />
            </Fit>
          </div>
        ))}
      </div>
    </div>
  );
}

function Problem({ s }: P) {
  return (
    <div style={area({ gap: 56 })}>
      <Title text={s.title} />
      {s.body && <Para text={s.body} maxH={110} />}
      <div style={row()}>
        {s.items.map((it, i) => (
          <Card key={i} style={{ flex: 1, justifyContent: "flex-end" }}>
            <ItemText it={{ ...it, value: it.value || String(i + 1).padStart(2, "0") }} valueSize={72} labelSize={40} textSize={26} />
          </Card>
        ))}
      </div>
    </div>
  );
}

function Solution({ s, brand }: P) {
  const { t } = usePage();
  return (
    <div style={area({ flexDirection: "row", gap: 110 })}>
      <div style={{ flex: 1.1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 36 }}>
        <Title text={s.title} size={84} maxH={360} />
        <Para text={s.body} size={32} maxH={300} />
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 28 }}>
        {s.items.map((it, i) => (
          <div key={i} style={{ display: "flex", gap: 28, minHeight: 0 }}>
            <span style={{ width: 8, flexShrink: 0, borderRadius: 4, background: i === 0 ? t.accent : t.line }} />
            <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: "6px 0", minWidth: 0 }}>
              <ItemText it={it} labelSize={34} textSize={24} />
            </div>
          </div>
        ))}
      </div>
      {brand.image && s.items.length === 0 && <Picture style={{ flex: 1 }} />}
    </div>
  );
}

function Product({ s, brand }: P) {
  if (brand.image)
    return (
      <div style={area({ flexDirection: "row", gap: 90 })}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 30, minWidth: 0 }}>
          <Title text={s.title} size={72} maxH={240} />
          <Para text={s.body} size={28} maxH={160} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22, flex: 1, minHeight: 0 }}>
            {s.items.slice(0, 4).map((it, i) => (
              <Card key={i} style={{ padding: 28, gap: 8 }}>
                <ItemText it={it} labelSize={28} textSize={20} />
              </Card>
            ))}
          </div>
        </div>
        <Picture style={{ width: 760, flexShrink: 0 }} />
      </div>
    );
  return (
    <div style={area({ gap: 40 })}>
      <div style={{ display: "flex", gap: 90, alignItems: "flex-end" }}>
        <Title text={s.title} size={80} maxH={260} style={{ flex: 1 }} />
        <Para text={s.body} size={28} maxH={200} style={{ flex: 1 }} />
      </div>
      <div style={row(26)}>
        {s.items.map((it, i) => (
          <Card key={i} fill={i === 0} style={{ flex: 1, justifyContent: "space-between" }}>
            <span style={hs(brand, 28, { opacity: 0.6 })}>{String(i + 1).padStart(2, "0")}</span>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <ItemText it={it} labelSize={38} textSize={25} fill={i === 0} />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function How({ s, brand }: P) {
  const { t } = usePage();
  return (
    <div style={area({ gap: 70 })}>
      <Title text={s.title} />
      <div style={{ position: "relative", display: "flex", gap: 40, flex: 1, minHeight: 0 }}>
        <div style={{ position: "absolute", top: 44, left: 44, right: 44, height: 3, background: t.line }} />
        {s.items.map((it, i) => (
          <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", gap: 18, position: "relative", minWidth: 0 }}>
            <span style={{ width: 88, height: 88, borderRadius: "50%", background: i === 0 ? t.accent : t.bg, color: i === 0 ? t.onAccent : t.fg, border: `3px solid ${i === 0 ? t.accent : t.line}`, display: "flex", alignItems: "center", justifyContent: "center", ...hs(brand, 30, { lineHeight: 1 }) }}>
              <Rich text={it.value || String(i + 1).padStart(2, "0")} />
            </span>
            <div style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 12 }}>
              <ItemText it={{ ...it, value: "" }} labelSize={36} textSize={24} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Market({ s, brand }: P) {
  const { t } = usePage();
  const sizes = [640, 430, 230];
  return (
    <div style={area({ flexDirection: "row", gap: 110, alignItems: "center" })}>
      <div style={{ position: "relative", width: 640, height: 640, flexShrink: 0, alignSelf: "center" }}>
        {sizes.map((d, i) => (
          <div
            key={i}
            style={{ position: "absolute", left: (640 - d) / 2, bottom: 0, width: d, height: d, borderRadius: "50%", background: i === 2 ? t.accent : i === 1 ? rgba(t.accent, 0.35) : rgba(t.accent, 0.14), display: "flex", justifyContent: "center", paddingTop: i === 2 ? 0 : 34, alignItems: i === 2 ? "center" : "flex-start" }}
          >
            <span style={hs(brand, 30, { color: i === 2 ? t.onAccent : t.fg })}>{s.items[i]?.label ?? ""}</span>
          </div>
        ))}
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 34, minWidth: 0 }}>
        <Title text={s.title} size={68} maxH={240} />
        {s.items.slice(0, 3).map((it, i) => (
          <div key={i} style={{ display: "flex", gap: 36, alignItems: "baseline", borderTop: `2px solid ${t.line}`, paddingTop: 20 }}>
            <span style={hs(brand, 56, { color: t.accent, width: 300, flexShrink: 0, lineHeight: 1 })}>
              <Rich text={it.value} />
            </span>
            <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
              <span style={bs(brand, 24, { fontWeight: strong(brand) })}>
                <Rich text={it.label} />
              </span>
              <span style={bs(brand, 22, { color: t.muted })}>
                <Rich text={it.text} />
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Traction({ s, brand }: P) {
  const { t } = usePage();
  return (
    <div style={area({ gap: 60 })}>
      <Title text={s.title} />
      {s.body && <Para text={s.body} maxH={110} />}
      <div style={{ display: "flex", flex: 1, minHeight: 0, alignItems: "center" }}>
        {s.items.map((it, i) => (
          <div key={i} style={{ flex: 1, padding: "0 40px", borderLeft: i ? `2px solid ${t.line}` : "none", paddingLeft: i ? 40 : 0, display: "flex", flexDirection: "column", gap: 14, minWidth: 0 }}>
            <Fit style={{ ...hs(brand, 150, { color: t.accent, lineHeight: 1, whiteSpace: "nowrap" }), maxHeight: 170 }}>
              <Rich text={it.value} />
            </Fit>
            <span style={bs(brand, 28, { fontWeight: strong(brand) })}>
              <Rich text={it.label} />
            </span>
            {it.text && (
              <span style={bs(brand, 22, { color: t.muted })}>
                <Rich text={it.text} />
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function Business({ s, brand }: P) {
  const { t } = usePage();
  const hi = s.items.length >= 3 ? 1 : 0;
  return (
    <div style={area({ gap: 50 })}>
      <div style={{ display: "flex", gap: 80, alignItems: "flex-end" }}>
        <Title text={s.title} style={{ flex: 1 }} />
        {s.body && <Para text={s.body} size={26} maxH={160} style={{ flex: 0.8 }} />}
      </div>
      <div style={row(26)}>
        {s.items.map((it, i) => (
          <Card key={i} fill={i === hi} style={{ flex: 1, justifyContent: "space-between", padding: 48 }}>
            <span style={bs(brand, 26, { fontWeight: strong(brand), letterSpacing: "0.06em", textTransform: "uppercase" })}>
              <Rich text={it.label} />
            </span>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <Fit style={{ ...hs(brand, 92, { lineHeight: 1, color: i === hi ? t.onAccent : t.accent }), maxHeight: 110 }}>
                <Rich text={it.value} />
              </Fit>
              <Fit style={{ ...bs(brand, 24, { color: i === hi ? rgba(t.onAccent, 0.75) : t.muted }), maxHeight: 110 }}>
                <Rich text={it.text} />
              </Fit>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function Competition({ s, brand }: P) {
  const { t } = usePage();
  const [xa, ya] = (s.note || "Low → High | Low → High").split("|").map((x) => x.trim());
  const pts = s.items.map((it) => {
    const [x, y] = it.value.split(/[,;\s]+/).map((n) => Number.parseFloat(n));
    return { it, x: Number.isFinite(x) ? Math.max(4, Math.min(96, x)) : 50, y: Number.isFinite(y) ? Math.max(6, Math.min(94, y)) : 50 };
  });
  const W = 1000;
  const H = 700;
  return (
    <div style={area({ flexDirection: "row", gap: 90 })}>
      <div style={{ width: 520, display: "flex", flexDirection: "column", justifyContent: "center", gap: 30 }}>
        <Title text={s.title} size={72} maxH={320} />
        <Para text={s.body} size={26} />
      </div>
      <div style={{ position: "relative", width: W, height: H, alignSelf: "center", flexShrink: 0 }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: H / 2, height: 2, background: t.line }} />
        <div style={{ position: "absolute", top: 0, bottom: 0, left: W / 2, width: 2, background: t.line }} />
        <div style={{ position: "absolute", left: 0, bottom: H / 2 + 12, ...bs(brand, 18, { color: t.muted }) }}>
          <Rich text={xa ?? ""} />
        </div>
        <div style={{ position: "absolute", left: W / 2 + 14, top: 0, ...bs(brand, 18, { color: t.muted }) }}>
          <Rich text={ya ?? ""} />
        </div>
        {pts.map(({ it, x, y }, i) => (
          <div key={i} style={{ position: "absolute", left: (x / 100) * W, top: (1 - y / 100) * H, transform: "translate(-50%, -50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
            <span style={{ width: i === 0 ? 40 : 26, height: i === 0 ? 40 : 26, borderRadius: "50%", background: i === 0 ? t.accent : t.muted, boxShadow: i === 0 ? `0 0 0 12px ${rgba(t.accent, 0.2)}` : "none" }} />
            <span style={bs(brand, i === 0 ? 26 : 22, { fontWeight: strong(brand), whiteSpace: "nowrap", color: i === 0 ? t.fg : t.muted })}>
              <Rich text={it.label} />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Team({ s, brand }: P) {
  const { t } = usePage();
  return (
    <div style={area({ gap: 60 })}>
      <Title text={s.title} />
      <div style={row(30)}>
        {s.items.map((it, i) => (
          <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", gap: 18, minWidth: 0 }}>
            <div style={{ aspectRatio: "1 / 1", maxHeight: 300, borderRadius: brand.radius, background: i % 2 ? t.surface : rgba(t.accent, 0.16), display: "flex", alignItems: "center", justifyContent: "center", ...hs(brand, 96, { color: t.accent }) }}>
              {initials(it.label) || "—"}
            </div>
            <span style={hs(brand, 34)}>
              <Rich text={it.label} />
            </span>
            <span style={bs(brand, 22, { color: t.accent, fontWeight: strong(brand), textTransform: "uppercase", letterSpacing: "0.08em" })}>
              <Rich text={it.value} />
            </span>
            {it.text && (
              <Fit style={{ ...bs(brand, 22, { color: t.muted }), maxHeight: 100 }}>
                <Rich text={it.text} />
              </Fit>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function Roadmap({ s, brand }: P) {
  const { t } = usePage();
  return (
    <div style={area({ gap: 70 })}>
      <Title text={s.title} />
      <div style={{ position: "relative", display: "flex", flex: 1, minHeight: 0, alignItems: "center" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: "50%", height: 4, background: t.line, borderRadius: 2 }} />
        {s.items.map((it, i) => (
          <div key={i} style={{ flex: 1, position: "relative", height: "100%", display: "flex", flexDirection: "column", alignItems: "flex-start", justifyContent: "center", minWidth: 0 }}>
            <div style={{ position: "absolute", bottom: "calc(50% + 40px)", left: 0, right: 30, ...hs(brand, 44, { color: i === 0 ? t.accent : t.fg }) }}>
              <Rich text={it.value} />
            </div>
            <span style={{ width: 28, height: 28, borderRadius: "50%", background: i === 0 ? t.accent : t.bg, border: `4px solid ${i === 0 ? t.accent : t.muted}`, position: "relative" }} />
            <div style={{ position: "absolute", top: "calc(50% + 40px)", left: 0, right: 30, display: "flex", flexDirection: "column", gap: 8 }}>
              <span style={bs(brand, 28, { fontWeight: strong(brand), lineHeight: 1.25 })}>
                <Rich text={it.label} />
              </span>
              {it.text && (
                <span style={bs(brand, 22, { color: t.muted })}>
                  <Rich text={it.text} />
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Quote({ s, brand }: P) {
  const { t } = usePage();
  return (
    <div style={area({ justifyContent: "center", gap: 44, padding: "0 80px" })}>
      <div style={hs(brand, 220, { color: t.accent, lineHeight: 0.6, height: 110 })}>“</div>
      <Fit as="p" style={{ ...hs(brand, 76, { lineHeight: 1.15 }), maxHeight: 480 }}>
        <Rich text={s.title} />
      </Fit>
      {(s.note || s.body) && (
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <span style={{ width: 60, height: 3, background: t.accent }} />
          <span style={bs(brand, 26, { color: t.muted })}>
            <Rich text={s.note || s.body} />
          </span>
        </div>
      )}
    </div>
  );
}

function Ask({ s, brand }: P) {
  const { t } = usePage();
  const nums = s.items.map((it) => Number.parseFloat(it.value));
  const ok = nums.every((n) => Number.isFinite(n) && n > 0);
  const sum = ok ? nums.reduce((a, b) => a + b, 0) : s.items.length;
  return (
    <div style={area({ flexDirection: "row", gap: 110 })}>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 30 }}>
        <Title text={s.title} size={100} maxH={440} />
        <Para text={s.body} size={30} />
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 36 }}>
        {s.items.map((it, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 20, ...bs(brand, 28, { fontWeight: strong(brand) }) }}>
              <span>
                <Rich text={it.label} />
              </span>
              <span style={{ color: t.accent }}>
                <Rich text={it.value} />
              </span>
            </div>
            <div style={{ height: 18, borderRadius: 9, background: rgba(t.fg, 0.12) }}>
              <div style={{ height: "100%", width: `${((ok ? nums[i] : 1) / sum) * 100}%`, borderRadius: 9, background: t.accent, opacity: 1 - i * 0.18 }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Generic({ s }: P) {
  return (
    <div style={area({ gap: 40 })}>
      <Title text={s.title} />
      <Para text={s.body} />
      <div style={row()}>
        {s.items.map((it, i) => (
          <Card key={i} style={{ flex: 1 }}>
            <ItemText it={it} valueSize={48} />
          </Card>
        ))}
      </div>
    </div>
  );
}

const layouts: Partial<Record<Slide["type"], (p: P) => ReactNode>> = {
  cover: Cover,
  closing: Closing,
  section: Section,
  agenda: Agenda,
  problem: Problem,
  solution: Solution,
  product: Product,
  how: How,
  market: Market,
  traction: Traction,
  business: Business,
  competition: Competition,
  team: Team,
  roadmap: Roadmap,
  quote: Quote,
  ask: Ask,
};

export const slideTypeLabels: Record<Slide["type"], string> = {
  cover: "Cover",
  agenda: "Agenda",
  problem: "Problem",
  solution: "Solution",
  product: "Product",
  how: "How it works",
  market: "Market size",
  traction: "Traction",
  business: "Business model",
  competition: "Competition",
  team: "Team",
  roadmap: "Roadmap",
  quote: "Quote",
  ask: "The ask",
  section: "Section",
  closing: "Closing",
};
