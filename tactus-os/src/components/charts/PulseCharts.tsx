"use client";

import { useState } from "react";
import { brl, d1, num, pct } from "@/lib/format";
import { intentMonthlyCost, type CallPoint, type ClaimReason, type Intent } from "@/lib/data";
import { AXIS, ChartTooltip, PROPENSITY, SERIES, STATUS, TipRow, linear, useWidth } from "./core";

/* ───────────── Matriz 2×2 Volume × Complexidade ───────────── */

const QUADRANTS = [
  { key: "tl", label: "Self-service digital", sub: "Baixo volume · baixa complexidade" },
  { key: "tr", label: "Automatizar / Deflexionar", sub: "Alto volume · baixa complexidade" },
  { key: "bl", label: "Especialista humano", sub: "Baixo volume · alta complexidade" },
  { key: "br", label: "Redesenhar processo", sub: "Alto volume · alta complexidade" },
];

export function BubbleMatrix({
  intents,
  selected,
  onSelect,
}: {
  intents: Intent[];
  selected?: string | null;
  onSelect?: (id: string) => void;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<Intent | null>(null);
  const h = 440;
  const m = { t: 10, r: 22, b: 38, l: 46 };
  const xMax = 56_000;
  const x = linear(0, xMax, m.l, width - m.r);
  const y = linear(0.3, 5.7, m.t, h - m.b); // complexidade cresce para baixo; folga para os rótulos de quadrante
  const maxCost = Math.max(...intents.map(intentMonthlyCost));
  const r = (i: Intent) => 6 + Math.sqrt(intentMonthlyCost(i) / maxCost) * 20;
  const xMid = x(22_000);
  const yMid = y(3);
  const labelled = new Set([...intents].sort((a, b) => intentMonthlyCost(b) - intentMonthlyCost(a)).slice(0, 6).map((i) => i.id));

  return (
    <div ref={ref} className="relative">
      <svg width={width} height={h} role="img" aria-label="Matriz de intenções: volume mensal versus complexidade, tamanho pelo custo mensal e cor pela propensão de deflexão">
        <defs>
          <pattern id="q-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="rgba(45,212,191,0.10)" strokeWidth="2" />
          </pattern>
        </defs>
        {/* quadrante de maior valor: automatizar */}
        <rect x={xMid} y={m.t} width={width - m.r - xMid} height={yMid - m.t} fill="url(#q-hatch)" />
        <line x1={xMid} x2={xMid} y1={m.t} y2={h - m.b} stroke={AXIS.zero} strokeDasharray="4 4" />
        <line x1={m.l} x2={width - m.r} y1={yMid} y2={yMid} stroke={AXIS.zero} strokeDasharray="4 4" />
        {QUADRANTS.map((q) => {
          const right = q.key.endsWith("r");
          const top = q.key.startsWith("t");
          return (
            <g key={q.key}>
              <text
                x={right ? width - m.r - 10 : m.l + 10}
                y={top ? m.t + 14 : h - m.b - 20}
                textAnchor={right ? "end" : "start"}
                fill={q.key === "tr" ? "#2dd4bf" : "#a3b1c6"}
                fontSize={11.5}
                fontWeight={600}
              >
                {q.label}
              </text>
              <text x={right ? width - m.r - 10 : m.l + 10} y={top ? m.t + 27 : h - m.b - 7} textAnchor={right ? "end" : "start"} fill={AXIS.text} fontSize={10}>
                {q.sub}
              </text>
            </g>
          );
        })}
        {[0, 10_000, 20_000, 30_000, 40_000, 50_000].map((t) => (
          <text key={t} x={x(t)} y={h - m.b + 16} textAnchor="middle" fill={AXIS.text} fontSize={AXIS.font} className="num">
            {t === 0 ? "0" : `${t / 1000} mil`}
          </text>
        ))}
        {[1, 2, 3, 4, 5].map((t) => (
          <text key={t} x={m.l - 10} y={y(t)} dy="0.32em" textAnchor="end" fill={AXIS.text} fontSize={AXIS.font}>
            {t}
          </text>
        ))}
        <text x={(m.l + width - m.r) / 2} y={h - 4} textAnchor="middle" fill={AXIS.text} fontSize={10.5}>
          Volume mensal de chamadas →
        </text>
        <text transform={`translate(12 ${(m.t + h - m.b) / 2}) rotate(-90)`} textAnchor="middle" fill={AXIS.text} fontSize={10.5}>
          Complexidade (1–5) ↓
        </text>

        {[...intents]
          .sort((a, b) => r(b) - r(a))
          .map((i) => {
            const isSel = selected === i.id;
            const dim = selected && !isSel;
            return (
              <g
                key={i.id}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onClick={() => onSelect?.(i.id)}
                style={{ cursor: onSelect ? "pointer" : "default" }}
                opacity={dim ? 0.35 : 1}
              >
                <circle cx={x(i.volume)} cy={y(i.complexity)} r={r(i) + 8} fill="transparent" />
                <circle
                  cx={x(i.volume)}
                  cy={y(i.complexity)}
                  r={r(i)}
                  fill={PROPENSITY[i.propensity - 1]}
                  fillOpacity={0.82}
                  stroke={isSel ? "#ffffff" : "#0b1324"}
                  strokeWidth={2}
                />
                {labelled.has(i.id) && (
                  <text
                    x={x(i.volume) + (x(i.volume) > width - 160 ? -(r(i) + 6) : r(i) + 6)}
                    y={y(i.complexity)}
                    dy="0.32em"
                    textAnchor={x(i.volume) > width - 160 ? "end" : "start"}
                    fill="#e6ecf5"
                    fontSize={10.5}
                    fontWeight={500}
                    stroke="#0b1324"
                    strokeWidth={3}
                    paintOrder="stroke"
                  >
                    {i.name}
                  </text>
                )}
              </g>
            );
          })}
      </svg>
      {hover && (
        <ChartTooltip x={x(hover.volume)} y={y(hover.complexity)} width={width}>
          <div className="mb-1 font-medium text-ink">{hover.name}</div>
          <TipRow label="Linha de negócio" value={hover.lob} />
          <TipRow label="Volume / mês" value={num(hover.volume)} />
          <TipRow label="Complexidade" value={d1(hover.complexity)} />
          <TipRow color={PROPENSITY[hover.propensity - 1]} label="Propensão deflexão" value={`${hover.propensity} / 5`} />
          <TipRow label="AHT" value={`${d1(hover.aht)} min`} />
          <TipRow label="Custo mensal" value={brl(intentMonthlyCost(hover), { compact: true })} />
          <TipRow label="Sentimento saída" value={d1(hover.exitSentiment)} />
        </ChartTooltip>
      )}
    </div>
  );
}

export function PropensityLegend() {
  return (
    <div className="flex items-center gap-2 text-[11px] text-ink-2">
      <span>Propensão de deflexão</span>
      <div className="flex overflow-hidden rounded-md">
        {PROPENSITY.map((c, i) => (
          <span key={c} className="flex h-4 w-7 items-center justify-center text-[10px] font-semibold" style={{ background: c, color: i >= 3 ? "#0b1324" : "#e6ecf5" }}>
            {i + 1}
          </span>
        ))}
      </div>
      <span className="text-ink-3">· tamanho = custo mensal</span>
    </div>
  );
}

/* ───────────── Empatia do agente × sentimento de saída ───────────── */

const LOB_COLOR: Record<CallPoint["lob"], string> = { Auto: SERIES.s1, Saúde: SERIES.s2, Residencial: SERIES.s3 };

export function EmpathyScatter({ points, lobFilter }: { points: CallPoint[]; lobFilter: CallPoint["lob"] | "all" }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<CallPoint | null>(null);
  const h = 340;
  const m = { t: 14, r: 16, b: 34, l: 36 };
  const x = linear(1, 5, m.l, width - m.r);
  const y = linear(1, 5, h - m.b, m.t);
  const visible = points.filter((p) => lobFilter === "all" || p.lob === lobFilter);

  return (
    <div ref={ref} className="relative">
      <svg width={width} height={h} role="img" aria-label="Dispersão de chamadas: empatia do agente versus sentimento de saída do cliente, destacando a zona de processo quebrado">
        <defs>
          <pattern id="broken-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(135)">
            <line x1="0" y1="0" x2="0" y2="7" stroke="rgba(220,60,61,0.28)" strokeWidth="2.5" />
          </pattern>
        </defs>
        {[1, 2, 3, 4, 5].map((t) => (
          <g key={t}>
            <line x1={m.l} x2={width - m.r} y1={y(t)} y2={y(t)} stroke={AXIS.grid} />
            <text x={m.l - 8} y={y(t)} dy="0.32em" textAnchor="end" fill={AXIS.text} fontSize={AXIS.font}>
              {t}
            </text>
            <text x={x(t)} y={h - m.b + 15} textAnchor="middle" fill={AXIS.text} fontSize={AXIS.font}>
              {t}
            </text>
          </g>
        ))}
        {/* zona de processo quebrado: empatia ≥ 4,4 e saída ≤ 2,1 */}
        <rect x={x(4.4)} y={y(2.1)} width={x(5) - x(4.4)} height={y(1) - y(2.1)} fill="url(#broken-hatch)" stroke="rgba(220,60,61,0.6)" strokeDasharray="4 3" rx={4} />
        <text x={x(4.4) - 6} y={y(1.3)} textAnchor="end" fill="#f4a3a3" fontSize={10.5} fontWeight={600}>
          Processo quebrado →
        </text>
        <text x={(m.l + width - m.r) / 2} y={h - 4} textAnchor="middle" fill={AXIS.text} fontSize={10.5}>
          Empatia do agente · CH0 (1–5)
        </text>
        <text transform={`translate(10 ${(m.t + h - m.b) / 2}) rotate(-90)`} textAnchor="middle" fill={AXIS.text} fontSize={10.5}>
          Sentimento de saída · CH1
        </text>
        {visible.map((p) => {
          const broken = p.empathy >= 4.4 && p.exit <= 2.1;
          return (
            <circle
              key={p.id}
              cx={x(p.empathy)}
              cy={y(p.exit)}
              r={hover?.id === p.id ? 6 : 4}
              fill={LOB_COLOR[p.lob]}
              fillOpacity={broken ? 0.95 : 0.55}
              stroke="#0b1324"
              strokeWidth={1.5}
              onMouseEnter={() => setHover(p)}
              onMouseLeave={() => setHover(null)}
            />
          );
        })}
      </svg>
      {hover && (
        <ChartTooltip x={x(hover.empathy)} y={y(hover.exit)} width={width}>
          <div className="mb-1 font-medium text-ink">Chamada {hover.id.toUpperCase()}</div>
          <TipRow color={LOB_COLOR[hover.lob]} label="Linha" value={hover.lob} />
          <TipRow label="Empatia agente" value={d1(hover.empathy)} />
          <TipRow label="Sentimento saída" value={d1(hover.exit)} />
          {hover.rootCause && <div className="mt-1 border-t border-line pt-1 text-ink-2">Causa-raiz: {hover.rootCause}</div>}
        </ChartTooltip>
      )}
    </div>
  );
}

export { LOB_COLOR };

/* ───────────── Sinistros: Pago × Negado por motivo L1/L2 ───────────── */

export function ClaimsDiverging({ rows }: { rows: ClaimReason[] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<{ row: ClaimReason; side: "paid" | "denied"; y: number } | null>(null);
  const labelW = Math.min(230, width * 0.36);
  const rowH = 34;
  const m = { t: 22, b: 8 };
  const h = m.t + rows.length * rowH + m.b;
  const maxV = Math.max(...rows.flatMap((r) => [r.paid, r.denied]));
  const center = labelW + (width - labelW) / 2;
  const half = (width - labelW) / 2 - 36;
  const s = (v: number) => (v / maxV) * half;

  return (
    <div ref={ref} className="relative">
      <svg width={width} height={h} role="img" aria-label="Sinistros pagos e negados por motivo L1 e L2">
        <text x={center - 8} y={12} textAnchor="end" fill={AXIS.text} fontSize={10.5}>
          ← Negados
        </text>
        <text x={center + 8} y={12} fill={AXIS.text} fontSize={10.5}>
          Pagos →
        </text>
        <line x1={center} x2={center} y1={m.t - 4} y2={h - m.b} stroke={AXIS.zero} />
        {rows.map((r, i) => {
          const cy = m.t + i * rowH + rowH / 2;
          const denialRate = r.denied / (r.paid + r.denied);
          const wD = s(r.denied);
          const wP = s(r.paid);
          return (
            <g key={r.l1 + r.l2}>
              <text x={0} y={cy - 4} fill="#e6ecf5" fontSize={11.5} fontWeight={500}>
                {r.l2}
              </text>
              <text x={0} y={cy + 10} fill={AXIS.text} fontSize={10}>
                {r.l1} · {pct(denialRate, 0)} negado
              </text>
              {/* barra negados: extremidade arredondada só no lado do dado */}
              <path
                d={`M${center - 1},${cy - 7}H${center - wD + 4}a4,4 0 0 0 -4,4v6a4,4 0 0 0 4,4H${center - 1}Z`}
                fill={SERIES.s2}
                onMouseEnter={() => setHover({ row: r, side: "denied", y: cy })}
                onMouseLeave={() => setHover(null)}
              />
              <path
                d={`M${center + 1},${cy - 7}H${center + wP - 4}a4,4 0 0 1 4,4v6a4,4 0 0 1 -4,4H${center + 1}Z`}
                fill={SERIES.s1}
                onMouseEnter={() => setHover({ row: r, side: "paid", y: cy })}
                onMouseLeave={() => setHover(null)}
              />
              <text x={center - wD - 6} y={cy} dy="0.32em" textAnchor="end" fill="#a3b1c6" fontSize={10.5} className="num">
                {num(r.denied)}
              </text>
              <text x={center + wP + 6} y={cy} dy="0.32em" fill="#a3b1c6" fontSize={10.5} className="num">
                {num(r.paid)}
              </text>
              <rect x={labelW} y={cy - rowH / 2} width={width - labelW} height={rowH} fill="transparent" onMouseEnter={() => setHover({ row: r, side: "denied", y: cy })} onMouseLeave={() => setHover(null)} />
            </g>
          );
        })}
      </svg>
      {hover && (
        <ChartTooltip x={center} y={hover.y} width={width}>
          <div className="mb-1 font-medium text-ink">
            {hover.row.l1} › {hover.row.l2}
          </div>
          <TipRow color={SERIES.s1} label="Pagos" value={num(hover.row.paid)} />
          <TipRow color={SERIES.s2} label="Negados" value={num(hover.row.denied)} />
          <TipRow label="Taxa de negativa" value={pct(hover.row.denied / (hover.row.paid + hover.row.denied))} />
          <TipRow
            color={hover.row.proconRisk >= 0.6 ? STATUS.critical : hover.row.proconRisk >= 0.3 ? STATUS.warning : STATUS.good}
            label="Risco Procon"
            value={pct(hover.row.proconRisk, 0)}
          />
          <div className="mt-1 border-t border-line pt-1 text-ink-2">Canal dominante: {hover.row.topChannel}</div>
        </ChartTooltip>
      )}
    </div>
  );
}

