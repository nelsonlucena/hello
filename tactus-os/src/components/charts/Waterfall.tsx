"use client";

import { useState } from "react";
import { brl } from "@/lib/format";
import type { TwinLine } from "@/lib/twin";
import { AXIS, ChartTooltip, TipRow, linear, niceTicks, useWidth } from "./core";

const COLOR = { gain: "#2dd4bf", loss: "#eb6263", subtotal: "#338ced", total: "#e6ecf5" };

/** Ponte de P&L mensal → anualizada (×12). Subtotais e total partem do zero. */
export function Waterfall({ lines, annualize = true }: { lines: TwinLine[]; annualize?: boolean }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const k = annualize ? 12 : 1;
  const h = 300;
  const m = { t: 28, r: 8, b: 44, l: 74 };

  let run = 0;
  const bars = lines.map((l) => {
    const v = l.monthly * k;
    if (l.kind === "subtotal" || l.kind === "total") {
      run = v;
      return { l, v, y0: 0, y1: v };
    }
    const y0 = run;
    run += v;
    return { l, v, y0, y1: run };
  });

  const ext = bars.flatMap((b) => [b.y0, b.y1]);
  const ticks = niceTicks(Math.min(0, ...ext), Math.max(...ext), 4);
  const y = linear(ticks[0], ticks[ticks.length - 1], h - m.b, m.t);
  const band = (width - m.l - m.r) / bars.length;
  const bw = Math.min(46, band * 0.58);
  const cx = (i: number) => m.l + band * i + band / 2;

  return (
    <div ref={ref} className="relative">
      <svg width={width} height={h} role="img" aria-label="Ponte de resultado anualizado do TACTUS Twin">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={m.l} x2={width - m.r} y1={y(t)} y2={y(t)} stroke={t === 0 ? AXIS.zero : AXIS.grid} />
            <text x={m.l - 8} y={y(t)} dy="0.32em" textAnchor="end" fill={AXIS.text} fontSize={AXIS.font} className="num">
              {brl(t, { compact: true })}
            </text>
          </g>
        ))}
        {bars.map((b, i) => {
          const top = Math.min(y(b.y0), y(b.y1));
          const hgt = Math.max(2, Math.abs(y(b.y0) - y(b.y1)));
          const next = bars[i + 1];
          return (
            <g key={b.l.key} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={cx(i) - band / 2} y={m.t} width={band} height={h - m.t - m.b} fill={hover === i ? "rgba(148,163,184,0.06)" : "transparent"} />
              <rect x={cx(i) - bw / 2} y={top} width={bw} height={hgt} rx={4} fill={COLOR[b.l.kind]} fillOpacity={b.l.kind === "total" ? 0.92 : 0.88} />
              {next && next.l.kind !== "subtotal" && next.l.kind !== "total" && (
                <line x1={cx(i) + bw / 2} x2={cx(i + 1) - bw / 2} y1={y(b.y1)} y2={y(b.y1)} stroke="rgba(230,236,245,0.25)" strokeDasharray="2 2" />
              )}
              {(b.l.kind === "subtotal" || b.l.kind === "total") && (
                <text x={cx(i)} y={top - 7} textAnchor="middle" fill="#e6ecf5" fontSize={11} fontWeight={600} className="num">
                  {brl(b.v, { compact: true })}
                </text>
              )}
              <foreignObject x={cx(i) - band / 2} y={h - m.b + 6} width={band} height={36}>
                <div className="px-0.5 text-center text-[10px] leading-tight text-ink-3">{b.l.label}</div>
              </foreignObject>
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <ChartTooltip x={cx(hover)} y={Math.min(y(bars[hover].y0), y(bars[hover].y1))} width={width}>
          <div className="mb-1 font-medium text-ink">{bars[hover].l.label}</div>
          <TipRow color={COLOR[bars[hover].l.kind]} label={annualize ? "Anualizado" : "Mensal"} value={brl(bars[hover].v, { compact: true })} />
          <TipRow label="Mensal" value={brl(bars[hover].l.monthly, { compact: true })} />
          <div className="mt-1 border-t border-line pt-1 font-mono text-[10.5px] text-ink-2">{bars[hover].l.formula}</div>
        </ChartTooltip>
      )}
    </div>
  );
}
