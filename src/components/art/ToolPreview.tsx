"use client";

import { useId, useMemo } from "react";
import type { ToolId } from "@/lib/tools";
import { r2, rng } from "@/lib/cn";
import { LightrailsArt, defaultParams } from "./LightrailsArt";

const W = 400;
const H = 250;

function useSvgId() {
  return useId().replace(/[^a-zA-Z0-9_-]/g, "");
}

function Linerails() {
  const lines = 22;
  const chipX = 170;
  const chipW = 60;
  const chipY = 105;
  const chipH = 40;
  const paths = useMemo(() => {
    const out: { d: string; nodes: [number, number][] }[] = [];
    for (let i = 0; i < lines; i++) {
      const y0 = (i + 0.5) * (H / lines);
      const yc = chipY + ((i + 0.5) / lines) * chipH;
      const d = `M0 ${r2(y0)}C${chipX - 80} ${r2(y0)} ${chipX - 50} ${r2(yc)} ${chipX} ${r2(yc)}H${chipX + chipW}C${chipX + chipW + 50} ${r2(yc)} ${chipX + chipW + 80} ${r2(y0)} ${W} ${r2(y0)}`;
      out.push({
        d,
        nodes: [
          [40 + (i % 3) * 10, y0],
          [W - 40 - (i % 4) * 9, y0],
        ],
      });
    }
    return out;
  }, []);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="h-full w-full bg-blue-soft">
      <g fill="none" stroke="#0B0B0C" strokeWidth="0.8">
        {paths.map((p, i) => (
          <path key={i} d={p.d} />
        ))}
      </g>
      <g fill="#0B0B0C">
        {paths.map((p, i) =>
          p.nodes.map(([x, y], j) => <rect key={`${i}-${j}`} x={x - 1.5} y={y - 1.5} width="3" height="3" />),
        )}
      </g>
      <rect x={chipX} y={chipY - 4} width={chipW} height={chipH + 8} fill="#2F4BFF" />
      <g stroke="#B9CCFF" strokeWidth="0.6">
        {Array.from({ length: 6 }, (_, i) => (
          <line key={i} x1={chipX + 6 + i * 9.6} y1={chipY} x2={chipX + 6 + i * 9.6} y2={chipY + chipH} />
        ))}
      </g>
    </svg>
  );
}

function Ascii() {
  const cols = 34;
  const rows = 15;
  const glyphs = "01#*+=-:.SICKLAB/\\<>";
  const cells = useMemo(() => {
    const r = rng(28);
    const heads = Array.from({ length: cols }, () => Math.floor(r() * rows * 1.6));
    const out: { x: number; y: number; ch: string; o: number }[] = [];
    for (let c = 0; c < cols; c++) {
      for (let row = 0; row < rows; row++) {
        const dist = heads[c] - row;
        const o = dist < 0 || dist > 9 ? 0.08 : dist === 0 ? 1 : 0.75 - dist * 0.07;
        out.push({ x: c, y: row, ch: glyphs[Math.floor(r() * glyphs.length)], o: r2(o) });
      }
    }
    return out;
  }, []);
  const cw = W / cols;
  const ch = H / rows;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="h-full w-full bg-navy">
      <g fontFamily="var(--font-geist-mono), monospace" fontSize="11" textAnchor="middle">
        {cells.map((c, i) => (
          <text
            key={i}
            x={r2(c.x * cw + cw / 2)}
            y={r2(c.y * ch + ch * 0.75)}
            fill={c.o === 1 ? "#FFFFFF" : "#B9CCFF"}
            fillOpacity={c.o}
          >
            {c.ch}
          </text>
        ))}
      </g>
    </svg>
  );
}

function LogoGrid() {
  const cx = 200;
  const cy = 125;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="h-full w-full bg-surface">
      <g fill="none" stroke="#2F4BFF" strokeWidth="0.75">
        <circle cx={cx - 30} cy={cy} r="62" />
        <circle cx={cx + 30} cy={cy} r="62" />
        <circle cx={cx} cy={cy} r="96" strokeDasharray="3 3" />
        <line x1="0" y1={cy} x2={W} y2={cy} />
        <line x1={cx} y1="0" x2={cx} y2={H} />
        <line x1={cx - 160} y1={cy - 160} x2={cx + 160} y2={cy + 160} strokeOpacity="0.5" />
        <line x1={cx - 160} y1={cy + 160} x2={cx + 160} y2={cy - 160} strokeOpacity="0.5" />
        <line x1="0" y1={cy - 62} x2={W} y2={cy - 62} strokeOpacity="0.4" />
        <line x1="0" y1={cy + 62} x2={W} y2={cy + 62} strokeOpacity="0.4" />
      </g>
      {/* the mark */}
      <path
        d={`M${cx - 52} ${cy + 44}V${cy - 20}A44 44 0 0 1 ${cx + 36} ${cy - 20}V${cy + 44}H${cx + 8}V${cy - 14}A16 16 0 0 0 ${cx - 24} ${cy - 14}V${cy + 44}Z`}
        fill="#0B0B0C"
      />
      {/* handles */}
      <g stroke="#FF4A1C" strokeWidth="0.75">
        <line x1={cx - 52} y1={cy - 20} x2={cx - 52} y2={cy - 64} />
        <line x1={cx + 36} y1={cy - 20} x2={cx + 36} y2={cy - 64} />
      </g>
      <g fill="#F8F8F4" stroke="#2F4BFF" strokeWidth="1">
        {[
          [cx - 52, cy + 44],
          [cx - 52, cy - 20],
          [cx + 36, cy - 20],
          [cx + 36, cy + 44],
          [cx + 8, cy + 44],
          [cx - 24, cy + 44],
          [cx - 8, cy - 64],
        ].map(([x, y], i) => (
          <rect key={i} x={x - 3} y={y - 3} width="6" height="6" />
        ))}
      </g>
      <g fill="#FF4A1C">
        <rect x={cx - 54} y={cy - 66} width="4" height="4" />
        <rect x={cx + 34} y={cy - 66} width="4" height="4" />
      </g>
    </svg>
  );
}

export function InflateArt({ className }: { className?: string }) {
  const id = useSvgId();
  const cx = 200;
  const cy = 128;
  const r = 44;
  const lobes = [
    [cx, cy - r * 0.95],
    [cx + r * 0.95, cy],
    [cx, cy + r * 0.95],
    [cx - r * 0.95, cy],
  ];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={className ?? "h-full w-full bg-pink"}>
      <defs>
        <radialGradient id={`${id}-l`} cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.35" stopColor="#B9CCFF" />
          <stop offset="0.8" stopColor="#2F4BFF" />
          <stop offset="1" stopColor="#1A2A99" />
        </radialGradient>
        <pattern id={`${id}-tw`} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <rect width="4" height="1.4" fill="#05051A" fillOpacity="0.12" />
        </pattern>
        <radialGradient id={`${id}-sh`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#05051A" stopOpacity="0.25" />
          <stop offset="1" stopColor="#05051A" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={cx + 6} cy={cy + r * 2.15} rx={r * 2.2} ry={r * 0.35} fill={`url(#${id}-sh)`} />
      <path d={`M${cx} ${cy + 20}C${cx + 6} ${cy + 60} ${cx + 22} ${cy + 80} ${cx + 30} ${cy + 96}`} stroke="#2F4BFF" strokeWidth="9" fill="none" strokeLinecap="round" />
      {lobes.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill={`url(#${id}-l)`} />
          <circle cx={x} cy={y} r={r} fill={`url(#${id}-tw)`} />
          <circle cx={x} cy={y} r={r * 0.62} fill="none" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="0.8" strokeDasharray="2.5 2.5" />
        </g>
      ))}
      <circle cx={cx} cy={cy} r={r * 0.42} fill={`url(#${id}-l)`} />
    </svg>
  );
}

function Dim({ x, y, children }: { x: number; y: number; children: string }) {
  return (
    <text x={x} y={y} fontFamily="var(--font-geist-mono)" fontSize="6.5" letterSpacing="0.6" fill="#76767A">
      {children}
    </text>
  );
}

/** One message, four ad sizes. */
export function AdBannerArt({ className }: { className?: string }) {
  const code = ["export default async function", "  const posts = await db.list()", "  return <Feed posts={posts} />", "}"];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={className ?? "h-full w-full bg-[#ECECE6]"}>
      {/* landscape feed 1200×628 */}
      <rect x="22" y="30" width="206" height="108" fill="#05051A" />
      <rect x="34" y="44" width="34" height="3" fill="#FF4A1C" />
      <text x="34" y="66" fontFamily="var(--font-geist-sans)" fontWeight="700" fontSize="14" letterSpacing="-0.5" fill="#F8F8F4">Server</text>
      <text x="34" y="81" fontFamily="var(--font-geist-sans)" fontWeight="700" fontSize="14" letterSpacing="-0.5" fill="#F8F8F4">Components</text>
      <rect x="34" y="90" width="66" height="3" fill="#F8F8F4" fillOpacity="0.45" />
      <rect x="34" y="112" width="42" height="13" fill="#FF4A1C" />
      <rect x="40" y="117.5" width="30" height="2" fill="#FFFFFF" />
      <g transform="translate(124 46)">
        <rect width="92" height="76" fill="#0B0B14" stroke="#F8F8F4" strokeOpacity="0.18" />
        <rect width="92" height="10" fill="#F8F8F4" fillOpacity="0.06" />
        {["#FF5F57", "#FEBC2E", "#28C840"].map((c, i) => (
          <circle key={c} cx={6 + i * 5} cy="5" r="1.5" fill={c} />
        ))}
        {code.map((l, i) => (
          <text key={i} x="5" y={22 + i * 9} fontFamily="var(--font-geist-mono)" fontSize="4.4" fill={i === 0 ? "#FF4A1C" : "#E8E8EC"}>
            {l}
          </text>
        ))}
      </g>
      <Dim x={22} y={148}>1200×628</Dim>
      {/* square 1080×1080 */}
      <rect x="242" y="30" width="78" height="78" fill="#F8F8F4" stroke="#0B0B0C" strokeOpacity="0.15" />
      <text x="250" y="62" fontFamily="var(--font-geist-sans)" fontWeight="700" fontSize="22" letterSpacing="-1" fill="#FF4A1C">TS</text>
      <rect x="250" y="76" width="54" height="4" fill="#0B0B0C" />
      <rect x="250" y="84" width="38" height="4" fill="#0B0B0C" />
      <rect x="250" y="95" width="24" height="5" fill="#0B0B0C" />
      <Dim x={242} y={118}>1080²</Dim>
      {/* story 1080×1920 */}
      <rect x="334" y="30" width="48" height="86" fill="#2F4BFF" />
      <rect x="334" y="30" width="48" height="36" fill="#05051A" fillOpacity="0.25" />
      <text x="340" y="56" fontFamily="var(--font-geist-sans)" fontWeight="700" fontSize="10" fill="#B9CCFF">K8s</text>
      <rect x="340" y="76" width="34" height="3" fill="#FFFFFF" />
      <rect x="340" y="82" width="26" height="3" fill="#FFFFFF" />
      <rect x="340" y="100" width="22" height="8" fill="#B9CCFF" />
      <Dim x={334} y={126}>9:16</Dim>
      {/* leaderboard 728×90 */}
      <rect x="22" y="168" width="360" height="45" fill="#121212" />
      <rect x="22" y="168" width="52" height="45" fill="#FFC400" fillOpacity="0.85" />
      <text x="30" y="197" fontFamily="var(--font-geist-sans)" fontWeight="700" fontSize="15" fill="#121212">RS</text>
      <text x="86" y="187" fontFamily="var(--font-geist-sans)" fontWeight="700" fontSize="10" letterSpacing="-0.3" fill="#FAFAFA">Memory safety without a GC</text>
      <rect x="86" y="194" width="110" height="2.5" fill="#FAFAFA" fillOpacity="0.45" />
      <rect x="318" y="182" width="52" height="17" fill="#FFC400" />
      <rect x="326" y="189.5" width="36" height="2" fill="#121212" />
      <Dim x={22} y={225}>728×90 · leaderboard</Dim>
      <Dim x={330} y={225}>+40 sizes</Dim>
    </svg>
  );
}

/** Brand in, launch kit out: deck, one-pager, phone and a social post. */
export function ToolkitArt({ className }: { className?: string }) {
  const sans = "var(--font-geist-sans)";
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={className ?? "h-full w-full bg-[#ECECE6]"}>
      {/* deck slide 16:9 */}
      <rect x="22" y="30" width="196" height="110" fill="#1F3A5F" />
      <circle cx="196" cy="44" r="44" fill="#9CC5E0" fillOpacity="0.5" />
      <circle cx="184" cy="38" r="14" fill="#F2A541" />
      <rect x="34" y="42" width="12" height="12" rx="3" fill="#F2A541" />
      <text x="34" y="104" fontFamily={sans} fontWeight="700" fontSize="19" letterSpacing="-0.8" fill="#F6F4EF">Northwind</text>
      <rect x="34" y="113" width="96" height="3" fill="#F6F4EF" fillOpacity="0.55" />
      <rect x="34" y="126" width="40" height="2" fill="#F6F4EF" fillOpacity="0.35" />
      <Dim x={22} y={150}>Deck · 16:9</Dim>
      {/* one-pager A4 */}
      <rect x="232" y="30" width="72" height="102" fill="#F6F4EF" stroke="#0B0B0C" strokeOpacity="0.15" />
      <rect x="232" y="30" width="72" height="34" fill="#1F3A5F" />
      <rect x="238" y="48" width="46" height="4" fill="#F6F4EF" />
      <rect x="238" y="55" width="30" height="2" fill="#F6F4EF" fillOpacity="0.5" />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={238 + i * 20.5} y="72" width="18" height="16" fill="#1F3A5F" fillOpacity="0.08" />
      ))}
      {[0, 1, 2].map((i) => (
        <text key={i} x={238 + i * 21} y="102" fontFamily={sans} fontWeight="700" fontSize="8" fill="#F2A541">
          {["40", "18%", "3×"][i]}
        </text>
      ))}
      <rect x="238" y="110" width="60" height="1" fill="#0B0B0C" fillOpacity="0.2" />
      <rect x="232" y="122" width="72" height="10" fill="#101820" />
      <Dim x={232} y={142}>A4</Dim>
      {/* phone coming soon */}
      <rect x="318" y="30" width="60" height="112" rx="8" fill="#101820" />
      <circle cx="362" cy="52" r="16" fill="#1F3A5F" />
      <circle cx="356" cy="48" r="6" fill="#F2A541" />
      <rect x="326" y="78" width="30" height="5" rx="2.5" fill="none" stroke="#F2A541" strokeWidth="1" />
      <rect x="326" y="89" width="44" height="5" fill="#F6F4EF" />
      <rect x="326" y="97" width="34" height="5" fill="#F6F4EF" />
      <rect x="326" y="110" width="44" height="9" rx="2" fill="#F6F4EF" fillOpacity="0.1" />
      <rect x="326" y="122" width="44" height="9" rx="2" fill="#F2A541" />
      <Dim x={318} y={152}>Coming soon</Dim>
      {/* linkedin banner + post */}
      <rect x="22" y="166" width="196" height="40" fill="#1F3A5F" />
      <circle cx="40" cy="206" r="15" fill="#F6F4EF" stroke="#ECECE6" strokeWidth="3" />
      <text x="34" y="210" fontFamily={sans} fontWeight="700" fontSize="10" fill="#1F3A5F">N</text>
      <rect x="120" y="180" width="88" height="5" fill="#F6F4EF" />
      <rect x="148" y="190" width="60" height="2.5" fill="#F6F4EF" fillOpacity="0.5" />
      <rect x="232" y="166" width="54" height="54" fill="#F6F4EF" stroke="#0B0B0C" strokeOpacity="0.15" />
      <text x="238" y="196" fontFamily={sans} fontWeight="700" fontSize="17" letterSpacing="-0.6" fill="#F2A541">18%</text>
      <rect x="238" y="203" width="38" height="3" fill="#101820" />
      <rect x="296" y="166" width="54" height="54" fill="#101820" />
      <text x="302" y="190" fontFamily={sans} fontWeight="700" fontSize="20" fill="#F2A541">“</text>
      <rect x="302" y="196" width="40" height="3" fill="#F6F4EF" />
      <rect x="302" y="202" width="28" height="3" fill="#F6F4EF" />
      <rect x="302" y="211" width="10" height="1.5" fill="#F2A541" />
      <rect x="360" y="166" width="18" height="10" fill="none" stroke="#FF4A1C" strokeDasharray="2 1.5" />
      <Dim x={22} y={232}>LinkedIn kit</Dim>
      <Dim x={316} y={232}>[[gaps]]</Dim>
    </svg>
  );
}

export function ToolPreview({ id, animated = false }: { id: ToolId; animated?: boolean }) {
  switch (id) {
    case "lightrails":
      return (
        <LightrailsArt
          params={{ ...defaultParams, flareSpan: 18, count: 44, glow: 30, grain: 10 }}
          width={W}
          height={H}
          animated={animated}
        />
      );
    case "linerails":
      return <Linerails />;
    case "ascii":
      return <Ascii />;
    case "logo-grid":
      return <LogoGrid />;
    case "inflate":
      return <InflateArt />;
    case "ad-banner":
      return <AdBannerArt />;
    case "toolkit":
      return <ToolkitArt />;
  }
}
