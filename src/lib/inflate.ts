import { fonts } from "@/lib/export";
import { bbox, parsePath } from "@/lib/svgpath";

export type InflateShape = "clover" | "heart" | "star" | "cloud" | "bolt" | "ring";

const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const starPath = () => {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 20 : 46;
    d += `${i ? "L" : "M"}${(50 + Math.cos(a) * r).toFixed(2)} ${(54 + Math.sin(a) * r).toFixed(2)}`;
  }
  return d + "Z";
};

export const inflateShapes: { id: InflateShape; label: string; d: string; evenodd?: boolean }[] = [
  { id: "clover", label: "Clover", d: [circle(50, 27, 23), circle(73, 50, 23), circle(50, 73, 23), circle(27, 50, 23), circle(50, 50, 16)].join("") },
  { id: "heart", label: "Heart", d: "M50 90C20 68 6 52 6 33C6 19 17 9 30 9C40 9 46 15 50 21C54 15 60 9 70 9C83 9 94 19 94 33C94 52 80 68 50 90Z" },
  { id: "star", label: "Star", d: starPath() },
  { id: "cloud", label: "Cloud", d: [circle(32, 58, 20), circle(52, 44, 26), circle(72, 58, 18), "M30 60H74V78H30Z"].join("") },
  { id: "bolt", label: "Bolt", d: "M60 4L16 58H46L38 96L84 40H54Z" },
  { id: "ring", label: "Ring", d: `${circle(50, 50, 44)}${circle(50, 50, 18)}`, evenodd: true },
];

export type MaskSource =
  | { kind: "path"; d: string; evenodd?: boolean }
  | { kind: "text"; text: string; weight: number }
  | { kind: "canvas"; canvas: HTMLCanvasElement };

/** Rasterise any source into a res×res coverage mask (0..1), fitted with a margin. */
export function rasterise(src: MaskSource, res: number): Float32Array {
  const c = document.createElement("canvas");
  c.width = c.height = res;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, res, res);
  ctx.fillStyle = "#fff";
  const margin = res * 0.1;
  const box = res - margin * 2;
  if (src.kind === "path") {
    const b = bbox(parsePath(src.d).polylines);
    const s = box / Math.max(b.w, b.h);
    ctx.translate(res / 2 - (b.x0 + b.w / 2) * s, res / 2 - (b.y0 + b.h / 2) * s);
    ctx.scale(s, s);
    ctx.fill(new Path2D(src.d), src.evenodd ? "evenodd" : "nonzero");
  } else if (src.kind === "text") {
    const t = src.text.trim() || "A";
    let fs = res;
    ctx.font = `${src.weight} ${fs}px ${fonts.sans()}`;
    const m = ctx.measureText(t);
    const h = (m.actualBoundingBoxAscent || fs * 0.72) + (m.actualBoundingBoxDescent || 0);
    fs *= Math.min(box / Math.max(1, m.width), box / Math.max(1, h));
    ctx.font = `${src.weight} ${fs}px ${fonts.sans()}`;
    const m2 = ctx.measureText(t);
    const asc = m2.actualBoundingBoxAscent || fs * 0.72;
    const desc = m2.actualBoundingBoxDescent || 0;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(t, res / 2, res / 2 + (asc - desc) / 2);
  } else {
    // fit the sketch's drawn bounds
    const sc = src.canvas;
    const sctx = sc.getContext("2d", { willReadFrequently: true })!;
    const d = sctx.getImageData(0, 0, sc.width, sc.height).data;
    let x0 = sc.width;
    let y0 = sc.height;
    let x1 = 0;
    let y1 = 0;
    for (let y = 0; y < sc.height; y++)
      for (let x = 0; x < sc.width; x++)
        if (d[(y * sc.width + x) * 4 + 3] > 20) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    if (x1 > x0 && y1 > y0) {
      const w = x1 - x0 + 1;
      const h = y1 - y0 + 1;
      const s = box / Math.max(w, h);
      ctx.drawImage(sc, x0, y0, w, h, res / 2 - (w * s) / 2, res / 2 - (h * s) / 2, w * s, h * s);
    }
  }
  const px = ctx.getImageData(0, 0, res, res).data;
  const out = new Float32Array(res * res);
  for (let i = 0; i < res * res; i++) out[i] = Math.max(px[i * 4], px[i * 4 + 3] < 255 ? 0 : 0) / 255;
  return out;
}

/** Exact Euclidean distance transform (Felzenszwalb–Huttenlocher), distance from inside pixels to nearest outside pixel. */
export function distanceField(mask: Float32Array, n: number): Float32Array {
  const INF = 1e20;
  const f = new Float64Array(n * n);
  for (let i = 0; i < n * n; i++) f[i] = mask[i] > 0.5 ? INF : 0;
  const d = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  const col = new Float64Array(n);
  const edt1 = (g: Float64Array) => {
    let k = 0;
    v[0] = 0;
    z[0] = -INF;
    z[1] = INF;
    for (let q = 1; q < n; q++) {
      let s = (g[q] + q * q - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) {
        k--;
        s = (g[q] + q * q - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      d[q] = (q - v[k]) * (q - v[k]) + g[v[k]];
    }
    g.set(d);
  };
  for (let x = 0; x < n; x++) {
    for (let y = 0; y < n; y++) col[y] = f[y * n + x];
    edt1(col);
    for (let y = 0; y < n; y++) f[y * n + x] = col[y];
  }
  const row = new Float64Array(n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) row[x] = f[y * n + x];
    edt1(row);
    for (let x = 0; x < n; x++) f[y * n + x] = row[x];
  }
  const out = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) out[i] = Math.sqrt(f[i]);
  return out;
}

export type PuffMesh = { positions: Float32Array; uvs: Float32Array; indices: Uint32Array; maxDist: number };

/**
 * Build a closed, two-sided "pillow" from a mask. Rim vertices are shared between faces so the mesh is watertight.
 * puff: 0..1 inflation; round: radius (fraction of max inner distance) where the profile flattens.
 */
export function buildPuff(mask: Float32Array, n: number, puff: number, round: number): PuffMesh {
  const dist = distanceField(mask, n);
  let maxDist = 1;
  for (let i = 0; i < n * n; i++) if (dist[i] > maxDist) maxDist = dist[i];
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < n && y < n && mask[y * n + x] > 0.5;
  const front = new Int32Array(n * n).fill(-1);
  const back = new Int32Array(n * n).fill(-1);
  const pos: number[] = [];
  const uv: number[] = [];
  const R = Math.max(1.5, round * maxDist);
  const height = (d: number) => {
    const e = Math.max(0, d - 0.85);
    const x = Math.min(1, e / R);
    return Math.sqrt(1 - (1 - x) * (1 - x)) * R * (0.25 + puff * 1.35) + Math.max(0, e - R) * puff * 0.18;
  };
  // rim = inside pixel with an outside 4-neighbour
  const isRim = (x: number, y: number) => !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
  const scale = 2 / n;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if (!inside(x, y)) continue;
      const i = y * n + x;
      const px = (x - n / 2) * scale;
      const py = -(y - n / 2) * scale;
      const rim = isRim(x, y);
      const z = rim ? 0 : height(dist[i]) * scale;
      front[i] = pos.length / 3;
      pos.push(px, py, z);
      uv.push(x / n, 1 - y / n);
      if (rim) back[i] = front[i];
      else {
        back[i] = pos.length / 3;
        pos.push(px, py, -z);
        uv.push(x / n, 1 - y / n);
      }
    }
  const idx: number[] = [];
  for (let y = 0; y < n - 1; y++)
    for (let x = 0; x < n - 1; x++) {
      const a = y * n + x;
      const b = a + 1;
      const c = a + n;
      const d = c + 1;
      const A = front[a] >= 0;
      const B = front[b] >= 0;
      const C = front[c] >= 0;
      const D = front[d] >= 0;
      const tri = (i0: number, i1: number, i2: number) => {
        idx.push(front[i0], front[i2], front[i1]);
        idx.push(back[i0], back[i1], back[i2]);
      };
      if (A && B && C && D) {
        tri(a, b, d);
        tri(a, d, c);
      } else if (A && B && C) tri(a, b, c);
      else if (A && B && D) tri(a, b, d);
      else if (A && C && D) tri(a, d, c);
      else if (B && C && D) tri(b, d, c);
    }
  // relax rim vertices (xy) to soften the pixel staircase
  const rimIdx: number[] = [];
  const nb = new Map<number, Set<number>>();
  const link = (p: number, q: number) => {
    if (!nb.has(p)) nb.set(p, new Set());
    nb.get(p)!.add(q);
  };
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      if (front[i] < 0 || front[i] !== back[i]) continue;
      rimIdx.push(front[i]);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const xx = x + dx;
        const yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= n || yy >= n) continue;
        const j = yy * n + xx;
        if (front[j] >= 0 && front[j] === back[j]) link(front[i], front[j]);
      }
    }
  for (let it = 0; it < 4; it++) {
    const next = new Map<number, [number, number]>();
    for (const v of rimIdx) {
      const ns = nb.get(v);
      if (!ns || ns.size < 2) continue;
      let sx = 0;
      let sy = 0;
      ns.forEach((q) => {
        sx += pos[q * 3];
        sy += pos[q * 3 + 1];
      });
      next.set(v, [pos[v * 3] * 0.4 + (sx / ns.size) * 0.6, pos[v * 3 + 1] * 0.4 + (sy / ns.size) * 0.6]);
    }
    next.forEach(([x, y], v) => {
      pos[v * 3] = x;
      pos[v * 3 + 1] = y;
    });
  }
  return { positions: new Float32Array(pos), uvs: new Float32Array(uv), indices: new Uint32Array(idx), maxDist };
}
