"use client";

import { useMemo, useState } from "react";
import { mmss } from "@/lib/format";
import { waveform, type CallRecord } from "@/lib/data";
import { SERIES, useWidth } from "./core";

/**
 * Forma de onda dual-channel: CH0 (agente) acima do eixo, CH1 (cliente) espelhado abaixo.
 * Envelope de tensão acústica sobreposto e marcadores de eventos clicáveis.
 */
export function DualWaveform({
  call,
  time,
  onSeek,
}: {
  call: CallRecord;
  time: number;
  onSeek: (t: number) => void;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hoverT, setHoverT] = useState<number | null>(null);
  const bins = Math.max(80, Math.min(260, Math.floor(width / 4)));
  const wf = useMemo(() => waveform(call, bins), [call, bins]);
  const h = 190;
  const mid = 96;
  const amp = 70;
  const bw = width / bins;
  const tx = (t: number) => (t / call.duration) * width;
  const playX = tx(time);

  const tensionPath = wf.tension
    .map((v, i) => `${i ? "L" : "M"}${(i + 0.5) * bw},${mid - 10 - v * (amp - 4)}`)
    .join("");

  const events = call.segments.filter((s) => s.tag);

  return (
    <div ref={ref} className="relative select-none">
      <svg
        width={width}
        height={h}
        className="cursor-pointer"
        role="slider"
        aria-label="Linha do tempo da gravação"
        aria-valuemin={0}
        aria-valuemax={call.duration}
        aria-valuenow={Math.round(time)}
        aria-valuetext={mmss(time)}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") onSeek(Math.min(call.duration, time + 5));
          if (e.key === "ArrowLeft") onSeek(Math.max(0, time - 5));
        }}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setHoverT(((e.clientX - r.left) / width) * call.duration);
        }}
        onMouseLeave={() => setHoverT(null)}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          onSeek(((e.clientX - r.left) / width) * call.duration);
        }}
      >
        <defs>
          <linearGradient id="tension-grad" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#dc3c3d" />
            <stop offset="0.5" stopColor="#fbb315" />
            <stop offset="1" stopColor="#0aac23" />
          </linearGradient>
        </defs>
        <line x1={0} x2={width} y1={mid} y2={mid} stroke="rgba(148,163,184,0.25)" />
        {wf.ch0.map((v, i) => {
          const played = (i + 0.5) * bw <= playX;
          return <rect key={`a${i}`} x={i * bw + 0.5} y={mid - 2 - v * amp} width={Math.max(1, bw - 1.5)} height={v * amp} rx={1} fill={SERIES.s1} fillOpacity={played ? 0.95 : 0.35} />;
        })}
        {wf.ch1.map((v, i) => {
          const played = (i + 0.5) * bw <= playX;
          return <rect key={`c${i}`} x={i * bw + 0.5} y={mid + 2} width={Math.max(1, bw - 1.5)} height={v * amp} rx={1} fill={SERIES.s2} fillOpacity={played ? 0.95 : 0.35} />;
        })}
        <path d={tensionPath} fill="none" stroke="url(#tension-grad)" strokeWidth={2} strokeOpacity={0.9} />
        {events.map((s) => (
          <g key={s.t} onClick={(e) => { e.stopPropagation(); onSeek(s.t); }}>
            <line x1={tx(s.t)} x2={tx(s.t)} y1={6} y2={h - 6} stroke={s.tension >= 0.7 ? "#dc3c3d" : "rgba(230,236,245,0.35)"} strokeDasharray="2 3" />
            <circle cx={tx(s.t)} cy={8} r={4} fill={s.tension >= 0.7 ? "#dc3c3d" : "#a3b1c6"} stroke="#0b1324" strokeWidth={2} />
          </g>
        ))}
        <line x1={playX} x2={playX} y1={0} y2={h} stroke="#ffffff" strokeWidth={1.5} />
        <circle cx={playX} cy={mid} r={5} fill="#ffffff" />
        {hoverT !== null && <line x1={tx(hoverT)} x2={tx(hoverT)} y1={0} y2={h} stroke="rgba(255,255,255,0.25)" />}
        <text x={6} y={22} fill="#a3b1c6" fontSize={10.5}>CH0 · Agente</text>
        <text x={6} y={h - 8} fill="#a3b1c6" fontSize={10.5}>CH1 · Cliente</text>
      </svg>
      {hoverT !== null && (
        <div className="pointer-events-none absolute -top-7 rounded-md border border-line-strong bg-surface-1 px-1.5 py-0.5 font-mono text-[10.5px] text-ink" style={{ left: Math.min(width - 48, Math.max(0, tx(hoverT) - 22)) }}>
          {mmss(hoverT)}
        </div>
      )}
    </div>
  );
}
