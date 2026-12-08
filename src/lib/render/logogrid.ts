import { drawGrain, fonts } from "@/lib/export";
import { bbox, circumcircle, parsePath, type Parsed, type Pt } from "@/lib/svgpath";

export type LogoPalette = "blueprint" | "navy" | "blue" | "paper";
export type LogoMotion = "loop" | "hold" | "static";
export type MarkId = "arch" | "bolt" | "drop" | "ring" | "custom";

export type LogoParams = {
  mark: MarkId;
  scale: number;
  divisions: number;
  weight: number;
  speed: number;
  motion: LogoMotion;
  palette: LogoPalette;
  grid: boolean;
  frame: boolean;
  circles: boolean;
  anchors: boolean;
  handles: boolean;
  labels: boolean;
  fill: boolean;
  grain: number;
};

export const marks: { id: Exclude<MarkId, "custom">; label: string; d: string; evenodd?: boolean }[] = [
  { id: "arch", label: "Arch", d: "M10 92V44A40 40 0 0 1 90 44V92H64V46A14 14 0 0 0 36 46V92Z" },
  { id: "bolt", label: "Bolt", d: "M60 4L16 58H46L38 96L84 40H54Z" },
  { id: "drop", label: "Drop", d: "M50 6C68 30 86 48 86 66C86 86 70 96 50 96C30 96 14 86 14 66C14 48 32 30 50 6Z" },
  { id: "ring", label: "Ring", d: "M50 6A44 44 0 1 1 49.99 6ZM50 28C62 28 72 38 72 50C72 62 62 72 50 72C38 72 28 62 28 50C28 38 38 28 50 28Z", evenodd: true },
];

export const logoPalettes: { id: LogoPalette; name: string; bg: string; grid: string; guide: string; mark: string; accent: string; label: string }[] = [
  { id: "blueprint", name: "Blueprint", bg: "#F8F8F4", grid: "rgba(47,75,255,0.16)", guide: "#2F4BFF", mark: "#0B0B0C", accent: "#FF4A1C", label: "#2F4BFF" },
  { id: "navy", name: "Navy", bg: "#05051A", grid: "rgba(185,204,255,0.14)", guide: "#B9CCFF", mark: "#F8F8F4", accent: "#FF4A1C", label: "#B9CCFF" },
  { id: "blue", name: "Blue", bg: "#2F4BFF", grid: "rgba(248,248,244,0.2)", guide: "#F8F8F4", mark: "#05051A", accent: "#FF4A1C", label: "#F8F8F4" },
  { id: "paper", name: "Paper", bg: "#EDEDE8", grid: "rgba(11,11,12,0.08)", guide: "#76767A", mark: "#0B0B0C", accent: "#FF4A1C", label: "#76767A" },
];

export const defaultLogoParams: LogoParams = {
  mark: "arch",
  scale: 52,
  divisions: 8,
  weight: 1,
  speed: 100,
  motion: "loop",
  palette: "blueprint",
  grid: true,
  frame: true,
  circles: true,
  anchors: true,
  handles: true,
  labels: true,
  fill: true,
  grain: 0,
};

export type MarkGeom = { d: string; evenodd: boolean; parsed: Parsed; box: ReturnType<typeof bbox>; path: Path2D | null; circles: { c: Pt; r: number }[] };

export function buildGeom(d: string, evenodd = false): MarkGeom {
  const parsed = parsePath(d);
  const box = bbox(parsed.polylines);
  const circles: { c: Pt; r: number }[] = [];
  const size = Math.max(box.w, box.h);
  const add = (c: Pt, r: number) => {
    if (!isFinite(r) || r < size * 0.04 || r > size * 1.2) return;
    if (circles.some((q) => Math.hypot(q.c[0] - c[0], q.c[1] - c[1]) < size * 0.02 && Math.abs(q.r - r) < size * 0.02)) return;
    circles.push({ c, r });
  };
  parsed.arcs.forEach((a) => add(a.c, (a.rx + a.ry) / 2));
  parsed.curves.forEach(([a, m, b]) => {
    const cc = circumcircle(a, m, b);
    if (cc) add(cc.c, cc.r);
  });
  return { d, evenodd, parsed, box, path: typeof Path2D !== "undefined" ? new Path2D(d) : null, circles: circles.slice(0, 12) };
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const seg = (u: number, a: number, b: number) => easeOut(clamp((u - a) / (b - a)));

export function logoLoop(p: LogoParams) {
  return 7 / Math.max(0.1, p.speed / 100);
}

export function drawLogoGrid(ctx: CanvasRenderingContext2D, p: LogoParams, g: MarkGeom, w: number, h: number, t: number) {
  const pal = logoPalettes.find((x) => x.id === p.palette) ?? logoPalettes[0];
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, w, h);

  const L = logoLoop(p);
  const u = p.motion === "static" ? 1 : p.motion === "hold" ? Math.min(1, (t % (L * 1.4)) / L) : (t % L) / L;
  const fade = p.motion === "loop" ? 1 - seg(u, 0.93, 1) : 1;

  const { box } = g;
  const size = Math.max(box.w, box.h) || 1;
  const s = ((p.scale / 100) * Math.min(w, h)) / size;
  const ox = w / 2 - (box.x0 + box.w / 2) * s;
  const oy = h / 2 - (box.y0 + box.h / 2) * s;
  const X = (x: number) => ox + x * s;
  const Y = (y: number) => oy + y * s;
  const lw = Math.max(0.5, (p.weight * Math.min(w, h)) / 1000);
  const bx0 = X(box.x0);
  const by0 = Y(box.y0);
  const bx1 = X(box.x1);
  const by1 = Y(box.y1);
  const cx = (bx0 + bx1) / 2;
  const cy = (by0 + by1) / 2;

  const line = (x0: number, y0: number, x1: number, y1: number, pr: number) => {
    if (pr <= 0) return;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + (x1 - x0) * pr, y0 + (y1 - y0) * pr);
    ctx.stroke();
  };
  ctx.globalAlpha = fade;
  ctx.lineCap = "butt";

  // grid
  if (p.grid) {
    const mod = (size * s) / p.divisions;
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = lw;
    const startX = bx0 - Math.ceil(bx0 / mod) * mod;
    const startY = by0 - Math.ceil(by0 / mod) * mod;
    let i = 0;
    for (let x = startX; x <= w + 1; x += mod, i++) line(x, 0, x, h, seg(u, 0.0 + (i % 12) * 0.008, 0.16 + (i % 12) * 0.008));
    i = 0;
    for (let y = startY; y <= h + 1; y += mod, i++) line(0, y, w, y, seg(u, 0.02 + (i % 12) * 0.008, 0.18 + (i % 12) * 0.008));
  }

  // frame: bbox, centre lines, diagonals
  if (p.frame) {
    ctx.strokeStyle = pal.guide;
    ctx.lineWidth = lw;
    const f = seg(u, 0.08, 0.3);
    line(bx0, by0, bx1, by0, f);
    line(bx1, by0, bx1, by1, f);
    line(bx1, by1, bx0, by1, f);
    line(bx0, by1, bx0, by0, f);
    ctx.globalAlpha = fade * 0.6;
    const c = seg(u, 0.12, 0.34);
    line(cx, 0, cx, h, c);
    line(0, cy, w, cy, c);
    ctx.setLineDash([lw * 4, lw * 4]);
    const dg = seg(u, 0.16, 0.38);
    line(bx0, by0, bx1, by1, dg);
    line(bx1, by0, bx0, by1, dg);
    ctx.setLineDash([]);
    ctx.globalAlpha = fade;
  }

  // construction circles
  if (p.circles) {
    ctx.strokeStyle = pal.guide;
    ctx.lineWidth = lw;
    const all = [{ c: [box.x0 + box.w / 2, box.y0 + box.h / 2] as Pt, r: Math.min(box.w, box.h) / 2, dashed: true }, ...g.circles.map((q) => ({ ...q, dashed: false }))];
    all.forEach((q, i) => {
      const pr = seg(u, 0.2 + i * 0.02, 0.46 + i * 0.02);
      if (pr <= 0) return;
      if (q.dashed) ctx.setLineDash([lw * 3, lw * 3]);
      ctx.beginPath();
      ctx.arc(X(q.c[0]), Y(q.c[1]), q.r * s, -Math.PI / 2, -Math.PI / 2 + pr * Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (pr > 0.98) {
        ctx.fillStyle = pal.guide;
        ctx.fillRect(X(q.c[0]) - lw * 1.5, Y(q.c[1]) - lw * 1.5, lw * 3, lw * 3);
      }
    });
  }

  // fill
  if (p.fill && g.path) {
    const fl = seg(u, 0.64, 0.8);
    if (fl > 0) {
      ctx.save();
      ctx.globalAlpha = fade * fl;
      ctx.translate(ox, oy);
      ctx.scale(s, s);
      ctx.fillStyle = pal.mark;
      ctx.fill(g.path, g.evenodd ? "evenodd" : "nonzero");
      ctx.restore();
    }
  }

  // outline trace
  const tr = seg(u, 0.3, 0.66);
  if (tr > 0) {
    ctx.strokeStyle = pal.mark;
    ctx.lineWidth = lw * 1.6;
    ctx.lineJoin = "miter";
    for (const pl of g.parsed.polylines) {
      let total = 0;
      for (let i = 1; i < pl.length; i++) total += Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]);
      let left = total * tr;
      ctx.beginPath();
      ctx.moveTo(X(pl[0][0]), Y(pl[0][1]));
      for (let i = 1; i < pl.length && left > 0; i++) {
        const sl = Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]);
        const k = Math.min(1, left / (sl || 1));
        ctx.lineTo(X(pl[i - 1][0] + (pl[i][0] - pl[i - 1][0]) * k), Y(pl[i - 1][1] + (pl[i][1] - pl[i - 1][1]) * k));
        left -= sl;
      }
      ctx.stroke();
    }
  }

  // handles
  if (p.handles) {
    const hp = seg(u, 0.48, 0.74);
    if (hp > 0) {
      ctx.strokeStyle = pal.accent;
      ctx.fillStyle = pal.accent;
      ctx.lineWidth = lw;
      for (const hd of g.parsed.handles) {
        const x0 = X(hd.from[0]);
        const y0 = Y(hd.from[1]);
        const x1 = x0 + (X(hd.to[0]) - x0) * hp;
        const y1 = y0 + (Y(hd.to[1]) - y0) * hp;
        line(x0, y0, x1, y1, 1);
        ctx.beginPath();
        ctx.arc(x1, y1, lw * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // anchors
  if (p.anchors) {
    const n = g.parsed.anchors.length;
    const sz = lw * 7;
    ctx.lineWidth = lw * 1.2;
    g.parsed.anchors.forEach(([x, y], i) => {
      const a = seg(u, 0.44 + (i / Math.max(1, n)) * 0.18, 0.5 + (i / Math.max(1, n)) * 0.18);
      if (a <= 0) return;
      const k = sz * (0.4 + 0.6 * a);
      ctx.fillStyle = pal.bg;
      ctx.strokeStyle = pal.guide;
      ctx.fillRect(X(x) - k / 2, Y(y) - k / 2, k, k);
      ctx.strokeRect(X(x) - k / 2, Y(y) - k / 2, k, k);
    });
  }

  // labels
  if (p.labels) {
    const lb = seg(u, 0.7, 0.82);
    if (lb > 0) {
      ctx.globalAlpha = fade * lb;
      ctx.fillStyle = pal.label;
      const fs = Math.max(9, Math.min(w, h) / 70);
      ctx.font = `500 ${fs}px ${fonts.mono()}`;
      ctx.textBaseline = "bottom";
      ctx.textAlign = "left";
      const unit = (v: number) => (v / size) * 100;
      ctx.fillText(`W ${unit(box.w).toFixed(1)}`, bx0, by0 - fs * 0.6);
      ctx.textAlign = "right";
      ctx.fillText(`${String(g.parsed.anchors.length).padStart(2, "0")} ANCHORS`, bx1, by0 - fs * 0.6);
      ctx.save();
      ctx.translate(bx0 - fs * 0.6, by1);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "left";
      ctx.fillText(`H ${unit(box.h).toFixed(1)}`, 0, 0);
      ctx.restore();
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(`GRID ${p.divisions}×${p.divisions} · ${g.circles.length + 1} CIRCLES`, bx0, by1 + fs * 0.6);
      ctx.globalAlpha = fade;
    }
  }
  ctx.restore();
  drawGrain(ctx, w, h, (p.grain / 100) * 0.35);
}

/* ───── SVG export ───── */
export function logoSvg(p: LogoParams, g: MarkGeom, animated: boolean, size = 1080) {
  const pal = logoPalettes.find((x) => x.id === p.palette) ?? logoPalettes[0];
  const W = size;
  const H = size;
  const { box } = g;
  const sz = Math.max(box.w, box.h) || 1;
  const s = ((p.scale / 100) * W) / sz;
  const ox = W / 2 - (box.x0 + box.w / 2) * s;
  const oy = H / 2 - (box.y0 + box.h / 2) * s;
  const X = (x: number) => +(ox + x * s).toFixed(2);
  const Y = (y: number) => +(oy + y * s).toFixed(2);
  const lw = +((p.weight * W) / 1000).toFixed(2);
  const out: string[] = [];
  let k = 0;
  const anim = (delay: number) => (animated ? ` pathLength="1" class="d" style="animation-delay:${delay.toFixed(2)}s"` : "");
  const L = logoLoop(p);
  const ln = (x0: number, y0: number, x1: number, y1: number, stroke: string, a: number, extra = "") => out.push(`<line x1="${x0.toFixed(2)}" y1="${y0.toFixed(2)}" x2="${x1.toFixed(2)}" y2="${y1.toFixed(2)}" stroke="${stroke}" stroke-width="${lw}"${extra}${anim(a * L + (k++ % 12) * 0.01)}/>`);
  const bx0 = X(box.x0);
  const by0 = Y(box.y0);
  const bx1 = X(box.x1);
  const by1 = Y(box.y1);
  if (p.grid) {
    const mod = (sz * s) / p.divisions;
    for (let x = bx0 - Math.ceil(bx0 / mod) * mod; x <= W; x += mod) ln(x, 0, x, H, pal.grid, 0);
    for (let y = by0 - Math.ceil(by0 / mod) * mod; y <= H; y += mod) ln(0, y, W, y, pal.grid, 0.02);
  }
  if (p.frame) {
    out.push(`<rect x="${bx0}" y="${by0}" width="${(bx1 - bx0).toFixed(2)}" height="${(by1 - by0).toFixed(2)}" fill="none" stroke="${pal.guide}" stroke-width="${lw}"${anim(0.08 * L)}/>`);
    ln((bx0 + bx1) / 2, 0, (bx0 + bx1) / 2, H, pal.guide, 0.12, ` stroke-opacity="0.6"`);
    ln(0, (by0 + by1) / 2, W, (by0 + by1) / 2, pal.guide, 0.12, ` stroke-opacity="0.6"`);
    ln(bx0, by0, bx1, by1, pal.guide, 0.16, ` stroke-opacity="0.6" stroke-dasharray="${lw * 4}"`);
    ln(bx1, by0, bx0, by1, pal.guide, 0.16, ` stroke-opacity="0.6" stroke-dasharray="${lw * 4}"`);
  }
  if (p.circles) {
    out.push(`<circle cx="${X(box.x0 + box.w / 2)}" cy="${Y(box.y0 + box.h / 2)}" r="${((Math.min(box.w, box.h) / 2) * s).toFixed(2)}" fill="none" stroke="${pal.guide}" stroke-width="${lw}" stroke-dasharray="${lw * 3}"${animated ? ` class="f" style="animation-delay:${(0.2 * L).toFixed(2)}s"` : ""}/>`);
    g.circles.forEach((q, i) => out.push(`<circle cx="${X(q.c[0])}" cy="${Y(q.c[1])}" r="${(q.r * s).toFixed(2)}" fill="none" stroke="${pal.guide}" stroke-width="${lw}"${anim((0.22 + i * 0.02) * L)}/>`));
  }
  const fillAttr = g.evenodd ? ` fill-rule="evenodd"` : "";
  if (p.fill) out.push(`<path d="${g.d}" transform="translate(${ox.toFixed(2)} ${oy.toFixed(2)}) scale(${s.toFixed(4)})" fill="${pal.mark}"${fillAttr}${animated ? ` class="f" style="animation-delay:${(0.64 * L).toFixed(2)}s"` : ""}/>`);
  out.push(`<path d="${g.d}" transform="translate(${ox.toFixed(2)} ${oy.toFixed(2)}) scale(${s.toFixed(4)})" fill="none" stroke="${pal.mark}" stroke-width="${(lw * 1.6).toFixed(2)}" vector-effect="non-scaling-stroke"${anim(0.3 * L)}/>`);
  if (p.handles)
    g.parsed.handles.forEach((hd) => {
      ln(X(hd.from[0]), Y(hd.from[1]), X(hd.to[0]), Y(hd.to[1]), pal.accent, 0.48);
      out.push(`<circle cx="${X(hd.to[0])}" cy="${Y(hd.to[1])}" r="${(lw * 2.6).toFixed(2)}" fill="${pal.accent}"${animated ? ` class="f" style="animation-delay:${(0.6 * L).toFixed(2)}s"` : ""}/>`);
    });
  if (p.anchors) {
    const a = lw * 7;
    g.parsed.anchors.forEach(([x, y], i) => out.push(`<rect x="${(X(x) - a / 2).toFixed(2)}" y="${(Y(y) - a / 2).toFixed(2)}" width="${a}" height="${a}" fill="${pal.bg}" stroke="${pal.guide}" stroke-width="${lw * 1.2}"${animated ? ` class="f" style="animation-delay:${((0.44 + (i / g.parsed.anchors.length) * 0.18) * L).toFixed(2)}s"` : ""}/>`));
  }
  const style = animated
    ? `<style>.d{stroke-dasharray:1;stroke-dashoffset:1;animation:draw ${(0.22 * L).toFixed(2)}s cubic-bezier(.2,.7,.3,1) forwards}.f{opacity:0;animation:fade ${(0.12 * L).toFixed(2)}s ease forwards}@keyframes draw{to{stroke-dashoffset:0}}@keyframes fade{to{opacity:1}}@media (prefers-reduced-motion:reduce){.d,.f{animation-duration:0s!important;animation-delay:0s!important}}</style>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<!-- Sick Lab · Logo Grid Motion · EXP—05 -->
${style}<rect width="${W}" height="${H}" fill="${pal.bg}"/>
${out.join("\n")}
</svg>
`;
}

export const markGeoms = () => Object.fromEntries(marks.map((m) => [m.id, buildGeom(m.d, m.evenodd)])) as Record<Exclude<MarkId, "custom">, MarkGeom>;
