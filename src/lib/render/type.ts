import { drawGrain, fonts } from "@/lib/export";

export type TypeRamp = "ice" | "signal" | "ember" | "orchid" | "mono";
export type TypeBg = "navy" | "ink" | "paper" | "blue";

export type TypeParams = {
  text: string;
  stripes: number;
  thickness: number;
  angle: number;
  scan: number;
  weight: number;
  tracking: number;
  size: number;
  glow: number;
  ramp: TypeRamp;
  bg: TypeBg;
  grain: number;
  guides: boolean;
};

export const typeRamps: { id: TypeRamp; name: string; stops: string[] }[] = [
  { id: "ice", name: "Ice", stops: ["#FFFFFF", "#B9CCFF", "#2F4BFF"] },
  { id: "signal", name: "Signal", stops: ["#B9CCFF", "#2F4BFF", "#05051A"] },
  { id: "ember", name: "Ember", stops: ["#FFF1E0", "#FF4A1C", "#5A1205"] },
  { id: "orchid", name: "Orchid", stops: ["#FFFFFF", "#F4C4E8", "#2F4BFF"] },
  { id: "mono", name: "Mono", stops: ["#FFFFFF", "#B5B5B8", "#3A3A3E"] },
];

export const typeBgs: { id: TypeBg; name: string; color: string; guide: string }[] = [
  { id: "navy", name: "Navy", color: "#05051A", guide: "rgba(185,204,255,0.18)" },
  { id: "ink", name: "Ink", color: "#0B0B0C", guide: "rgba(248,248,244,0.14)" },
  { id: "blue", name: "Blue", color: "#2F4BFF", guide: "rgba(248,248,244,0.25)" },
  { id: "paper", name: "Paper", color: "#F8F8F4", guide: "rgba(11,11,12,0.12)" },
];

export const defaultTypeParams: TypeParams = {
  text: "Aa",
  stripes: 28,
  thickness: 55,
  angle: 0,
  scan: 40,
  weight: 700,
  tracking: -4,
  size: 70,
  glow: 35,
  ramp: "ice",
  bg: "navy",
  grain: 6,
  guides: true,
};

let off: HTMLCanvasElement | null = null;

export function drawType(ctx: CanvasRenderingContext2D, p: TypeParams, w: number, h: number, t: number, opts: { guides?: boolean } = {}) {
  const bg = typeBgs.find((b) => b.id === p.bg) ?? typeBgs[0];
  const ramp = typeRamps.find((r) => r.id === p.ramp) ?? typeRamps[0];
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = bg.color;
  ctx.fillRect(0, 0, w, h);

  const text = p.text || " ";
  const sans = fonts.sans();
  // fit text to size% of width and ~70% of height
  let fs = h * 0.7;
  ctx.font = `${p.weight} ${fs}px ${sans}`;
  const ls = (p.tracking / 100) * fs;
  const measure = () => ctx.measureText(text).width + ls * Math.max(0, [...text].length - 1);
  const target = (w * p.size) / 100;
  fs = Math.min(fs * (target / Math.max(1, measure())), h * (p.size / 100) * 1.15);
  ctx.font = `${p.weight} ${fs}px ${sans}`;
  const lsPx = (p.tracking / 100) * fs;
  const m = ctx.measureText(text);
  const asc = m.actualBoundingBoxAscent || fs * 0.72;
  const desc = m.actualBoundingBoxDescent || 0;
  const baseline = h / 2 + (asc - desc) / 2;
  const top = baseline - asc;
  const bottom = baseline + desc;

  if (opts.guides ?? p.guides) {
    ctx.strokeStyle = bg.guide;
    ctx.lineWidth = Math.max(1, w / 1600);
    ctx.setLineDash([Math.max(2, w / 300), Math.max(2, w / 300)]);
    for (const y of [top, baseline, baseline - fs * 0.52, bottom]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // offscreen glyph layer
  if (!off) off = document.createElement("canvas");
  if (off.width !== w || off.height !== h) {
    off.width = w;
    off.height = h;
  }
  const o = off.getContext("2d")!;
  o.setTransform(1, 0, 0, 1, 0, 0);
  o.clearRect(0, 0, w, h);
  o.globalCompositeOperation = "source-over";
  o.font = `${p.weight} ${fs}px ${sans}`;
  o.textAlign = "center";
  o.textBaseline = "alphabetic";
  if ("letterSpacing" in o) (o as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${lsPx}px`;
  o.fillStyle = "#fff";
  o.fillText(text, w / 2 + lsPx / 2, baseline);
  if ("letterSpacing" in o) (o as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";

  // stripes: clip glyph to bands
  o.globalCompositeOperation = "destination-in";
  const period = (bottom - top) / Math.max(2, p.stripes);
  const band = period * (p.thickness / 100);
  const shift = ((t * (p.scan / 100) * period * 2) % period + period) % period;
  o.save();
  o.translate(w / 2, h / 2);
  o.rotate((p.angle * Math.PI) / 180);
  o.translate(-w / 2, -h / 2);
  o.beginPath();
  const span = Math.hypot(w, h);
  for (let y = top - span; y < h + span; y += period) o.rect(-span, y + shift, w + span * 2, band);
  o.fillStyle = "#000";
  o.fill();
  o.restore();

  // gradient colour
  o.globalCompositeOperation = "source-in";
  const g = o.createLinearGradient(0, top, 0, bottom);
  ramp.stops.forEach((c, i) => g.addColorStop(i / (ramp.stops.length - 1), c));
  o.fillStyle = g;
  o.fillRect(0, 0, w, h);
  o.globalCompositeOperation = "source-over";

  if (p.glow > 0) {
    ctx.save();
    ctx.filter = `blur(${((p.glow / 100) * fs * 0.06).toFixed(1)}px)`;
    ctx.globalAlpha = 0.25 + (p.glow / 100) * 0.6;
    ctx.drawImage(off, 0, 0);
    ctx.restore();
  }
  ctx.drawImage(off, 0, 0);
  ctx.restore();
  drawGrain(ctx, w, h, (p.grain / 100) * 0.35);
}

/* ───── Code export ───── */
export function typeCss(p: TypeParams, px = 200) {
  const ramp = typeRamps.find((r) => r.id === p.ramp)!;
  const period = (px * 0.72) / p.stripes;
  const band = (period * p.thickness) / 100;
  const dur = p.scan > 0 ? (1 / (p.scan / 100)) / 2 : 0;
  return `/* Sick Lab · MacBook Pro Type · EXP—04 */
.sick-type {
  font-family: "Geist", ui-sans-serif, system-ui, sans-serif;
  font-weight: ${p.weight};
  font-size: ${px}px;
  line-height: 1;
  letter-spacing: ${(p.tracking / 100).toFixed(3)}em;
  background-image: linear-gradient(180deg, ${ramp.stops.map((c, i) => `${c} ${Math.round((i / (ramp.stops.length - 1)) * 100)}%`).join(", ")});
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  -webkit-mask-image: repeating-linear-gradient(${180 + p.angle}deg, #000 0 ${band.toFixed(2)}px, transparent ${band.toFixed(2)}px ${period.toFixed(2)}px);
  mask-image: repeating-linear-gradient(${180 + p.angle}deg, #000 0 ${band.toFixed(2)}px, transparent ${band.toFixed(2)}px ${period.toFixed(2)}px);${
    p.glow > 0 ? `\n  filter: drop-shadow(0 0 ${((p.glow / 100) * px * 0.05).toFixed(1)}px ${ramp.stops[1]});` : ""
  }${dur ? `\n  animation: sick-type-scan ${dur.toFixed(2)}s linear infinite;` : ""}
}
${dur ? `@keyframes sick-type-scan {\n  to { -webkit-mask-position: 0 ${period.toFixed(2)}px; mask-position: 0 ${period.toFixed(2)}px; }\n}\n` : ""}
/* <span class="sick-type">${p.text.replace(/</g, "&lt;")}</span> */
`;
}

export function typeSvg(p: TypeParams) {
  const ramp = typeRamps.find((r) => r.id === p.ramp)!;
  const bg = typeBgs.find((b) => b.id === p.bg)!;
  const W = 1600;
  const H = 1000;
  const fs = 520;
  const period = (fs * 0.72) / p.stripes;
  const band = (period * p.thickness) / 100;
  const esc = p.text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const dur = p.scan > 0 ? (1 / (p.scan / 100)) / 2 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <!-- Sick Lab · MacBook Pro Type · EXP—04 -->
  <defs>
    <linearGradient id="ramp" x1="0" y1="0" x2="0" y2="1">
${ramp.stops.map((c, i) => `      <stop offset="${i / (ramp.stops.length - 1)}" stop-color="${c}"/>`).join("\n")}
    </linearGradient>
    <pattern id="bands" width="${W}" height="${period.toFixed(2)}" patternUnits="userSpaceOnUse" patternTransform="rotate(${p.angle})">
      <rect width="${W}" height="${band.toFixed(2)}" fill="#fff"/>${dur ? `\n      <animateTransform attributeName="patternTransform" type="translate" from="0 0" to="0 ${period.toFixed(2)}" dur="${dur.toFixed(2)}s" repeatCount="indefinite" additive="sum"/>` : ""}
    </pattern>
    <mask id="stripes"><rect width="${W}" height="${H}" fill="url(#bands)"/></mask>
  </defs>
  <rect width="${W}" height="${H}" fill="${bg.color}"/>
  <text x="${W / 2}" y="${H / 2 + fs * 0.36}" text-anchor="middle" font-family="Geist, ui-sans-serif, system-ui, sans-serif" font-weight="${p.weight}" font-size="${fs}" letter-spacing="${((p.tracking / 100) * fs).toFixed(1)}" fill="url(#ramp)" mask="url(#stripes)">${esc}</text>
</svg>
`;
}
