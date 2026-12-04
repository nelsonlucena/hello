"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Mede a largura do container para SVGs responsivos. */
export function useWidth<T extends HTMLElement>(initial = 600) {
  const ref = useRef<T>(null);
  const [w, setW] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(120, Math.floor(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export const linear = (d0: number, d1: number, r0: number, r1: number) => (v: number) =>
  r0 + ((v - d0) / (d1 - d0 || 1)) * (r1 - r0);

export function niceTicks(min: number, max: number, count = 5): number[] {
  const span = max - min || 1;
  const step0 = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const norm = step0 / mag;
  const step = (norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1) * mag;
  const out: number[] = [];
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  for (let v = lo; v <= hi + 1e-9; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return out;
}

/** Tooltip HTML posicionado sobre o gráfico, com flip automático na borda. */
export function ChartTooltip({ x, y, width, children }: { x: number; y: number; width: number; children: ReactNode }) {
  const flip = x > width - 220;
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-20 min-w-[160px] max-w-[260px] rounded-lg border border-line-strong bg-surface-1/95 px-3 py-2 text-xs shadow-2xl backdrop-blur"
      style={{ left: flip ? undefined : x + 14, right: flip ? width - x + 14 : undefined, top: Math.max(0, y - 12) }}
    >
      {children}
    </div>
  );
}

export function TipRow({ color, label, value }: { color?: string; label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-0.5">
      <span className="flex items-center gap-1.5 text-ink-2">
        {color && <span className="h-2 w-2 rounded-full" style={{ background: color }} />}
        {label}
      </span>
      <span className="num font-medium text-ink">{value}</span>
    </div>
  );
}

export const AXIS = {
  text: "#6b7a93",
  grid: "rgba(148,163,184,0.10)",
  zero: "rgba(148,163,184,0.35)",
  font: 10.5,
};

export const SERIES = { s1: "#338ced", s2: "#e76624", s3: "#00a888" };
export const PROPENSITY = ["#1757ac", "#257de0", "#519ced", "#84b9f3", "#cce3fd"];
export const STATUS = { good: "#0aac23", warning: "#fbb315", serious: "#f18a59", critical: "#dc3c3d" };
