"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { CashCurve } from "@/components/charts/LineCharts";
import { Waterfall } from "@/components/charts/Waterfall";
import { PageHeader, Panel, Segmented } from "@/components/ui/primitives";
import { brl, brlUnit, compactNum, cx, d1, num, pct } from "@/lib/format";
import { ASSUMPTIONS, DEFAULT_INPUTS, simulate, type TwinInputs } from "@/lib/twin";

interface SliderDef {
  key: keyof TwinInputs;
  label: string;
  min: number;
  max: number;
  step: number;
  fmt: (v: number) => string;
  help: string;
}

const SLIDERS: SliderDef[] = [
  { key: "minutes", label: "Minutos mensais", min: 300_000, max: 5_000_000, step: 20_000, fmt: (v) => `${compactNum(v)} min`, help: "Volume humano total (URA excluída)" },
  { key: "costPerMinute", label: "Custo por minuto humano", min: 1.2, max: 4.5, step: 0.05, fmt: brlUnit, help: "PA BPO + supervisão + telecom + overhead" },
  { key: "deflection", label: "% de deflexão", min: 0, max: 0.45, step: 0.005, fmt: (v) => pct(v), help: "Minutos migrados para canal autônomo (score 4–5)" },
  { key: "recallReduction", label: "Redução de rechamadas 72h", min: 0, max: 0.6, step: 0.01, fmt: (v) => pct(v, 0), help: `Sobre base de ${pct(ASSUMPTIONS.recallRateBase)} dos minutos` },
  { key: "vipConversion", label: "Conversão VIP Save Desk", min: 0, max: 0.7, step: 0.01, fmt: (v) => pct(v, 0), help: `${ASSUMPTIONS.vipAtRiskPerMonth} VIP/mês em risco · churn base ${pct(ASSUMPTIONS.vipChurnProbability, 0)}` },
];

function TwinInner() {
  const params = useSearchParams();
  const initial = useMemo<TwinInputs>(() => {
    const d = Number(params.get("deflection"));
    return { ...DEFAULT_INPUTS, ...(d > 0 && d < 1 ? { deflection: d } : {}) };
  }, [params]);
  const [inp, setInp] = useState<TwinInputs>(initial);
  const [period, setPeriod] = useState<"annual" | "monthly">("annual");
  const res = useMemo(() => simulate(inp), [inp]);
  const base = useMemo(() => simulate(DEFAULT_INPUTS), []);
  const k = period === "annual" ? 12 : 1;
  const delta = res.netAnnual - base.netAnnual;

  return (
    <>
      <PageHeader
        eyebrow="TACTUS Twin™ · Gêmeo digital de P&L"
        title="E se? O CFO ajusta a alavanca, o P&L responde na hora"
        subtitle="Cada linha tem fórmula exposta e premissa rastreável. Nada de caixa-preta: o número que vai para o board é o mesmo que a Controladoria audita."
        right={
          <Segmented
            label="Período"
            value={period}
            onChange={setPeriod}
            options={[
              { value: "annual", label: "Anualizado" },
              { value: "monthly", label: "Mensal" },
            ]}
          />
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[360px_1fr]">
        <Panel
          eyebrow="Alavancas"
          title="Premissas do cenário"
          actions={
            <button
              onClick={() => setInp(DEFAULT_INPUTS)}
              className="flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-[11.5px] text-ink-2 hover:border-line-strong hover:text-ink"
            >
              <RotateCcw size={12} /> Base
            </button>
          }
        >
          <div className="space-y-5">
            {SLIDERS.map((s) => {
              const v = inp[s.key];
              const fill = ((v - s.min) / (s.max - s.min)) * 100;
              const changed = v !== DEFAULT_INPUTS[s.key];
              return (
                <div key={s.key}>
                  <div className="mb-1.5 flex items-baseline justify-between">
                    <label htmlFor={s.key} className="text-[12.5px] font-medium text-ink">
                      {s.label}
                    </label>
                    <span className={cx("num font-mono text-[12.5px]", changed ? "text-emerald-bright" : "text-ink")}>{s.fmt(v)}</span>
                  </div>
                  <input
                    id={s.key}
                    type="range"
                    className="slider"
                    min={s.min}
                    max={s.max}
                    step={s.step}
                    value={v}
                    style={{ ["--fill" as string]: `${fill}%` }}
                    onChange={(e) => setInp((p) => ({ ...p, [s.key]: Number(e.target.value) }))}
                  />
                  <div className="mt-1 text-[10.5px] text-ink-3">{s.help}</div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 rounded-xl border border-line bg-black/20 p-3">
            <div className="eyebrow mb-2">Premissas fixas do tenant</div>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono text-[10.5px]">
              {[
                ["Spillover 72h", pct(ASSUMPTIONS.spilloverRate72h, 0)],
                ["Custo digital/min", brlUnit(ASSUMPTIONS.digitalCostPerMinute)],
                ["Margem VIP/cliente", brl(ASSUMPTIONS.vipMarginPerClient)],
                ["Rampa de realização", `${ASSUMPTIONS.rampDays} dias`],
                ["Plataforma", `${brl(ASSUMPTIONS.platformFeeMonthly)}/mês`],
                ["Preço/minuto", brlUnit(ASSUMPTIONS.pricePerMinute)],
                ["Setup", brl(ASSUMPTIONS.setupFee)],
                ["PA produtivo", `${num(ASSUMPTIONS.paProductiveMinutes)} min`],
              ].map(([a, b]) => (
                <div key={a} className="contents">
                  <dt className="text-ink-3">{a}</dt>
                  <dd className="text-right text-ink-2">{b}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Panel>

        <div className="flex min-w-0 flex-col gap-5">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { label: `Economia líquida ${period === "annual" ? "anual" : "mensal"}`, value: brl(res.netMonthly * k, { compact: true }), sub: delta === 0 ? "cenário base" : `${delta > 0 ? "+" : ""}${brl(delta, { compact: true })} vs. base/ano`, accent: true },
              { label: "Net Deflection Value", value: brl(res.netDeflectionMonthly * k, { compact: true }), sub: "após spillover e custo digital" },
              { label: "Redução de PAs BPO", value: `${num(res.paReduction)} PAs`, sub: `${compactNum(res.minutesRemoved)} min/mês removidos` },
              { label: "Payback", value: res.paybackDays ? `${res.paybackDays} dias` : "> 180 dias", sub: `ROI ${d1(res.roiMultiple)}× sobre custo TACTUS` },
            ].map((t) => (
              <div key={t.label} className={cx("panel rise p-4", t.accent && "ring-1 ring-emerald-bright/30")}>
                <div className="text-[11.5px] text-ink-2">{t.label}</div>
                <div className={cx("num mt-1.5 text-[26px] font-semibold tracking-tight", t.accent ? "text-emerald-bright" : "text-ink")}>{t.value}</div>
                <div className="mt-0.5 text-[11px] text-ink-3">{t.sub}</div>
              </div>
            ))}
          </div>

          <Panel eyebrow="Ponte de P&L" title={`Da deflexão bruta ao resultado líquido · ${period === "annual" ? "R$/ano" : "R$/mês"}`}>
            <Waterfall lines={res.lines} annualize={period === "annual"} />
          </Panel>

          <div className="grid grid-cols-1 gap-5 2xl:grid-cols-[1fr_1fr]">
            <Panel eyebrow="Caixa acumulado" title="Payback com setup e rampa de 90 dias">
              <CashCurve data={res.cashCurve} payback={res.paybackDays} />
            </Panel>
            <Panel eyebrow="Trilha de auditoria" title="Fórmula de cada linha">
              <div className="overflow-x-auto">
                <table className="w-full text-[12px]">
                  <tbody>
                    {res.lines.map((l) => (
                      <tr key={l.key} className={cx("border-t border-line", (l.kind === "subtotal" || l.kind === "total") && "bg-white/[0.025]")}>
                        <td className="py-2 pr-3 align-top">
                          <div className={cx("font-medium", l.kind === "total" ? "text-emerald-bright" : "text-ink")}>{l.label}</div>
                          <div className="mt-0.5 font-mono text-[10.5px] text-ink-3">{l.formula}</div>
                        </td>
                        <td className={cx("num whitespace-nowrap py-2 text-right align-top font-mono", l.monthly < 0 ? "text-[#eb6263]" : "text-ink")}>
                          {brl(l.monthly * k, { compact: true })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </>
  );
}

export default function TwinPage() {
  return (
    <Suspense>
      <TwinInner />
    </Suspense>
  );
}
