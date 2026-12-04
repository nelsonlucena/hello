"use client";

import { useId, useState } from "react";
import { AXIS, ChartTooltip, SERIES, TipRow, linear, niceTicks, useWidth } from "./core";

/* ───────────── Sparkline (tile; sem eixo, sem tooltip por desenho) ───────────── */

export function Sparkline({ data, color = "#2dd4bf", height = 36 }: { data: number[]; color?: string; height?: number }) {
  const id = useId();
  const w = 120;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const x = linear(0, data.length - 1, 1, w - 3);
  const y = linear(min, max, height - 3, 3);
  const d = data.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const last = data[data.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="h-9 w-full" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.28" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${d}L${x(data.length - 1)},${height}L${x(0)},${height}Z`} fill={`url(#${id})`} />
      <path d={d} fill="none" stroke={color} strokeWidth={1.6} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      <circle cx={x(data.length - 1)} cy={y(last)} r={2.4} fill={color} />
    </svg>
  );
}

/* ───────────── iNPS IA (contínuo) vs. survey amostral ───────────── */

export function CalibrationTrend({ data }: { data: { label: string; ai: number; survey: number | null }[] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const gid = useId();
  const h = 300;
  const m = { t: 18, r: 16, b: 26, l: 34 };
  const vals = data.flatMap((d) => [d.ai, d.survey ?? d.ai]);
  const ticks = niceTicks(Math.floor(Math.min(...vals) - 2), Math.ceil(Math.max(...vals) + 2), 4);
  const x = linear(0, data.length - 1, m.l, width - m.r);
  const y = linear(ticks[0], ticks[ticks.length - 1], h - m.b, m.t);
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d.ai)}`).join("");
  const area = `${line}L${x(data.length - 1)},${h - m.b}L${x(0)},${h - m.b}Z`;

  function onMove(e: React.MouseEvent<SVGRectElement>) {
    const rect = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
    const px = e.clientX - rect.left;
    const i = Math.round(((px - m.l) / (width - m.l - m.r)) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  }

  const hd = hover !== null ? data[hover] : null;

  return (
    <div ref={ref} className="relative">
      <svg width={width} height={h} role="img" aria-label="Série semanal do iNPS calibrado por IA comparada ao NPS de pesquisa amostral">
        <defs>
          <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={SERIES.s1} stopOpacity="0.32" />
            <stop offset="1" stopColor={SERIES.s1} stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={m.l} x2={width - m.r} y1={y(t)} y2={y(t)} stroke={AXIS.grid} />
            <text x={m.l - 8} y={y(t)} dy="0.32em" textAnchor="end" fill={AXIS.text} fontSize={AXIS.font} className="num">
              {t}
            </text>
          </g>
        ))}
        {data.map((d, i) =>
          i % 4 === 0 ? (
            <text key={i} x={x(i)} y={h - 8} textAnchor="middle" fill={AXIS.text} fontSize={AXIS.font}>
              {d.label}
            </text>
          ) : null,
        )}
        <path d={area} fill={`url(#${gid})`} />
        <path d={line} fill="none" stroke={SERIES.s1} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) =>
          d.survey !== null ? (
            <g key={i}>
              <line x1={x(i)} x2={x(i)} y1={y(d.ai)} y2={y(d.survey)} stroke={SERIES.s2} strokeOpacity={0.45} strokeDasharray="2 2" />
              <circle cx={x(i)} cy={y(d.survey)} r={4.5} fill={SERIES.s2} stroke="#0b1324" strokeWidth={2} />
            </g>
          ) : null,
        )}
        {/* rótulo direto na ponta da série */}
        <text x={x(data.length - 1) - 4} y={y(data[data.length - 1].ai) - 10} textAnchor="end" fill="#e6ecf5" fontSize={11} fontWeight={600} className="num">
          {data[data.length - 1].ai.toLocaleString("pt-BR")}
        </text>
        {hd && hover !== null && (
          <g pointerEvents="none">
            <line x1={x(hover)} x2={x(hover)} y1={m.t} y2={h - m.b} stroke="rgba(230,236,245,0.35)" />
            <circle cx={x(hover)} cy={y(hd.ai)} r={4.5} fill={SERIES.s1} stroke="#0b1324" strokeWidth={2} />
          </g>
        )}
        <rect x={m.l} y={m.t} width={width - m.l - m.r} height={h - m.t - m.b} fill="transparent" onMouseMove={onMove} onMouseLeave={() => setHover(null)} />
      </svg>
      {hd && hover !== null && (
        <ChartTooltip x={x(hover)} y={y(hd.ai)} width={width}>
          <div className="mb-1 font-medium text-ink">Semana de {hd.label}</div>
          <TipRow color={SERIES.s1} label="iNPS IA (100%)" value={hd.ai.toLocaleString("pt-BR")} />
          <TipRow color={SERIES.s2} label="NPS survey" value={hd.survey === null ? "sem coleta" : hd.survey.toLocaleString("pt-BR")} />
        </ChartTooltip>
      )}
    </div>
  );
}

/* ───────────── Curva de caixa acumulado (Twin) ───────────── */

export function CashCurve({ data, payback }: { data: { day: number; cumulative: number }[]; payback: number | null }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const gidPos = useId();
  const h = 220;
  const m = { t: 14, r: 16, b: 26, l: 58 };
  const vals = data.map((d) => d.cumulative);
  const ticks = niceTicks(Math.min(0, ...vals), Math.max(0, ...vals), 4);
  const x = linear(0, data[data.length - 1].day, m.l, width - m.r);
  const y = linear(ticks[0], ticks[ticks.length - 1], h - m.b, m.t);
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(d.day).toFixed(1)},${y(d.cumulative).toFixed(1)}`).join("");
  const area = `${line}L${x(data[data.length - 1].day)},${y(0)}L${x(0)},${y(0)}Z`;
  const fmt = (v: number) => {
    const a = Math.abs(v);
    const s = a >= 1e6 ? `${(a / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi` : `${Math.round(a / 1e3)} mil`;
    return `${v < 0 ? "−" : ""}R$ ${s}`;
  };
  const hd = hover !== null ? data[hover] : null;

  return (
    <div ref={ref} className="relative">
      <svg width={width} height={h} role="img" aria-label="Caixa acumulado do projeto em dias, incluindo setup e curva de realização">
        <defs>
          <linearGradient id={gidPos} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#2dd4bf" stopOpacity="0.3" />
            <stop offset="1" stopColor="#2dd4bf" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={m.l} x2={width - m.r} y1={y(t)} y2={y(t)} stroke={t === 0 ? AXIS.zero : AXIS.grid} />
            <text x={m.l - 8} y={y(t)} dy="0.32em" textAnchor="end" fill={AXIS.text} fontSize={AXIS.font} className="num">
              {fmt(t)}
            </text>
          </g>
        ))}
        {[0, 30, 60, 90, 120, 150, 180].map((d) => (
          <text key={d} x={x(d)} y={h - 8} textAnchor="middle" fill={AXIS.text} fontSize={AXIS.font}>
            D{d}
          </text>
        ))}
        <path d={area} fill={`url(#${gidPos})`} />
        <path d={line} fill="none" stroke="#2dd4bf" strokeWidth={2} />
        {payback !== null && (
          <g>
            <line x1={x(payback)} x2={x(payback)} y1={m.t} y2={h - m.b} stroke="#e6ecf5" strokeOpacity={0.4} strokeDasharray="3 3" />
            <circle cx={x(payback)} cy={y(0)} r={5} fill="#0b1324" stroke="#2dd4bf" strokeWidth={2} />
            <text x={x(payback) + 8} y={m.t + 10} fill="#e6ecf5" fontSize={11} fontWeight={600}>
              Payback D{payback}
            </text>
          </g>
        )}
        {hd && (
          <g pointerEvents="none">
            <line x1={x(hd.day)} x2={x(hd.day)} y1={m.t} y2={h - m.b} stroke="rgba(230,236,245,0.3)" />
            <circle cx={x(hd.day)} cy={y(hd.cumulative)} r={4.5} fill="#2dd4bf" stroke="#0b1324" strokeWidth={2} />
          </g>
        )}
        <rect
          x={m.l}
          y={m.t}
          width={width - m.l - m.r}
          height={h - m.t - m.b}
          fill="transparent"
          onMouseMove={(e) => {
            const rect = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
            const d = Math.round(((e.clientX - rect.left - m.l) / (width - m.l - m.r)) * data[data.length - 1].day);
            setHover(Math.max(0, Math.min(data.length - 1, d)));
          }}
          onMouseLeave={() => setHover(null)}
        />
      </svg>
      {hd && (
        <ChartTooltip x={x(hd.day)} y={y(hd.cumulative)} width={width}>
          <div className="mb-1 font-medium text-ink">Dia {hd.day}</div>
          <TipRow color="#2dd4bf" label="Caixa acumulado" value={fmt(hd.cumulative)} />
        </ChartTooltip>
      )}
    </div>
  );
}
