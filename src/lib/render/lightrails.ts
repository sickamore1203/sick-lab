import type { RailParams } from "@/components/art/LightrailsArt";
import { themeById } from "@/components/art/LightrailsArt";
import { rng } from "@/lib/cn";
import { drawGrain } from "@/lib/export";

type Pt = [number, number];
type Rail = { pts: Pt[]; cum: number[]; len: number; t: number; seed: number };

const rand = (() => {
  const r = rng(7);
  return Array.from({ length: 512 }, () => r());
})();

function quad(a: Pt, c: Pt, b: Pt, n = 40): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const v = 1 - u;
    out.push([v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]]);
  }
  return out;
}

function finish(pts: Pt[], t: number, seed: number): Rail {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, len: cum[cum.length - 1] || 1, t, seed };
}

export function railGeometry(p: RailParams, W: number, H: number): { rails: Rail[]; cx: number; cy: number } {
  const rails: Rail[] = [];
  const n = Math.max(3, Math.round(p.count));
  const curve = p.flareCurve / 100;
  if (p.mode === "perspective-fan") {
    const cx = W / 2;
    const cy = (H * p.flareSpan) / 100;
    const half = (W * p.baseWidth) / 200;
    for (let i = 0; i < n; i++) {
      const t = (i / (n - 1)) * 2 - 1;
      const ex = cx + t * half;
      const ey = H + 4;
      const mx = (cx + ex) / 2 + curve * (ey - cy) * 0.5 * Math.sign(t || 1) * Math.abs(t);
      rails.push(finish(quad([cx, cy], [mx, (cy + ey) / 2], [ex, ey]), t, i));
    }
    return { rails, cx, cy };
  }
  if (p.mode === "rays") {
    const cx = W / 2;
    const cy = (H * p.flareSpan) / 100;
    const R = Math.hypot(W, H);
    const inner = (p.baseWidth / 200) * 30;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const ca = a + curve * 0.6;
      rails.push(finish(quad([cx + Math.cos(a) * inner, cy + Math.sin(a) * inner], [cx + Math.cos(ca) * R * 0.45, cy + Math.sin(ca) * R * 0.45], [cx + Math.cos(a) * R, cy + Math.sin(a) * R]), Math.cos(a), i));
    }
    return { rails, cx, cy };
  }
  if (p.mode === "tunnel") {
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
      const tw = curve * 40 * s;
      rails.push(finish([[x0, y0], [x0 + w, y0 + tw], [x0 + w, y0 + h], [x0, y0 + h - tw], [x0, y0]], 1 - i / rings, i));
    }
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy], c) => rails.push(finish([[cx, cy], [cx + sx * W * 0.7, cy + sy * H * 0.7]], 1, 100 + c)));
    return { rails, cx, cy };
  }
  const cx = W / 2;
  const cy = (H * p.flareSpan) / 100 + H * 0.2;
  const arms = Math.max(3, Math.round(n / 4));
  const turns = 1.2 + curve * 0.9;
  const R = Math.hypot(W, H) * 0.75;
  for (let a = 0; a < arms; a++) {
    const off = (a / arms) * Math.PI * 2;
    const pts: Pt[] = [];
    for (let s = 0; s <= 64; s++) {
      const u = s / 64;
      const ang = off + u * turns * Math.PI * 2;
      const r = Math.pow(u, 1.6) * R * (p.baseWidth / 160);
      pts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
    }
    rails.push(finish(pts, Math.cos(off), a));
  }
  return { rails, cx, cy };
}

function strokeRange(ctx: CanvasRenderingContext2D, r: Rail, s0: number, s1: number) {
  // stroke the sub-polyline between arc lengths s0..s1 (s in [0, len])
  const { pts, cum } = r;
  let i = 1;
  while (i < pts.length - 1 && cum[i] < s0) i++;
  const at = (s: number, j: number): Pt => {
    const a = pts[j - 1];
    const b = pts[j];
    const seg = cum[j] - cum[j - 1] || 1;
    const u = Math.max(0, Math.min(1, (s - cum[j - 1]) / seg));
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  };
  ctx.beginPath();
  const p0 = at(s0, i);
  ctx.moveTo(p0[0], p0[1]);
  while (i < pts.length && cum[i] < s1) {
    ctx.lineTo(pts[i][0], pts[i][1]);
    i++;
  }
  const p1 = at(s1, Math.min(i, pts.length - 1));
  ctx.lineTo(p1[0], p1[1]);
  ctx.stroke();
}

function mixHex(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const c = (s: number) => Math.round(((pa >> s) & 255) + (((pb >> s) & 255) - ((pa >> s) & 255)) * t);
  return `rgb(${c(16)}, ${c(8)}, ${c(0)})`;
}

const ease = (e: RailParams["easing"], x: number) => (e === "linear" ? x : e === "ease" ? x * x * (3 - 2 * x) : Math.floor(x * 12) / 12);

let geoCache: { key: string; value: ReturnType<typeof railGeometry> } | null = null;

/** Paint Lightrails at time t into a w×h canvas. Geometry lives in a 400-wide logical space. */
export function drawLightrails(ctx: CanvasRenderingContext2D, p: RailParams, w: number, h: number, time: number) {
  const theme = themeById(p.theme);
  const W = 400;
  const H = (400 * h) / w;
  const k = w / W;
  const key = `${p.mode}|${p.count}|${p.flareSpan}|${p.flareCurve}|${p.baseWidth}|${Math.round(H)}`;
  if (!geoCache || geoCache.key !== key) geoCache = { key, value: railGeometry(p, W, H) };
  const { rails, cx, cy } = geoCache.value;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, w, h);
  ctx.scale(k, k);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const R = Math.hypot(W, H);
  const trail = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
  trail.addColorStop(0, theme.line + "00");
  trail.addColorStop(0.25, theme.line + "99");
  trail.addColorStop(1, theme.line);
  const core = mixHex(theme.line, theme.core, p.coreHeat / 100);
  const pulse = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.9);
  pulse.addColorStop(0, "rgba(255,255,255,0)");
  pulse.addColorStop(0.18, core);
  pulse.addColorStop(1, theme.core);

  const edge = (t: number) => 1 + Math.max(0, (Math.abs(t) - 0.82) / 0.18) * (p.outerEdge / 100) * 2.2;
  if (p.blur > 0) ctx.filter = `blur(${((p.blur / 100) * 4 * k).toFixed(2)}px)`;

  // trails
  ctx.globalAlpha = p.lifetime / 100;
  ctx.strokeStyle = trail;
  for (const r of rails) {
    ctx.lineWidth = p.strokeWidth * 0.6 * edge(r.t);
    ctx.beginPath();
    r.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }

  // pulses
  const duration = Math.max(0.3, p.period / Math.max(0.05, p.speed / 100));
  const pulses = Math.max(1, Math.round(p.spread));
  const seg = 1 / pulses;
  const dash = Math.min(seg * 0.95, Math.max(0.005, (p.stretch / 100) * seg * 2));
  const paintPulses = (width: (r: Rail) => number) => {
    for (const r of rails) {
      ctx.lineWidth = width(r);
      const phase = ease(p.easing, (((time / duration + rand[r.seed % 512] * (p.jitter / 100)) % 1) + 1) % 1);
      for (let q = 0; q < pulses; q++) {
        let s = (phase + q * seg) % 1;
        let e = s + dash;
        if (e > 1) {
          strokeRange(ctx, r, 0, (e - 1) * r.len);
          e = 1;
        }
        if (s < 0) s = 0;
        strokeRange(ctx, r, s * r.len, e * r.len);
      }
    }
  };
  ctx.strokeStyle = pulse;
  if (p.glow > 0) {
    const prev = ctx.filter;
    ctx.filter = `blur(${((1 + (p.glow / 100) * 6) * k).toFixed(2)}px)`;
    ctx.globalAlpha = 0.35 + (p.glow / 100) * 0.65;
    paintPulses((r) => p.strokeWidth * 3 * edge(r.t));
    ctx.filter = prev;
  }
  ctx.globalAlpha = 1;
  paintPulses((r) => p.strokeWidth * edge(r.t));

  if (p.centreSeam) {
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = theme.core;
    ctx.lineWidth = Math.max(0.6, p.strokeWidth * 0.8);
    ctx.beginPath();
    ctx.moveTo(cx, p.mode === "perspective-fan" ? cy : 0);
    ctx.lineTo(cx, H);
    ctx.stroke();
  }
  ctx.restore();
  drawGrain(ctx, w, h, (p.grain / 100) * 0.35);
}
