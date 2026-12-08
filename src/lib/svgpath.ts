/** Minimal SVG path parser → absolute segments, anchors, handles, arc centres and flattened polylines. */

export type Pt = [number, number];
export type Handle = { from: Pt; to: Pt };
export type ArcInfo = { c: Pt; rx: number; ry: number };
export type Parsed = { polylines: Pt[][]; anchors: Pt[]; handles: Handle[]; arcs: ArcInfo[]; curves: [Pt, Pt, Pt][] };

const NUM = /-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi;

function tokenize(d: string) {
  const out: (string | number)[] = [];
  const re = /([MmLlHhVvCcSsQqTtAaZz])|(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(d))) out.push(m[1] ? m[1] : parseFloat(m[2]));
  return out;
}

function arcFlags(tokens: (string | number)[], i: number) {
  // flags may be written without separators ("011") — handled by tokenizer only when separated; fall back
  return tokens[i] as number;
}

function arcToCenter(x1: number, y1: number, rx: number, ry: number, phi: number, fa: number, fs: number, x2: number, y2: number) {
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const x1p = cos * dx + sin * dy;
  const y1p = -sin * dx + cos * dy;
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  const lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lam > 1) {
    rx *= Math.sqrt(lam);
    ry *= Math.sqrt(lam);
  }
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  let co = Math.sqrt(Math.max(0, num / (den || 1)));
  if (fa === fs) co = -co;
  const cxp = (co * rx * y1p) / ry;
  const cyp = (-co * ry * x1p) / rx;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const ang = (ux: number, uy: number, vx: number, vy: number) => {
    const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    return a;
  };
  const t1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dt = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!fs && dt > 0) dt -= Math.PI * 2;
  if (fs && dt < 0) dt += Math.PI * 2;
  return { cx, cy, rx, ry, t1, dt, cos, sin };
}

export function parsePath(d: string): Parsed {
  const tk = tokenize(d);
  const polylines: Pt[][] = [];
  const anchors: Pt[] = [];
  const handles: Handle[] = [];
  const arcs: ArcInfo[] = [];
  const curves: [Pt, Pt, Pt][] = [];
  let i = 0;
  let cmd = "";
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  let lastC: Pt | null = null;
  let lastQ: Pt | null = null;
  let cur: Pt[] = [];
  const num = () => tk[i++] as number;
  const push = (p: Pt) => cur.push(p);
  const start = (p: Pt) => {
    if (cur.length > 1) polylines.push(cur);
    cur = [p];
  };
  const cubic = (p0: Pt, c1: Pt, c2: Pt, p1: Pt) => {
    for (let s = 1; s <= 20; s++) {
      const u = s / 20;
      const v = 1 - u;
      push([v * v * v * p0[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * p1[0], v * v * v * p0[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * p1[1]]);
    }
    handles.push({ from: p0, to: c1 }, { from: p1, to: c2 });
    const mid: Pt = [0.125 * p0[0] + 0.375 * c1[0] + 0.375 * c2[0] + 0.125 * p1[0], 0.125 * p0[1] + 0.375 * c1[1] + 0.375 * c2[1] + 0.125 * p1[1]];
    curves.push([p0, mid, p1]);
  };
  const quad = (p0: Pt, c: Pt, p1: Pt) => {
    for (let s = 1; s <= 16; s++) {
      const u = s / 16;
      const v = 1 - u;
      push([v * v * p0[0] + 2 * v * u * c[0] + u * u * p1[0], v * v * p0[1] + 2 * v * u * c[1] + u * u * p1[1]]);
    }
    handles.push({ from: p0, to: c }, { from: p1, to: c });
    curves.push([p0, [0.25 * p0[0] + 0.5 * c[0] + 0.25 * p1[0], 0.25 * p0[1] + 0.5 * c[1] + 0.25 * p1[1]], p1]);
  };

  while (i < tk.length) {
    if (typeof tk[i] === "string") cmd = tk[i++] as string;
    else if (!cmd) {
      i++;
      continue;
    }
    const rel = cmd === cmd.toLowerCase();
    const C = cmd.toUpperCase();
    const ox = rel ? x : 0;
    const oy = rel ? y : 0;
    if (C === "Z") {
      if (x !== sx || y !== sy) push([sx, sy]);
      x = sx;
      y = sy;
      lastC = lastQ = null;
      cmd = "";
      continue;
    }
    if (typeof tk[i] !== "number") continue;
    switch (C) {
      case "M": {
        x = ox + num();
        y = oy + num();
        sx = x;
        sy = y;
        start([x, y]);
        anchors.push([x, y]);
        cmd = rel ? "l" : "L";
        lastC = lastQ = null;
        break;
      }
      case "L":
        x = ox + num();
        y = oy + num();
        push([x, y]);
        anchors.push([x, y]);
        lastC = lastQ = null;
        break;
      case "H":
        x = ox + num();
        push([x, y]);
        anchors.push([x, y]);
        lastC = lastQ = null;
        break;
      case "V":
        y = oy + num();
        push([x, y]);
        anchors.push([x, y]);
        lastC = lastQ = null;
        break;
      case "C": {
        const c1: Pt = [ox + num(), oy + num()];
        const c2: Pt = [ox + num(), oy + num()];
        const p1: Pt = [ox + num(), oy + num()];
        cubic([x, y], c1, c2, p1);
        [x, y] = p1;
        anchors.push(p1);
        lastC = c2;
        lastQ = null;
        break;
      }
      case "S": {
        const c1: Pt = lastC ? [2 * x - lastC[0], 2 * y - lastC[1]] : [x, y];
        const c2: Pt = [ox + num(), oy + num()];
        const p1: Pt = [ox + num(), oy + num()];
        cubic([x, y], c1, c2, p1);
        [x, y] = p1;
        anchors.push(p1);
        lastC = c2;
        lastQ = null;
        break;
      }
      case "Q": {
        const c: Pt = [ox + num(), oy + num()];
        const p1: Pt = [ox + num(), oy + num()];
        quad([x, y], c, p1);
        [x, y] = p1;
        anchors.push(p1);
        lastQ = c;
        lastC = null;
        break;
      }
      case "T": {
        const c: Pt = lastQ ? [2 * x - lastQ[0], 2 * y - lastQ[1]] : [x, y];
        const p1: Pt = [ox + num(), oy + num()];
        quad([x, y], c, p1);
        [x, y] = p1;
        anchors.push(p1);
        lastQ = c;
        lastC = null;
        break;
      }
      case "A": {
        const rx = num();
        const ry = num();
        const rot = (num() * Math.PI) / 180;
        const fa = arcFlags(tk, i++);
        const fs = arcFlags(tk, i++);
        const x2 = ox + num();
        const y2 = oy + num();
        if (!rx || !ry) {
          push([x2, y2]);
        } else {
          const a = arcToCenter(x, y, rx, ry, rot, fa ? 1 : 0, fs ? 1 : 0, x2, y2);
          const steps = Math.max(8, Math.ceil(Math.abs(a.dt) / (Math.PI / 24)));
          for (let s = 1; s <= steps; s++) {
            const th = a.t1 + (a.dt * s) / steps;
            const ex = a.rx * Math.cos(th);
            const ey = a.ry * Math.sin(th);
            push([a.cos * ex - a.sin * ey + a.cx, a.sin * ex + a.cos * ey + a.cy]);
          }
          arcs.push({ c: [a.cx, a.cy], rx: a.rx, ry: a.ry });
        }
        x = x2;
        y = y2;
        anchors.push([x, y]);
        lastC = lastQ = null;
        break;
      }
      default:
        i++;
    }
  }
  if (cur.length > 1) polylines.push(cur);
  return { polylines, anchors: dedupe(anchors), handles, arcs, curves };
}

function dedupe(pts: Pt[]) {
  const out: Pt[] = [];
  for (const p of pts) if (!out.some((q) => Math.abs(q[0] - p[0]) < 0.01 && Math.abs(q[1] - p[1]) < 0.01)) out.push(p);
  return out;
}

/** Convert an uploaded SVG document into a single path d string (basic shapes supported, transforms ignored). */
export function svgToPath(markup: string): { d: string; evenodd: boolean } {
  const doc = new DOMParser().parseFromString(markup, "image/svg+xml");
  const parts: string[] = [];
  let evenodd = false;
  const n = (el: Element, a: string) => parseFloat(el.getAttribute(a) ?? "0") || 0;
  doc.querySelectorAll("path, rect, circle, ellipse, polygon, polyline, line").forEach((el) => {
    const tag = el.tagName.toLowerCase();
    if (el.getAttribute("fill-rule") === "evenodd" || el.getAttribute("clip-rule") === "evenodd") evenodd = true;
    if (tag === "path") parts.push(el.getAttribute("d") ?? "");
    else if (tag === "rect") {
      const x = n(el, "x");
      const y = n(el, "y");
      parts.push(`M${x} ${y}H${x + n(el, "width")}V${y + n(el, "height")}H${x}Z`);
    } else if (tag === "circle" || tag === "ellipse") {
      const cx = n(el, "cx");
      const cy = n(el, "cy");
      const rx = tag === "circle" ? n(el, "r") : n(el, "rx");
      const ry = tag === "circle" ? n(el, "r") : n(el, "ry");
      parts.push(`M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`);
    } else if (tag === "polygon" || tag === "polyline") {
      const pts = (el.getAttribute("points") ?? "").match(NUM)?.map(Number) ?? [];
      if (pts.length >= 4) parts.push(`M${pts.slice(0, 2).join(" ")}L${pts.slice(2).join(" ")}${tag === "polygon" ? "Z" : ""}`);
    } else if (tag === "line") parts.push(`M${n(el, "x1")} ${n(el, "y1")}L${n(el, "x2")} ${n(el, "y2")}`);
  });
  if (!parts.length) throw new Error("No vector shapes found in this SVG");
  return { d: parts.join(" "), evenodd };
}

export function bbox(polys: Pt[][]) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const pl of polys)
    for (const [x, y] of pl) {
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
    }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}

export function circumcircle(a: Pt, b: Pt, c: Pt): { c: Pt; r: number } | null {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  if (Math.abs(d) < 1e-6) return null;
  const a2 = a[0] ** 2 + a[1] ** 2;
  const b2 = b[0] ** 2 + b[1] ** 2;
  const c2 = c[0] ** 2 + c[1] ** 2;
  const ux = (a2 * (b[1] - c[1]) + b2 * (c[1] - a[1]) + c2 * (a[1] - b[1])) / d;
  const uy = (a2 * (c[0] - b[0]) + b2 * (a[0] - c[0]) + c2 * (b[0] - a[0])) / d;
  return { c: [ux, uy], r: Math.hypot(a[0] - ux, a[1] - uy) };
}
