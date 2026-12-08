import { rng } from "@/lib/cn";
import { drawGrain } from "@/lib/export";

export type LineMode = "chip" | "globe" | "cymatics" | "wormhole" | "dipole";
export type LinePalette = "blueprint" | "signal" | "paper" | "ink" | "orchid";

export type LineParams = {
  mode: LineMode;
  lines: number;
  weight: number;
  amplitude: number;
  speed: number;
  nodes: number;
  nodeSize: number;
  signals: boolean;
  signalSpeed: number;
  signalLength: number;
  palette: LinePalette;
  grain: number;
  depthFade: boolean;
};

export const lineModes: { id: LineMode; label: string }[] = [
  { id: "chip", label: "Chip" },
  { id: "globe", label: "Globe" },
  { id: "cymatics", label: "Cymatics" },
  { id: "wormhole", label: "Wormhole" },
  { id: "dipole", label: "Dipole" },
];

export const linePalettes: { id: LinePalette; name: string; bg: string; line: string; accent: string; node: string }[] = [
  { id: "blueprint", name: "Blueprint", bg: "#B9CCFF", line: "#0B0B0C", accent: "#2F4BFF", node: "#0B0B0C" },
  { id: "signal", name: "Signal", bg: "#05051A", line: "#B9CCFF", accent: "#FFFFFF", node: "#2F4BFF" },
  { id: "paper", name: "Paper", bg: "#F8F8F4", line: "#0B0B0C", accent: "#FF4A1C", node: "#0B0B0C" },
  { id: "ink", name: "Ink", bg: "#0B0B0C", line: "#76767A", accent: "#FF4A1C", node: "#F8F8F4" },
  { id: "orchid", name: "Orchid", bg: "#F4C4E8", line: "#05051A", accent: "#2F4BFF", node: "#05051A" },
];

export const defaultLineParams: LineParams = {
  mode: "chip",
  lines: 36,
  weight: 1,
  amplitude: 50,
  speed: 100,
  nodes: 40,
  nodeSize: 4,
  signals: true,
  signalSpeed: 100,
  signalLength: 12,
  palette: "blueprint",
  grain: 10,
  depthFade: true,
};

type Pt = [number, number];
type Line = { pts: Pt[]; alpha: number; seed: number; nodes?: boolean };
type Decor = (ctx: CanvasRenderingContext2D, pal: (typeof linePalettes)[number], k: number) => void;

const R = (() => {
  const r = rng(42);
  return Array.from({ length: 1024 }, () => r());
})();

function cubic(a: Pt, b: Pt, c: Pt, d: Pt, n = 24): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const v = 1 - u;
    out.push([v * v * v * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * c[0] + u * u * u * d[0], v * v * v * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * c[1] + u * u * u * d[1]]);
  }
  return out;
}

const W = 1600;
const H = 900;

function geometry(p: LineParams, t: number): { lines: Line[]; decor?: Decor } {
  const n = Math.max(4, Math.round(p.lines));
  const amp = p.amplitude / 100;
  const sp = p.speed / 100;
  const lines: Line[] = [];
  switch (p.mode) {
    case "chip": {
      const cw = W * 0.16;
      const ch = H * 0.34;
      const x0 = (W - cw) / 2;
      const y0 = (H - ch) / 2;
      const per = Math.ceil(n / 2);
      for (const side of [-1, 1]) {
        for (let i = 0; i < per; i++) {
          const ye = ((i + 0.5) / per) * H;
          const yc = y0 + ((i + 0.5) / per) * ch;
          const xe = side < 0 ? 0 : W;
          const xc = side < 0 ? x0 : x0 + cw;
          const bend = 120 + amp * 260;
          const run = 60 + (R[i * 3 + (side > 0 ? 1 : 0)] * 0.5 + 0.25) * amp * 200;
          const pts: Pt[] = [[xe, ye], [xe - side * run, ye]];
          cubic([xe - side * run, ye], [xc + side * bend, ye], [xc + side * bend * 0.4, yc], [xc, yc]).forEach((q, j) => j && pts.push(q));
          lines.push({ pts: side < 0 ? pts : pts, alpha: 1, seed: i + (side > 0 ? 300 : 0), nodes: true });
        }
      }
      const decor: Decor = (ctx, pal) => {
        ctx.fillStyle = pal.accent;
        ctx.fillRect(x0, y0 - 14, cw, ch + 28);
        ctx.strokeStyle = pal.bg;
        ctx.globalAlpha = 0.6;
        ctx.lineWidth = 1;
        for (let i = 1; i < 8; i++) {
          ctx.beginPath();
          ctx.moveTo(x0 + (cw * i) / 8, y0);
          ctx.lineTo(x0 + (cw * i) / 8, y0 + ch);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.strokeRect(x0 + 10, y0 - 4, cw - 20, ch + 8);
      };
      return { lines, decor };
    }
    case "globe": {
      const r = H * 0.4;
      const cx = W / 2;
      const cy = H / 2;
      const rot = t * 0.25 * sp;
      const tilt = 0.15 + amp * 0.6;
      const project = (lat: number, lon: number) => {
        const x = Math.cos(lat) * Math.sin(lon);
        const y = Math.sin(lat);
        const z = Math.cos(lat) * Math.cos(lon);
        const y2 = y * Math.cos(tilt) - z * Math.sin(tilt);
        const z2 = y * Math.sin(tilt) + z * Math.cos(tilt);
        return { p: [cx + x * r, cy - y2 * r] as Pt, z: z2 };
      };
      const runs = (samples: { p: Pt; z: number }[], seed: number) => {
        let cur: Pt[] = [];
        let front = samples[0].z >= 0;
        const flush = () => {
          if (cur.length > 1) lines.push({ pts: cur, alpha: front ? 1 : 0.18, seed: seed++, nodes: front });
        };
        for (const s of samples) {
          const f = s.z >= 0;
          if (f !== front) {
            cur.push(s.p);
            flush();
            cur = [s.p];
            front = f;
          } else cur.push(s.p);
        }
        flush();
      };
      const meridians = Math.max(4, Math.round(n / 2));
      for (let i = 0; i < meridians; i++) {
        const lon = (i / meridians) * Math.PI * 2 + rot;
        runs(Array.from({ length: 49 }, (_, j) => project(-Math.PI / 2 + (j / 48) * Math.PI, lon)), i * 10);
      }
      const parallels = Math.max(3, Math.round(n / 4));
      for (let i = 1; i < parallels; i++) {
        const lat = -Math.PI / 2 + (i / parallels) * Math.PI;
        runs(Array.from({ length: 73 }, (_, j) => project(lat, (j / 72) * Math.PI * 2 + rot)), 500 + i * 10);
      }
      const decor: Decor = (ctx, pal) => {
        ctx.strokeStyle = pal.line;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.5;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(cx, cy - r * 1.18);
        ctx.lineTo(cx, cy + r * 1.18);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      };
      return { lines, decor };
    }
    case "cymatics": {
      const Rmax = H * 0.46;
      const rings = Math.max(4, Math.round(n / 2));
      const lobes = 3 + Math.round(amp * 7);
      for (let i = 0; i < rings; i++) {
        const base = ((i + 1) / rings) * Rmax;
        const A = (0.02 + amp * 0.1) * Rmax * Math.sin((i / rings) * Math.PI);
        const pts: Pt[] = [];
        for (let j = 0; j <= 180; j++) {
          const th = (j / 180) * Math.PI * 2;
          const rr = base + A * Math.sin(lobes * th + t * sp * 1.2 + i * 0.35) + A * 0.5 * Math.cos((lobes - 1) * th - t * sp * 0.7);
          pts.push([W / 2 + Math.cos(th) * rr, H / 2 + Math.sin(th) * rr]);
        }
        lines.push({ pts, alpha: 0.35 + 0.65 * (1 - i / rings), seed: i, nodes: true });
      }
      return { lines };
    }
    case "wormhole": {
      const rings = Math.max(6, Math.round(n / 2));
      const spokes = 16;
      const phase = (t * sp * 0.12) % 1;
      const centre = (z: number): Pt => [W / 2 + Math.sin(z * Math.PI * 1.4 + t * 0.4 * sp) * amp * W * 0.12 * z, H / 2 + Math.cos(z * Math.PI) * amp * H * 0.06 * z];
      const ringAt = (d: number) => {
        // d: 0 (near) → 1 (far)
        const s = 1 / (0.35 + d * 5);
        return { c: centre(d), rx: W * 0.5 * s * 1.5, ry: H * 0.5 * s * 1.5 };
      };
      for (let i = 0; i < rings; i++) {
        const d = (((i / rings - phase) % 1) + 1) % 1;
        const { c, rx, ry } = ringAt(d);
        const pts: Pt[] = [];
        for (let j = 0; j <= 96; j++) {
          const th = (j / 96) * Math.PI * 2;
          pts.push([c[0] + Math.cos(th) * rx, c[1] + Math.sin(th) * ry]);
        }
        lines.push({ pts, alpha: p.depthFade ? Math.max(0.08, 1 - d * 1.05) : 1, seed: i, nodes: false });
      }
      for (let s = 0; s < spokes; s++) {
        const th = (s / spokes) * Math.PI * 2;
        const pts: Pt[] = [];
        for (let j = 0; j <= 40; j++) {
          const d = j / 40;
          const { c, rx, ry } = ringAt(d);
          pts.push([c[0] + Math.cos(th) * rx, c[1] + Math.sin(th) * ry]);
        }
        lines.push({ pts, alpha: 0.6, seed: 200 + s, nodes: true });
      }
      return { lines };
    }
    case "dipole": {
      const S = H * 0.55;
      const breathe = 1 + Math.sin(t * sp * 1.1) * 0.04 * (0.3 + amp);
      const count = Math.max(3, Math.round(n / 4));
      for (let i = 0; i < count; i++) {
        const L = (0.25 + (i / count) * (0.75 + amp * 1.6)) * breathe;
        for (const side of [-1, 1]) {
          const pts: Pt[] = [];
          for (let j = 1; j < 120; j++) {
            const th = (j / 120) * Math.PI;
            const r = L * Math.sin(th) ** 2;
            pts.push([W / 2 + r * Math.cos(th) * S, H / 2 + side * r * Math.sin(th) * S]);
          }
          lines.push({ pts, alpha: 1, seed: i * 2 + (side > 0 ? 1 : 0), nodes: true });
        }
      }
      const decor: Decor = (ctx, pal) => {
        ctx.fillStyle = pal.accent;
        ctx.fillRect(W / 2 - 46, H / 2 - 9, 40, 18);
        ctx.fillStyle = pal.line;
        ctx.fillRect(W / 2 + 6, H / 2 - 9, 40, 18);
      };
      return { lines, decor };
    }
  }
}

function polyLen(pts: Pt[]) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return cum;
}

function at(pts: Pt[], cum: number[], s: number): Pt {
  let lo = 1;
  while (lo < cum.length - 1 && cum[lo] < s) lo++;
  const seg = cum[lo] - cum[lo - 1] || 1;
  const u = Math.max(0, Math.min(1, (s - cum[lo - 1]) / seg));
  return [pts[lo - 1][0] + (pts[lo][0] - pts[lo - 1][0]) * u, pts[lo - 1][1] + (pts[lo][1] - pts[lo - 1][1]) * u];
}

export function drawLinerails(ctx: CanvasRenderingContext2D, p: LineParams, w: number, h: number, t: number) {
  const pal = linePalettes.find((x) => x.id === p.palette) ?? linePalettes[0];
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, w, h);
  // cover-fit logical W×H
  const k = Math.max(w / W, h / H);
  ctx.translate((w - W * k) / 2, (h - H * k) / 2);
  ctx.scale(k, k);
  ctx.lineCap = "butt";
  ctx.lineJoin = "round";

  const { lines, decor } = geometry(p, t);
  ctx.strokeStyle = pal.line;
  ctx.lineWidth = p.weight;
  for (const l of lines) {
    ctx.globalAlpha = l.alpha;
    ctx.beginPath();
    l.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  decor?.(ctx, pal, k);

  // nodes
  if (p.nodes > 0 && p.nodeSize > 0) {
    ctx.fillStyle = pal.node;
    const ns = p.nodeSize;
    for (const l of lines) {
      if (!l.nodes || l.alpha < 0.5) continue;
      const slots = 6;
      for (let s = 0; s < slots; s++) {
        if (R[(l.seed * 7 + s * 13) % 1024] > p.nodes / 100) continue;
        const idx = Math.floor(((s + 0.5) / slots) * (l.pts.length - 1));
        const [x, y] = l.pts[idx];
        ctx.fillRect(x - ns / 2, y - ns / 2, ns, ns);
      }
    }
  }

  // signals
  if (p.signals && p.signalSpeed > 0) {
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = p.weight * 2.4;
    ctx.lineCap = "square";
    for (const l of lines) {
      if (l.alpha < 0.3) continue;
      const cum = polyLen(l.pts);
      const len = cum[cum.length - 1];
      if (len < 10) continue;
      const seg = (p.signalLength / 100) * len;
      const vel = (p.signalSpeed / 100) * 220;
      const head = ((t * vel + R[(l.seed * 5) % 1024] * len) % (len + seg)) - seg * 0;
      const s0 = Math.max(0, head - seg);
      const s1 = Math.min(len, head);
      if (s1 <= s0) continue;
      ctx.globalAlpha = l.alpha;
      ctx.beginPath();
      const steps = 10;
      for (let i = 0; i <= steps; i++) {
        const [x, y] = at(l.pts, cum, s0 + ((s1 - s0) * i) / steps);
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
      const [hx, hy] = at(l.pts, cum, s1);
      ctx.fillStyle = pal.accent;
      ctx.fillRect(hx - p.weight * 2.5, hy - p.weight * 2.5, p.weight * 5, p.weight * 5);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  drawGrain(ctx, w, h, (p.grain / 100) * 0.35);
}
