"use client";

import { useEffect, useRef } from "react";
import type { DrawFn } from "@/lib/export";

/**
 * Live canvas that runs a tool's draw function on rAF. The draw fn is read through a ref,
 * so parameter changes never restart the clock. `timeRef` exposes the current time.
 */
export function ArtCanvas({ draw, playing = true, className, timeRef, overlay = false, label }: { draw: DrawFn; playing?: boolean; className?: string; timeRef?: React.RefObject<number>; overlay?: boolean; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  const playRef = useRef(playing);
  const overlayRef = useRef(overlay);
  const tRef = useRef(0);
  const dirty = useRef(true);

  useEffect(() => {
    drawRef.current = draw;
    overlayRef.current = overlay;
    dirty.current = true;
  }, [draw, overlay]);
  useEffect(() => {
    playRef.current = playing;
  }, [playing]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let last = performance.now();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(r.width * dpr));
      const h = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        dirty.current = true;
      }
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const run = playRef.current && !reduce;
      if (run) tRef.current += dt;
      if (timeRef) timeRef.current = tRef.current;
      if (run || dirty.current) {
        dirty.current = false;
        drawRef.current(ctx, canvas.width, canvas.height, tRef.current, { overlay: overlayRef.current });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [timeRef]);

  return <canvas ref={ref} role="img" aria-label={label ?? "Live artwork"} className={className ?? "block h-full w-full"} />;
}
