import type { TemplateId } from "@/components/studio/templates";
import { fonts } from "@/lib/export";

/** Canvas twin of <CardOverlay/> — same layout in container units (1 u = w/100). */
export function drawCardOverlay(ctx: CanvasRenderingContext2D, o: { template: TemplateId; title: string; color: string; w: number; h: number; index: number; total: number; tool?: string }) {
  const { template, color, w, h } = o;
  if (template === "blank") return;
  const u = w / 100;
  const pad = 6 * u;
  const sans = fonts.sans();
  const mono = fonts.mono();
  const no = `${String(o.index + 1).padStart(2, "0")} / ${String(o.total).padStart(2, "0")}`;
  const tool = o.tool ?? "Lightrails";

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.textBaseline = "alphabetic";

  const monoText = (txt: string, x: number, y: number, align: CanvasTextAlign = "left", alpha = 0.8) => {
    ctx.globalAlpha = alpha;
    ctx.font = `400 ${2.2 * u}px ${mono}`;
    ctx.textAlign = align;
    if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${0.088 * u}px`;
    ctx.fillText(txt.toUpperCase(), x, y);
    if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
    ctx.globalAlpha = 1;
  };

  const wrap = (text: string, size: number, maxW: number) => {
    ctx.font = `500 ${size}px ${sans}`;
    const lines: string[] = [];
    for (const para of text.split("\n")) {
      let line = "";
      for (const word of para.split(/\s+/)) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxW && line) {
          lines.push(line);
          line = word;
        } else line = test;
      }
      lines.push(line);
    }
    return lines;
  };
  /** draws title; anchor = top y (or bottom when fromBottom). returns [top, bottom] */
  const title = (size: number, lh: number, x: number, y: number, opts: { fromBottom?: boolean; align?: CanvasTextAlign; middle?: boolean } = {}) => {
    const lines = wrap(o.title, size, w - pad * 2);
    const lineH = size * lh;
    const blockH = lines.length * lineH;
    let top = opts.fromBottom ? y - blockH : opts.middle ? y - blockH / 2 : y;
    ctx.font = `500 ${size}px ${sans}`;
    ctx.textAlign = opts.align ?? "left";
    if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${-0.045 * size}px`;
    for (const l of lines) {
      ctx.fillText(l, x, top + size * 0.82 + (lineH - size) / 2);
      top += lineH;
    }
    if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
    const t0 = opts.fromBottom ? y - blockH : opts.middle ? y - blockH / 2 : y;
    return [t0, t0 + blockH];
  };
  const hline = (y: number, alpha = 0.8) => {
    ctx.globalAlpha = alpha;
    ctx.fillRect(pad, y, w - pad * 2, Math.max(1, 0.15 * u));
    ctx.globalAlpha = 1;
  };
  const top = pad + 2.2 * u;

  switch (template) {
    case "poster": {
      monoText(`Sick Lab — ${tool}`, pad, top);
      monoText(no, w - pad, top, "right");
      const metaY = h - pad;
      monoText(tool, pad, metaY);
      monoText("Build 2026.12", w / 2, metaY, "center");
      monoText("4K · 30fps", w - pad, metaY, "right");
      hline(metaY - 2.2 * u - 2 * u);
      title(13 * u, 0.92, pad, metaY - 2.2 * u - 2 * u - 4 * u, { fromBottom: true });
      break;
    }
    case "deck": {
      monoText("Chapter 01", pad, top);
      monoText(no, w - pad, top, "right");
      const [, bottom] = title(9 * u, 1, pad, h / 2 - 3 * u, { middle: true });
      ctx.globalAlpha = 0.75;
      ctx.font = `400 ${3 * u}px ${sans}`;
      ctx.textAlign = "left";
      ctx.fillText("A short line of supporting copy for this slide.", pad, bottom + 3 * u + 3 * u);
      ctx.globalAlpha = 1;
      break;
    }
    case "banner":
      title(14 * u, 0.9, pad, h / 2, { middle: true });
      break;
    case "hero": {
      monoText("New — Lightrails 1.0", pad, pad + 6 * u + 2.2 * u);
      const [, b] = title(10 * u, 0.95, pad, pad + 6 * u + 2.2 * u + 3 * u);
      ctx.font = `400 ${2.2 * u}px ${mono}`;
      const label = "TRY IT FREE ↗";
      const bw = ctx.measureText(label).width + 5 * u;
      ctx.lineWidth = Math.max(1, 0.15 * u);
      ctx.strokeRect(pad, b + 3 * u, bw, 2.2 * u + 2.8 * u);
      monoText(label, pad + 2.5 * u, b + 3 * u + 1.4 * u + 2.2 * u * 0.85, "left", 1);
      break;
    }
    case "report": {
      const [, b] = title(10 * u, 0.95, pad, pad);
      hline(b + 3 * u, 0.6);
      monoText("Annual report", pad, h - pad);
      monoText("2026", w - pad, h - pad, "right");
      break;
    }
    case "release": {
      ctx.font = `400 ${2.2 * u}px ${mono}`;
      const label = "RELEASE NOTE · V0.1";
      const bw = ctx.measureText(label).width + 4 * u;
      ctx.lineWidth = Math.max(1, 0.15 * u);
      ctx.strokeRect(pad, pad, bw, 2.2 * u + 2 * u);
      monoText(label, pad + 2 * u, pad + u + 2.2 * u * 0.85, "left", 1);
      title(8 * u, 1, pad, pad + 4.2 * u + 4 * u);
      ["+ 40 motion modes", "+ 4K video export", "+ Sequence builder"].forEach((l, i, arr) => monoText(l, pad, h - pad - (arr.length - 1 - i) * 4.2 * u, "left", 0.85));
      break;
    }
    case "social":
      title(11 * u, 0.95, w / 2, h / 2, { middle: true, align: "center" });
      break;
    case "quote": {
      const [t0, b] = (() => {
        const lines = wrap(o.title, 8 * u, w - pad * 2).length;
        const blockH = 18 * u * 0.6 + 4 * u + lines * 8 * u * 1.02 + 4 * u + 2.2 * u;
        const start = (h - blockH) / 2;
        return [start, start + blockH];
      })();
      ctx.globalAlpha = 0.8;
      ctx.font = `400 ${18 * u}px ${mono}`;
      ctx.textAlign = "left";
      ctx.fillText("“", pad, t0 + 18 * u * 0.75);
      ctx.globalAlpha = 1;
      title(8 * u, 1.02, pad, t0 + 18 * u * 0.6 + 4 * u);
      monoText("— Sick Lab, notes", pad, b);
      break;
    }
  }
  ctx.restore();
}
