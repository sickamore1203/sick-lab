"use client";

import { memo, useId, useMemo } from "react";
import { r2, rng } from "@/lib/cn";

export type RailMode = "perspective-fan" | "rays" | "tunnel" | "spiral";
export type Easing = "linear" | "ease" | "steps";

export type RailParams = {
  mode: RailMode;
  baseWidth: number; // % of card width at the outer edge
  flareSpan: number; // vanishing point height, % of card height
  flareCurve: number; // -100..100
  count: number;
  coreHeat: number; // 0..100
  strokeWidth: number; // px in a 400-wide card
  outerEdge: number; // 0..100
  centreSeam: boolean;
  speed: number; // %
  stretch: number; // pulse length, % of rail
  spread: number; // pulses per rail
  jitter: number; // 0..100
  period: number; // seconds
  lifetime: number; // trail visibility 0..100
  easing: Easing;
  grain: number;
  blur: number;
  glow: number;
  theme: ThemeId;
};

export type ThemeId = "signal" | "paper" | "ember" | "ice" | "orchid" | "blueprint" | "mono" | "lab";

export type Theme = { id: ThemeId; name: string; bg: string; line: string; core: string; text: string };

export const themes: Theme[] = [
  { id: "signal", name: "Signal", bg: "#05051A", line: "#2F4BFF", core: "#FFFFFF", text: "#F8F8F4" },
  { id: "blueprint", name: "Blueprint", bg: "#2F4BFF", line: "#B9CCFF", core: "#FFFFFF", text: "#F8F8F4" },
  { id: "ice", name: "Ice", bg: "#0A1030", line: "#B9CCFF", core: "#FFFFFF", text: "#F8F8F4" },
  { id: "orchid", name: "Orchid", bg: "#1A0716", line: "#F4C4E8", core: "#FFFFFF", text: "#F8F8F4" },
  { id: "ember", name: "Ember", bg: "#140603", line: "#FF4A1C", core: "#FFD9B0", text: "#F8F8F4" },
  { id: "mono", name: "Mono", bg: "#0B0B0C", line: "#76767A", core: "#FFFFFF", text: "#F8F8F4" },
  { id: "paper", name: "Paper", bg: "#F8F8F4", line: "#0B0B0C", core: "#2F4BFF", text: "#0B0B0C" },
  { id: "lab", name: "Lab", bg: "#EDEDE8", line: "#2F4BFF", core: "#05051A", text: "#0B0B0C" },
];

export const themeById = (id: ThemeId) => themes.find((t) => t.id === id) ?? themes[0];

export const defaultParams: RailParams = {
  mode: "perspective-fan",
  baseWidth: 160,
  flareSpan: 28,
  flareCurve: 0,
  count: 56,
  coreHeat: 70,
  strokeWidth: 1.2,
  outerEdge: 40,
  centreSeam: true,
  speed: 100,
  stretch: 18,
  spread: 2,
  jitter: 60,
  period: 4,
  lifetime: 35,
  easing: "linear",
  grain: 18,
  blur: 0,
  glow: 45,
  theme: "signal",
};

function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (p: number, s: number) => (p >> s) & 255;
  const c = (s: number) => Math.round(ch(pa, s) + (ch(pb, s) - ch(pa, s)) * t);
  return `rgb(${c(16)} ${c(8)} ${c(0)})`;
}

type Rail = { d: string; t: number; seed: number };

const rand = (() => {
  const r = rng(7);
  return Array.from({ length: 512 }, () => r());
})();

function buildRails(p: RailParams, W: number, H: number): { rails: Rail[]; cx: number; cy: number } {
  const rails: Rail[] = [];
  const n = Math.max(3, Math.round(p.count));
  const curve = p.flareCurve / 100;
  switch (p.mode) {
    case "perspective-fan": {
      const cx = W / 2;
      const cy = (H * p.flareSpan) / 100;
      const half = (W * p.baseWidth) / 200;
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0 : (i / (n - 1)) * 2 - 1; // -1..1
        const ex = cx + t * half;
        const ey = H + 4;
        const mx = (cx + ex) / 2 + curve * (ey - cy) * 0.5 * Math.sign(t || 1) * Math.abs(t);
        const my = (cy + ey) / 2;
        rails.push({ d: `M${r2(cx)} ${r2(cy)}Q${r2(mx)} ${r2(my)} ${r2(ex)} ${r2(ey)}`, t, seed: i });
      }
      return { rails, cx, cy };
    }
    case "rays": {
      const cx = W / 2;
      const cy = (H * p.flareSpan) / 100;
      const R = Math.hypot(W, H);
      const inner = (p.baseWidth / 200) * 30;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const sx = cx + Math.cos(a) * inner;
        const sy = cy + Math.sin(a) * inner;
        const ex = cx + Math.cos(a) * R;
        const ey = cy + Math.sin(a) * R;
        const ca = a + curve * 0.6;
        const mx = cx + Math.cos(ca) * R * 0.45;
        const my = cy + Math.sin(ca) * R * 0.45;
        rails.push({
          d: `M${r2(sx)} ${r2(sy)}Q${r2(mx)} ${r2(my)} ${r2(ex)} ${r2(ey)}`,
          t: Math.cos(a),
          seed: i,
        });
      }
      return { rails, cx, cy };
    }
    case "tunnel": {
      const cx = W / 2;
      const cy = (H * p.flareSpan) / 100 + H * 0.2;
      const rings = Math.max(4, Math.round(n / 4));
      const k = 0.78 + (p.baseWidth / 200) * 0.15;
      for (let i = 0; i < rings; i++) {
        const s = Math.pow(k, i);
        const w = W * 1.1 * s;
        const h = H * 1.1 * s;
        const x0 = cx - w / 2;
        const y0 = cy - h / 2;
        const tw = r2(curve * 40 * s);
        rails.push({
          d: `M${r2(x0)} ${r2(y0)}L${r2(x0 + w)} ${r2(y0 + tw)}L${r2(x0 + w)} ${r2(y0 + h)}L${r2(x0)} ${r2(y0 + h - tw)}Z`,
          t: 1 - i / rings,
          seed: i,
        });
      }
      const corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ];
      for (let c = 0; c < 4; c++) {
        const [sx, sy] = corners[c];
        rails.push({
          d: `M${r2(cx)} ${r2(cy)}L${r2(cx + sx * W * 0.7)} ${r2(cy + sy * H * 0.7)}`,
          t: 1,
          seed: 100 + c,
        });
      }
      return { rails, cx, cy };
    }
    case "spiral": {
      const cx = W / 2;
      const cy = (H * p.flareSpan) / 100 + H * 0.2;
      const arms = Math.max(3, Math.round(n / 4));
      const turns = 1.2 + curve * 0.9;
      const R = Math.hypot(W, H) * 0.75;
      for (let a = 0; a < arms; a++) {
        const off = (a / arms) * Math.PI * 2;
        let d = "";
        const steps = 48;
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const ang = off + u * turns * Math.PI * 2;
          const r = Math.pow(u, 1.6) * R * (p.baseWidth / 160);
          d += `${s ? "L" : "M"}${r2(cx + Math.cos(ang) * r)} ${r2(cy + Math.sin(ang) * r)}`;
        }
        rails.push({ d, t: Math.cos(off), seed: a });
      }
      return { rails, cx, cy };
    }
  }
}

type Props = {
  params: RailParams;
  width?: number;
  height?: number;
  animated?: boolean;
  className?: string;
  title?: string;
};

/**
 * Placeholder render for the Lightrails engine: SVG rails with travelling
 * pulses (stroke-dash animation). Real engine will be WebGL.
 */
function LightrailsArtImpl({ params, width = 400, height = 500, animated = true, className, title }: Props) {
  const p = params;
  const rawId = useId();
  const id = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const theme = themeById(p.theme);
  const { rails, cx, cy } = useMemo(() => buildRails(params, width, height), [params, width, height]);
  const core = mix(theme.line, theme.core, p.coreHeat / 100);
  const R = Math.hypot(width, height);
  const duration = Math.max(0.3, p.period / Math.max(0.05, p.speed / 100));
  const pulses = Math.max(1, Math.round(p.spread));
  const seg = 100 / pulses;
  const dash = Math.min(seg * 0.95, Math.max(0.5, (p.stretch / 100) * seg * 2));
  const timing = p.easing === "linear" ? "linear" : p.easing === "ease" ? "ease-in-out" : "steps(12, end)";

  const pulseStyle = (seed: number) => ({
    strokeDasharray: `${r2(dash)} ${r2(seg - dash)}`,
    animation: `rail-run ${r2(duration)}s ${timing} infinite`,
    animationDelay: `${r2(-rand[seed % 512] * duration * (p.jitter / 100))}s`,
    animationPlayState: animated ? "running" : "paused",
  });

  const edge = (t: number) => {
    const e = Math.max(0, (Math.abs(t) - 0.82) / 0.18);
    return 1 + e * (p.outerEdge / 100) * 2.2;
  };

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid slice"
      className={className}
      role="img"
      aria-label={title ?? "Lightrails artwork"}
      style={{ display: "block", width: "100%", height: "100%", background: theme.bg }}
    >
      <defs>
        <radialGradient id={`${id}-trail`} gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r={R}>
          <stop offset="0" stopColor={theme.line} stopOpacity="0" />
          <stop offset="0.25" stopColor={theme.line} stopOpacity="0.6" />
          <stop offset="1" stopColor={theme.line} stopOpacity="1" />
        </radialGradient>
        <radialGradient id={`${id}-pulse`} gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r={R * 0.9}>
          <stop offset="0" stopColor={core} stopOpacity="0" />
          <stop offset="0.18" stopColor={core} stopOpacity="0.85" />
          <stop offset="1" stopColor={theme.core} stopOpacity="1" />
        </radialGradient>
        <filter id={`${id}-glow`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={r2(1 + (p.glow / 100) * 6)} />
        </filter>
        <filter id={`${id}-blur`}>
          <feGaussianBlur stdDeviation={r2((p.blur / 100) * 4)} />
        </filter>
        <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </defs>

      <g filter={p.blur > 0 ? `url(#${id}-blur)` : undefined}>
        {/* trails */}
        <g fill="none" stroke={`url(#${id}-trail)`} opacity={r2(p.lifetime / 100)}>
          {rails.map((r) => (
            <path key={`t${r.seed}`} d={r.d} strokeWidth={r2(p.strokeWidth * 0.6 * edge(r.t))} />
          ))}
        </g>
        {/* glow pass */}
        {p.glow > 0 && (
          <g
            fill="none"
            stroke={`url(#${id}-pulse)`}
            filter={`url(#${id}-glow)`}
            opacity={r2(0.35 + (p.glow / 100) * 0.65)}
          >
            {rails.map((r) => (
              <path
                key={`g${r.seed}`}
                className="rail-pulse"
                d={r.d}
                pathLength={100}
                strokeWidth={r2(p.strokeWidth * 3 * edge(r.t))}
                style={pulseStyle(r.seed)}
              />
            ))}
          </g>
        )}
        {/* pulses */}
        <g fill="none" stroke={`url(#${id}-pulse)`}>
          {rails.map((r) => (
            <path
              key={`p${r.seed}`}
              className="rail-pulse"
              d={r.d}
              pathLength={100}
              strokeWidth={r2(p.strokeWidth * edge(r.t))}
              style={pulseStyle(r.seed)}
            />
          ))}
        </g>
        {p.centreSeam && (
          <line
            x1={cx}
            y1={p.mode === "perspective-fan" ? cy : 0}
            x2={cx}
            y2={height}
            stroke={theme.core}
            strokeOpacity={0.55}
            strokeWidth={r2(Math.max(0.6, p.strokeWidth * 0.8))}
          />
        )}
      </g>

      {p.grain > 0 && (
        <rect
          width={width}
          height={height}
          filter={`url(#${id}-grain)`}
          opacity={r2((p.grain / 100) * 0.35)}
          style={{ mixBlendMode: "overlay" }}
        />
      )}
    </svg>
  );
}

export const LightrailsArt = memo(LightrailsArtImpl);

export const railModes: { value: RailMode; label: string }[] = [
  { value: "perspective-fan", label: "Perspective fan" },
  { value: "rays", label: "Rays" },
  { value: "tunnel", label: "Tunnel" },
  { value: "spiral", label: "Spiral" },
];
