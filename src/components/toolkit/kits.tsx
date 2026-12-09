"use client";

import type { CSSProperties } from "react";
import { pageTheme, rgba } from "@/lib/toolkit/theme";
import type { Brand, ComingSoon, LinkedIn, LinkedInPost, OnePager } from "@/lib/toolkit/types";
import { Board, BrandLogo, bs, Eyebrow, Fit, hs, Picture, Rich, Shape, strong, usePage } from "./base";

/* ═════════════ One-pager · A4 ═════════════ */
export const A4 = { w: 794, h: 1123 };

export function OnePagerPage({ d, brand }: { d: OnePager; brand: Brand }) {
  const head = pageTheme(brand, "brand");
  const P = 56;
  return (
    <Board brand={brand} tone="light" w={A4.w} h={A4.h}>
      <Header d={d} brand={brand} head={head} pad={P} />
      <OnePagerBody d={d} brand={brand} pad={P} />
    </Board>
  );
}

function Header({ d, brand, head, pad }: { d: OnePager; brand: Brand; head: ReturnType<typeof pageTheme>; pad: number }) {
  return (
    <Board brand={brand} tone="brand" theme={head} w={A4.w} h={372} style={{ position: "absolute", top: 0, left: 0 }}>
      <Shape variant={0} style={{ position: "absolute", right: -90, top: -110, width: 360, height: 360, borderRadius: "50%", opacity: 0.45 }} />
      <div style={{ position: "absolute", top: 44, left: pad, right: pad, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <BrandLogo height={30} />
      </div>
      <div style={{ position: "absolute", left: pad, right: pad + 60, bottom: 40, display: "flex", flexDirection: "column", gap: 14 }}>
        <Eyebrow text={d.eyebrow} size={11} />
        <Fit as="h1" style={{ ...hs(brand, 44), maxHeight: 150 }}>
          <Rich text={d.headline} />
        </Fit>
        <Fit as="p" style={{ ...bs(brand, 14.5, { color: head.muted }), maxHeight: 88 }}>
          <Rich text={d.summary} />
        </Fit>
      </div>
    </Board>
  );
}

function OnePagerBody({ d, brand, pad }: { d: OnePager; brand: Brand; pad: number }) {
  const { t } = usePage();
  const label: CSSProperties = bs(brand, 10, { fontWeight: strong(brand), letterSpacing: "0.14em", textTransform: "uppercase", color: t.accent });
  return (
    <div style={{ position: "absolute", top: 372, left: pad, right: pad, bottom: 0, display: "flex", flexDirection: "column", gap: 30, paddingTop: 40 }}>
      <div style={{ display: "flex", gap: 34 }}>
        {(
          [
            ["The problem", d.problem],
            ["Our solution", d.solution],
          ] as const
        ).map(([k, v]) => (
          <div key={k} style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
            <span style={label}>{k}</span>
            <Fit as="p" style={{ ...bs(brand, 15, {}), maxHeight: 150 }}>
              <Rich text={v} />
            </Fit>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 14 }}>
        {d.features.map((f, i) => (
          <div key={i} style={{ flex: 1, background: t.surface, borderRadius: Math.min(brand.radius, 16), padding: 22, minHeight: 150, display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
            <span style={hs(brand, 13, { color: t.accent })}>{String(i + 1).padStart(2, "0")}</span>
            <Fit style={{ ...hs(brand, 19, { lineHeight: 1.2 }), maxHeight: 50 }}>
              <Rich text={f.label} />
            </Fit>
            <Fit style={{ ...bs(brand, 13, { color: t.muted }), maxHeight: 96 }}>
              <Rich text={f.text} />
            </Fit>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", borderTop: `1.5px solid ${t.line}`, borderBottom: `1.5px solid ${t.line}`, padding: "24px 0" }}>
        {d.stats.map((s, i) => (
          <div key={i} style={{ flex: 1, paddingLeft: i ? 20 : 0, borderLeft: i ? `1.5px solid ${t.line}` : "none", display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
            <Fit style={{ ...hs(brand, 46, { color: t.accent, lineHeight: 1, whiteSpace: "nowrap" }), maxHeight: 54 }}>
              <Rich text={s.value} />
            </Fit>
            <span style={bs(brand, 12.5, { color: t.muted })}>
              <Rich text={s.label} />
            </span>
          </div>
        ))}
      </div>
      {d.quote && (
        <div style={{ display: "flex", gap: 16 }}>
          <span style={hs(brand, 64, { color: t.accent, lineHeight: 0.8 })}>“</span>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
            <Fit as="p" style={{ ...hs(brand, 23, { lineHeight: 1.3 }), maxHeight: 120 }}>
              <Rich text={d.quote} />
            </Fit>
            <span style={bs(brand, 12.5, { color: t.muted })}>
              <Rich text={[d.quoteName, d.quoteRole].filter(Boolean).join(" · ")} />
            </span>
          </div>
        </div>
      )}
      <span style={{ flex: 1 }} />
      <div style={{ margin: `0 -${pad}px`, padding: `20px ${pad}px`, background: t.fg, color: t.bg, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 20 }}>
        <span style={hs(brand, 15, { color: t.bg })}>{brand.name}</span>
        <span style={bs(brand, 12, { color: rgba(t.bg, 0.8) })}>
          <Rich text={d.cta} />
        </span>
      </div>
    </div>
  );
}

/* ═════════════ Coming soon · desktop + mobile ═════════════ */
export const CS_DESKTOP = { w: 1440, h: 900 };
export const CS_MOBILE = { w: 390, h: 844 };

function Waitlist({ d, brand, compact }: { d: ComingSoon; brand: Brand; compact?: boolean }) {
  const { t } = usePage();
  const h = compact ? 50 : 60;
  return (
    <div style={{ display: "flex", flexDirection: compact ? "column" : "row", gap: 10, width: "100%", maxWidth: 560 }}>
      <div style={{ flex: compact ? "none" : 1, height: h, borderRadius: Math.min(brand.radius, h / 2), border: `1.5px solid ${t.line}`, background: rgba(t.fg, 0.04), display: "flex", alignItems: "center", padding: "0 20px", ...bs(brand, compact ? 15 : 17, { color: t.muted }) }}>
        {brand.language === "Vietnamese" ? "Email của bạn" : "you@company.com"}
      </div>
      <div style={{ height: h, padding: "0 28px", borderRadius: Math.min(brand.radius, h / 2), background: t.accent, color: t.onAccent, display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap", ...bs(brand, compact ? 15 : 17, { fontWeight: strong(brand) }) }}>
        <Rich text={d.cta || "Join"} />
      </div>
    </div>
  );
}

export function ComingSoonDesktop({ d, brand }: { d: ComingSoon; brand: Brand }) {
  return (
    <Board brand={brand} tone="dark" w={CS_DESKTOP.w} h={CS_DESKTOP.h}>
      <ComingSoonDesktopBody d={d} brand={brand} />
    </Board>
  );
}

function Pill({ text, size }: { text: string; size: number }) {
  const { brand, t } = usePage();
  if (!text) return null;
  return (
    <span style={{ alignSelf: "flex-start", display: "inline-flex", alignItems: "center", gap: 10, padding: `${size * 0.5}px ${size}px`, borderRadius: 999, border: `1.5px solid ${rgba(t.accent, 0.6)}`, ...bs(brand, size, { fontWeight: strong(brand), letterSpacing: "0.08em", textTransform: "uppercase", color: t.accent, lineHeight: 1 }) }}>
      <span style={{ width: size * 0.55, height: size * 0.55, borderRadius: "50%", background: t.accent }} />
      <Rich text={text} />
    </span>
  );
}

function ComingSoonDesktopBody({ d, brand }: { d: ComingSoon; brand: Brand }) {
  const { t } = usePage();
  return (
    <>
      <div style={{ position: "absolute", top: 40, left: 80, right: 80, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <BrandLogo height={34} />
        {d.launch && (
          <span style={bs(brand, 15, { color: t.muted, letterSpacing: "0.04em" })}>
            <Rich text={d.launch} />
          </span>
        )}
      </div>
      {brand.image ? <Picture style={{ position: "absolute", right: 80, top: 130, bottom: 210, width: 520 }} /> : <Shape style={{ position: "absolute", right: 40, top: 110, width: 600, height: 600, borderRadius: "50%", opacity: 0.85 }} />}
      <div style={{ position: "absolute", left: 80, top: 150, width: 700, display: "flex", flexDirection: "column", gap: 28 }}>
        <Pill text={d.eyebrow} size={14} />
        <Fit as="h1" style={{ ...hs(brand, 92), maxHeight: 300 }}>
          <Rich text={d.headline} />
        </Fit>
        <Fit as="p" style={{ ...bs(brand, 21, { color: t.muted }), maxHeight: 100, maxWidth: 600 }}>
          <Rich text={d.sub} />
        </Fit>
        <Waitlist d={d} brand={brand} />
        {d.note && (
          <span style={bs(brand, 14, { color: t.muted })}>
            <Rich text={d.note} />
          </span>
        )}
      </div>
      <div style={{ position: "absolute", left: 80, right: 80, bottom: 56, display: "flex", gap: 40, borderTop: `1.5px solid ${t.line}`, paddingTop: 28 }}>
        {d.features.map((f, i) => (
          <div key={i} style={{ flex: 1, display: "flex", gap: 16, minWidth: 0 }}>
            <span style={hs(brand, 15, { color: t.accent, paddingTop: 3 })}>
              <Rich text={f.value || String(i + 1).padStart(2, "0")} />
            </span>
            <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
              <span style={bs(brand, 17, { fontWeight: strong(brand) })}>
                <Rich text={f.label} />
              </span>
              <Fit style={{ ...bs(brand, 14, { color: t.muted }), maxHeight: 42 }}>
                <Rich text={f.text} />
              </Fit>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export function ComingSoonMobile({ d, brand }: { d: ComingSoon; brand: Brand }) {
  return (
    <Board brand={brand} tone="dark" w={CS_MOBILE.w} h={CS_MOBILE.h}>
      <ComingSoonMobileBody d={d} brand={brand} />
    </Board>
  );
}

function ComingSoonMobileBody({ d, brand }: { d: ComingSoon; brand: Brand }) {
  const { t } = usePage();
  return (
    <>
      <div style={{ position: "absolute", top: 26, left: 24, right: 24, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <BrandLogo height={26} />
      </div>
      {brand.image ? <Picture style={{ position: "absolute", left: 24, right: 24, top: 80, height: 200 }} /> : <Shape style={{ position: "absolute", right: -80, top: 50, width: 280, height: 280, borderRadius: "50%", opacity: 0.85 }} />}
      <div style={{ position: "absolute", left: 24, right: 24, top: 310, display: "flex", flexDirection: "column", gap: 18 }}>
        <Pill text={d.eyebrow} size={11} />
        <Fit as="h1" style={{ ...hs(brand, 42), maxHeight: 150 }}>
          <Rich text={d.headline} />
        </Fit>
        <Fit as="p" style={{ ...bs(brand, 15, { color: t.muted }), maxHeight: 88 }}>
          <Rich text={d.sub} />
        </Fit>
        <Waitlist d={d} brand={brand} compact />
        {d.note && (
          <span style={bs(brand, 12, { color: t.muted })}>
            <Rich text={d.note} />
          </span>
        )}
      </div>
      {d.launch && (
        <div style={{ position: "absolute", left: 24, right: 24, bottom: 24, display: "flex", justifyContent: "space-between", borderTop: `1px solid ${t.line}`, paddingTop: 14, ...bs(brand, 12, { color: t.muted }) }}>
          <span>{brand.name}</span>
          <span>
            <Rich text={d.launch} />
          </span>
        </div>
      )}
    </>
  );
}

/* ═════════════ LinkedIn kit ═════════════ */
export const LI = {
  bannerPersonal: { w: 1584, h: 396 },
  bannerCompany: { w: 1128, h: 191 },
  avatar: { w: 400, h: 400 },
  post: { w: 1200, h: 1200 },
  feed: { w: 1080, h: 1520 },
  profile: { w: 1200, h: 820 },
};

export function BannerPersonal({ d, brand }: { d: LinkedIn; brand: Brand }) {
  const { w, h } = LI.bannerPersonal;
  return (
    <Board brand={brand} tone="brand" w={w} h={h}>
      <BannerBody d={d} brand={brand} w={w} h={h} left={470} size={56} />
    </Board>
  );
}

export function BannerCompany({ d, brand }: { d: LinkedIn; brand: Brand }) {
  const { w, h } = LI.bannerCompany;
  return (
    <Board brand={brand} tone="brand" w={w} h={h}>
      <BannerBody d={d} brand={brand} w={w} h={h} left={260} size={32} />
    </Board>
  );
}

/** Text starts right of `left`, clear of where the profile photo overlaps the banner. */
function BannerBody({ d, brand, w, h, left, size }: { d: LinkedIn; brand: Brand; w: number; h: number; left: number; size: number }) {
  const { t } = usePage();
  return (
    <>
      <Shape variant={1} style={{ position: "absolute", left: -h * 0.4, top: -h * 0.4, width: h * 1.3, height: h * 1.3, borderRadius: "50%", opacity: 0.5 }} />
      {/* a brand cut-out is one strong object: don't repeat it under the headline */}
      {!(brand.image && brand.imageCutout) && <Shape variant={2} style={{ position: "absolute", right: -h * 0.35, bottom: -h * 0.6, width: h * 1.1, height: h * 1.1, borderRadius: "50%", opacity: 0.35 }} />}
      <div style={{ position: "absolute", left, right: w * 0.06, top: 0, bottom: 0, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "flex-end", textAlign: "right", gap: size * 0.3 }}>
        <Fit as="h1" style={{ ...hs(brand, size), maxHeight: h * 0.55, width: "100%" }}>
          <Rich text={d.headline} />
        </Fit>
        {d.tagline && (
          <span style={bs(brand, size * 0.38, { color: t.muted })}>
            <Rich text={d.tagline} />
          </span>
        )}
      </div>
    </>
  );
}

export function Avatar({ brand, variant }: { brand: Brand; variant: "logo" | "mark" }) {
  const { w, h } = LI.avatar;
  return (
    <Board brand={brand} tone={variant === "logo" ? "light" : "brand"} w={w} h={h}>
      <AvatarBody variant={variant} />
    </Board>
  );
}

function AvatarBody({ variant }: { variant: "logo" | "mark" }) {
  const { brand, t } = usePage();
  if (variant === "logo" && brand.logo)
    return (
      <div style={{ position: "absolute", inset: 70, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={brand.logo} alt={brand.name} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
      </div>
    );
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: variant === "logo" ? t.bg : undefined }}>
      <span style={hs(brand, brand.mark.length > 2 ? 130 : brand.mark.length > 1 ? 170 : 220, { color: variant === "logo" ? t.accent : t.fg, lineHeight: 1, letterSpacing: "-0.02em" })}>{brand.mark}</span>
    </div>
  );
}

export type PostKind = "announce" | "stat" | "quote";

export function Post({ d, brand, kind }: { d: LinkedInPost; brand: Brand; kind: PostKind }) {
  const tone = kind === "announce" ? "brand" : kind === "stat" ? "light" : "dark";
  return (
    <Board brand={brand} tone={tone} w={LI.post.w} h={LI.post.h}>
      <PostBody d={d} kind={kind} />
    </Board>
  );
}

function PostBody({ d, kind }: { d: LinkedInPost; kind: PostKind }) {
  const { brand, t } = usePage();
  const P = 96;
  return (
    <>
      {kind === "announce" && (brand.image ? <Picture style={{ position: "absolute", right: P, top: P, width: 420, height: 420 }} /> : <Shape style={{ position: "absolute", right: -140, top: -140, width: 640, height: 640, borderRadius: "50%", opacity: 0.55 }} />)}
      <div style={{ position: "absolute", top: P, left: P }}>
        <BrandLogo height={48} />
      </div>
      {kind === "stat" ? (
        <div style={{ position: "absolute", left: P, right: P, top: 260, bottom: 200, display: "flex", flexDirection: "column", justifyContent: "center", gap: 30 }}>
          <Fit style={{ ...hs(brand, 300, { color: t.accent, lineHeight: 0.95, whiteSpace: "nowrap" }), maxHeight: 320 }}>
            <Rich text={d.value || "—"} />
          </Fit>
          <Fit as="h2" style={{ ...hs(brand, 64), maxHeight: 220 }}>
            <Rich text={d.title} />
          </Fit>
          <Fit as="p" style={{ ...bs(brand, 30, { color: t.muted }), maxHeight: 130 }}>
            <Rich text={d.body} />
          </Fit>
        </div>
      ) : kind === "quote" ? (
        <div style={{ position: "absolute", left: P, right: P, top: 230, bottom: 180, display: "flex", flexDirection: "column", justifyContent: "center", gap: 40 }}>
          <span style={hs(brand, 240, { color: t.accent, lineHeight: 0.5, height: 100 })}>“</span>
          <Fit as="p" style={{ ...hs(brand, 72, { lineHeight: 1.15 }), maxHeight: 520 }}>
            <Rich text={d.title} />
          </Fit>
          <span style={bs(brand, 30, { color: t.muted })}>
            <Rich text={d.body} />
          </span>
        </div>
      ) : (
        <div style={{ position: "absolute", left: P, right: P, bottom: 190, display: "flex", flexDirection: "column", gap: 30 }}>
          <Fit as="h2" style={{ ...hs(brand, 120), maxHeight: 420 }}>
            <Rich text={d.title} />
          </Fit>
          <Fit as="p" style={{ ...bs(brand, 34, { color: t.muted }), maxHeight: 150 }}>
            <Rich text={d.body} />
          </Fit>
        </div>
      )}
      <div style={{ position: "absolute", left: P, right: P, bottom: 80, display: "flex", justifyContent: "space-between", borderTop: `2px solid ${t.line}`, paddingTop: 26, ...bs(brand, 24, { color: t.muted }) }}>
        <span>{brand.name}</span>
        <span>{brand.website}</span>
      </div>
    </>
  );
}

/* Mockups: the designs in context (neutral, unbranded social UI). */
const UI = { bg: "#F3F2EF", card: "#FFFFFF", ink: "#1D1D1F", muted: "#6B6B70", line: "#E3E2DE" };

export function FeedMockup({ d, brand }: { d: LinkedIn; brand: Brand }) {
  const { w, h } = LI.feed;
  const s = 920 / LI.post.w;
  return (
    <Board brand={brand} tone="light" w={w} h={h} theme={{ ...pageTheme(brand, "light"), bg: UI.bg, fg: UI.ink }}>
      <div style={{ position: "absolute", left: 80, right: 80, top: 80, background: UI.card, borderRadius: 18, border: `1px solid ${UI.line}`, overflow: "hidden", boxShadow: "0 30px 80px rgba(0,0,0,0.10)" }}>
        <div style={{ display: "flex", gap: 18, alignItems: "center", padding: "28px 32px" }}>
          <div style={{ width: 76, height: 76, borderRadius: 12, overflow: "hidden", flexShrink: 0 }}>
            <div style={{ transform: `scale(${76 / LI.avatar.w})`, transformOrigin: "0 0" }}>
              <Avatar brand={brand} variant={brand.logo ? "logo" : "mark"} />
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 2, fontFamily: "Inter, system-ui, sans-serif" }}>
            <span style={{ fontSize: 26, fontWeight: 600, color: UI.ink }}>{brand.name}</span>
            <span style={{ fontSize: 20, color: UI.muted }}>{brand.industry || brand.tagline || "Company"}</span>
            <span style={{ fontSize: 18, color: UI.muted }}>1h · Edited</span>
          </div>
        </div>
        <div style={{ padding: "0 32px 24px", fontFamily: "Inter, system-ui, sans-serif", fontSize: 22, lineHeight: 1.45, color: UI.ink, maxHeight: 200, overflow: "hidden", whiteSpace: "pre-line" }}>
          <Rich text={d.announce.caption.split("\n").slice(0, 4).join("\n")} />
        </div>
        <div style={{ width: 920, height: 920, overflow: "hidden" }}>
          <div style={{ transform: `scale(${s})`, transformOrigin: "0 0" }}>
            <Post d={d.announce} brand={brand} kind="announce" />
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-around", padding: "22px 32px", borderTop: `1px solid ${UI.line}`, fontFamily: "Inter, system-ui, sans-serif", fontSize: 20, fontWeight: 600, color: UI.muted }}>
          {["Like", "Comment", "Repost", "Send"].map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
      </div>
    </Board>
  );
}

export function ProfileMockup({ d, brand }: { d: LinkedIn; brand: Brand }) {
  const { w, h } = LI.profile;
  const bw = w - 160;
  const s = bw / LI.bannerPersonal.w;
  return (
    <Board brand={brand} tone="light" w={w} h={h} theme={{ ...pageTheme(brand, "light"), bg: UI.bg, fg: UI.ink }}>
      <div style={{ position: "absolute", left: 80, right: 80, top: 80, bottom: 80, background: UI.card, borderRadius: 18, border: `1px solid ${UI.line}`, overflow: "hidden", boxShadow: "0 30px 80px rgba(0,0,0,0.10)" }}>
        <div style={{ width: bw, height: LI.bannerPersonal.h * s, overflow: "hidden" }}>
          <div style={{ transform: `scale(${s})`, transformOrigin: "0 0" }}>
            <BannerPersonal d={d} brand={brand} />
          </div>
        </div>
        <div style={{ position: "absolute", left: 48, top: LI.bannerPersonal.h * s - 110, width: 200, height: 200, borderRadius: "50%", border: "6px solid #fff", overflow: "hidden", background: "#fff" }}>
          <div style={{ transform: `scale(${188 / LI.avatar.w})`, transformOrigin: "0 0" }}>
            <Avatar brand={brand} variant="mark" />
          </div>
        </div>
        <div style={{ position: "absolute", left: 48, right: 48, top: LI.bannerPersonal.h * s + 110, display: "flex", flexDirection: "column", gap: 8, fontFamily: "Inter, system-ui, sans-serif" }}>
          <span style={{ fontSize: 36, fontWeight: 700, color: UI.ink }}>{brand.name}</span>
          <span style={{ fontSize: 22, color: UI.ink }}>
            <Rich text={d.tagline || brand.tagline} />
          </span>
          <span style={{ fontSize: 18, color: UI.muted }}>{[brand.industry, brand.website].filter(Boolean).join(" · ")}</span>
          <div style={{ display: "flex", gap: 14, marginTop: 18 }}>
            <span style={{ padding: "12px 28px", borderRadius: 999, background: brand.colors.primary, color: pageTheme(brand, "brand").fg, fontSize: 19, fontWeight: 600 }}>Follow</span>
            <span style={{ padding: "12px 28px", borderRadius: 999, border: `2px solid ${UI.ink}`, fontSize: 19, fontWeight: 600, color: UI.ink }}>Visit website</span>
          </div>
        </div>
      </div>
    </Board>
  );
}
