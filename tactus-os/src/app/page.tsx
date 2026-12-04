"use client";

import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { ALERTS, INPS_WEEKLY, INTENTS, KPIS, intentMonthlyCost, type Tone } from "@/lib/data";
import { brl, cx, d1, num } from "@/lib/format";
import { DEFAULT_INPUTS, simulate } from "@/lib/twin";
import { CalibrationTrend, Sparkline } from "@/components/charts/LineCharts";
import { SERIES, STATUS } from "@/components/charts/core";
import { LegendItem, PageHeader, Panel, StatusPill } from "@/components/ui/primitives";

const TONE_TEXT: Record<Tone, string> = {
  good: "text-good",
  warning: "text-warning",
  serious: "text-serious",
  critical: "text-critical",
  neutral: "text-ink-3",
};
const SPARK_COLOR: Record<Tone, string> = { ...STATUS, neutral: "#2dd4bf" };

export default function CockpitPage() {
  const twin = simulate(DEFAULT_INPUTS);
  const topCost = [...INTENTS].sort((a, b) => intentMonthlyCost(b) - intentMonthlyCost(a)).slice(0, 5);
  const maxCost = intentMonthlyCost(topCost[0]);

  return (
    <>
      <PageHeader
        eyebrow="Cockpit BAU™ · Visão executiva"
        title="Cada minuto de voz, traduzido em margem auditável"
        subtitle="100% das gravações dual-channel cruzadas com apólice, sinistro, rechamada 72h e tier de CLTV. Sem pesquisa amostral, sem achismo."
      />

      {/* Hero financeiro */}
      <section className="panel rise relative mb-5 overflow-hidden">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald/25 blur-3xl" aria-hidden />
        <div className="grid gap-6 p-6 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div>
            <div className="eyebrow">Resultado líquido anualizado · cenário base</div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="num text-[44px] font-semibold leading-none tracking-tight text-ink">{brl(twin.netAnnual, { compact: true })}</span>
            </div>
            <p className="mt-2 text-[13px] text-ink-2">
              NDV + rechamadas evitadas + margem VIP retida, já descontado o custo TACTUS.{" "}
              <Link href="/twin" className="inline-flex items-center gap-0.5 text-emerald-bright hover:underline">
                Auditar no Twin <ArrowUpRight size={13} />
              </Link>
            </p>
          </div>
          {[
            { label: "ROI sobre custo TACTUS", value: `${d1(twin.roiMultiple)}×` },
            { label: "Payback (com rampa 90d)", value: twin.paybackDays ? `${twin.paybackDays} dias` : "> 180 dias" },
            { label: "Redução de PAs BPO", value: `${num(twin.paReduction)} PAs` },
          ].map((s) => (
            <div key={s.label} className="border-line md:border-l md:pl-6">
              <div className="eyebrow">{s.label}</div>
              <div className="num mt-2 text-[28px] font-semibold tracking-tight text-ink">{s.value}</div>
            </div>
          ))}
        </div>
      </section>

      {/* KPIs */}
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {KPIS.map((k, i) => (
          <div key={k.key} className="panel panel-hover rise p-4" style={{ animationDelay: `${i * 40}ms` }}>
            <div className="flex items-start justify-between gap-2">
              <div className="text-[12px] font-medium text-ink-2">{k.label}</div>
            </div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="num text-[24px] font-semibold tracking-tight text-ink">{k.value}</span>
              {k.unit && <span className="text-xs text-ink-3">{k.unit}</span>}
            </div>
            <div className={cx("mt-0.5 text-[11.5px] font-medium", TONE_TEXT[k.deltaTone])}>{k.delta}</div>
            <div className="mt-2">
              <Sparkline data={k.spark} color={SPARK_COLOR[k.deltaTone]} />
            </div>
            <div className="mt-1 text-[10.5px] leading-snug text-ink-3">{k.hint}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Panel
          eyebrow="Substitui Medallia/Qualtrics"
          title="iNPS calibrado por IA vs. NPS de pesquisa"
          actions={
            <div className="flex items-center gap-3">
              <LegendItem color={SERIES.s1} label="iNPS IA · 100% chamadas" shape="line" />
              <LegendItem color={SERIES.s2} label="Survey · amostral" />
            </div>
          }
        >
          <CalibrationTrend data={INPS_WEEKLY} />
          <div className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3 text-[12px]">
            <div>
              <div className="text-ink-3">Correlação (Pearson)</div>
              <div className="num text-base font-semibold text-ink">r = 0,87</div>
            </div>
            <div>
              <div className="text-ink-3">Amostra de calibração</div>
              <div className="num text-base font-semibold text-ink">1.214 surveys</div>
            </div>
            <div>
              <div className="text-ink-3">Custo de survey evitado</div>
              <div className="num text-base font-semibold text-ink">R$ 1,1 mi/ano</div>
            </div>
          </div>
        </Panel>

        <Panel
          eyebrow="Closed-loop"
          title="Alertas que já viraram ação"
          actions={
            <Link href="/flow" className="text-[12px] text-emerald-bright hover:underline">
              Ver Flow
            </Link>
          }
        >
          <ul className="space-y-3">
            {ALERTS.map((a) => (
              <li key={a.title} className="rounded-xl border border-line bg-black/15 p-3 transition-colors hover:border-line-strong">
                <div className="flex items-center justify-between gap-2">
                  <StatusPill tone={a.tone} />
                  <span className="text-[10.5px] text-ink-3">
                    {a.module} · {a.ago}
                  </span>
                </div>
                <div className="mt-1.5 text-[13px] font-medium text-ink">{a.title}</div>
                <div className="mt-0.5 text-[12px] leading-snug text-ink-2">{a.detail}</div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1fr_1fr]">
        <Panel eyebrow="Onde está o dinheiro" title="Top 5 intenções por custo mensal">
          <ul className="space-y-3">
            {topCost.map((i) => {
              const c = intentMonthlyCost(i);
              return (
                <li key={i.id}>
                  <div className="mb-1 flex items-baseline justify-between text-[12.5px]">
                    <span className="text-ink">{i.name}</span>
                    <span className="num font-medium text-ink">{brl(c, { compact: true })}</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/[0.04]">
                    <div className="h-2 rounded-full bg-gradient-to-r from-p1 to-p3" style={{ width: `${(c / maxCost) * 100}%` }} />
                  </div>
                  <div className="mt-1 text-[11px] text-ink-3">
                    {num(i.volume)} chamadas · AHT {d1(i.aht)} min · propensão {i.propensity}/5
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel eyebrow="Leitura do Co-Pilot" title="Síntese executiva da semana" actions={<Sparkles size={16} className="text-emerald-bright" />}>
          <ol className="space-y-3 text-[13px] leading-relaxed text-ink-2">
            <li>
              <span className="font-semibold text-ink">1. O atendimento não é o gargalo.</span> 11,4% das chamadas têm empatia ≥ 4,4 e saída ≤ 2,1. 55% dessa perda vem
              de ERP de cobrança e oficinas parceiras — <span className="text-ink">R$ 312 mil/mês</span> em custo + churn.
            </li>
            <li>
              <span className="font-semibold text-ink">2. Bancassurance está vendendo sinistro negado.</span> Negativa de 38% no Banco Horizonte vs. 11% no digital; 81% das
              menções a Procon em Auto vêm deste canal.
            </li>
            <li>
              <span className="font-semibold text-ink">3. Deflexão real é menor que a reportada pelo BPO.</span> Descontado spillover 72h e custo digital, o NDV é 30% abaixo
              da deflexão bruta — e ainda assim <span className="text-ink">{brl(twin.netDeflectionMonthly * 12, { compact: true })}/ano</span>.
            </li>
          </ol>
          <Link href="/forensic" className="mt-4 inline-flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-[12px] text-ink hover:border-line-strong">
            Perguntar ao Co-Pilot <ArrowUpRight size={13} />
          </Link>
        </Panel>
      </div>
    </>
  );
}
