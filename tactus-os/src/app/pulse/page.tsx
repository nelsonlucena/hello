"use client";

import { useMemo, useState } from "react";
import { BubbleMatrix, ClaimsDiverging, EmpathyScatter, LOB_COLOR, PropensityLegend } from "@/components/charts/PulseCharts";
import { SERIES } from "@/components/charts/core";
import { CALL_POINTS, CHANNEL_DENIALS, CLAIM_REASONS, INTENTS, PARTNER_SLA, ROOT_CAUSES, intentMonthlyCost, type CallPoint } from "@/lib/data";
import { brl, cx, d1, num, pct } from "@/lib/format";
import { Chip, LegendItem, PageHeader, Panel, Segmented, StatusPill } from "@/components/ui/primitives";

type Lob = CallPoint["lob"] | "all";

export default function PulsePage() {
  const [selected, setSelected] = useState<string | null>(null);
  const [lob, setLob] = useState<Lob>("all");
  const [view, setView] = useState<"chart" | "table">("chart");
  const sel = INTENTS.find((i) => i.id === selected) ?? null;

  const broken = useMemo(() => {
    const pts = CALL_POINTS.filter((p) => lob === "all" || p.lob === lob);
    const b = pts.filter((p) => p.empathy >= 4.4 && p.exit <= 2.1);
    return { share: b.length / pts.length, n: b.length, total: pts.length };
  }, [lob]);

  const automatable = INTENTS.filter((i) => i.propensity >= 4);
  const automatableCost = automatable.reduce((s, i) => s + intentMonthlyCost(i), 0);

  return (
    <>
      <PageHeader
        eyebrow="TACTUS Pulse™ · Radar P&L & Sinistros"
        title="Onde automatizar, onde redesenhar, onde cobrar o parceiro"
        subtitle="Matriz Volume × Complexidade com Escala de Propensão (1–5), detector de processo quebrado e cruzamento Sinistro Pago × Negado por canal de venda."
        right={
          <div className="flex gap-3">
            <div className="panel px-4 py-2.5">
              <div className="eyebrow">Custo endereçável (score 4–5)</div>
              <div className="num text-lg font-semibold text-ink">{brl(automatableCost * 12, { compact: true })}/ano</div>
            </div>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.55fr_1fr]">
        <Panel
          eyebrow="Matriz 2×2"
          title="Volume × Complexidade por intenção"
          actions={<Segmented label="Visualização" value={view} onChange={setView} options={[{ value: "chart", label: "Gráfico" }, { value: "table", label: "Tabela" }]} />}
        >
          <div className="mb-2">
            <PropensityLegend />
          </div>
          {view === "chart" ? (
            <BubbleMatrix intents={INTENTS} selected={selected} onSelect={(id) => setSelected((s) => (s === id ? null : id))} />
          ) : (
            <div className="max-h-[420px] overflow-auto">
              <table className="w-full text-[12.5px]">
                <thead className="sticky top-0 bg-surface-2 text-left text-ink-3">
                  <tr>
                    {["Intenção", "Linha", "Volume", "Complex.", "Propensão", "AHT", "Custo/mês"].map((h) => (
                      <th key={h} className="px-2 py-2 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="num">
                  {INTENTS.map((i) => (
                    <tr key={i.id} className="border-t border-line hover:bg-white/[0.03]" onClick={() => setSelected(i.id)}>
                      <td className="px-2 py-1.5 text-ink">{i.name}</td>
                      <td className="px-2 py-1.5 text-ink-2">{i.lob}</td>
                      <td className="px-2 py-1.5">{num(i.volume)}</td>
                      <td className="px-2 py-1.5">{d1(i.complexity)}</td>
                      <td className="px-2 py-1.5">{i.propensity}/5</td>
                      <td className="px-2 py-1.5">{d1(i.aht)} min</td>
                      <td className="px-2 py-1.5">{brl(intentMonthlyCost(i), { compact: true })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel eyebrow="Detalhe" title={sel ? sel.name : "Selecione uma intenção"}>
          {sel ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {[
                  ["Volume / mês", num(sel.volume)],
                  ["AHT", `${d1(sel.aht)} min`],
                  ["Custo mensal", brl(intentMonthlyCost(sel), { compact: true })],
                  ["Sentimento de saída", `${d1(sel.exitSentiment)} / 5`],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-xl border border-line bg-black/15 p-3">
                    <div className="text-[11px] text-ink-3">{k}</div>
                    <div className="num mt-0.5 text-lg font-semibold text-ink">{v}</div>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-line p-3">
                <div className="eyebrow mb-2">Escala de Propensão</div>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <div key={n} className={cx("h-2 flex-1 rounded-full", n <= sel.propensity ? "bg-p3" : "bg-white/[0.06]")} />
                  ))}
                </div>
                <p className="mt-2 text-[12.5px] text-ink-2">
                  {sel.propensity >= 4
                    ? "Candidata a deflexão autônoma. O Deflection Studio já sintetizou o fluxo conversacional e a especificação de API."
                    : sel.propensity === 3
                      ? "Deflexão parcial: automatizar a triagem e manter humano no desfecho."
                      : "Não deflexionar. Atacar a causa-raiz do processo e direcionar para especialista."}
                </p>
              </div>
              <div className="text-[12.5px] text-ink-2">
                Economia potencial a 50% de deflexão líquida:{" "}
                <span className="num font-semibold text-ink">{brl(intentMonthlyCost(sel) * 0.5 * 0.86 * 12, { compact: true })}/ano</span>
                <div className="mt-0.5 font-mono text-[10.5px] text-ink-3">custo/mês × 50% × (1 − 14% spillover) × 12</div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-[13px] text-ink-2">
              <p>Clique numa bolha para ver economia potencial, propensão e próxima ação recomendada.</p>
              <div className="rounded-xl border border-dashed border-line-strong p-4">
                <div className="eyebrow mb-2">Leitura rápida</div>
                <ul className="space-y-1.5">
                  <li>
                    <span className="text-ink">{automatable.length} intenções</span> com propensão 4–5 concentram{" "}
                    <span className="num text-ink">{brl(automatableCost, { compact: true })}/mês</span>.
                  </li>
                  <li>
                    <span className="text-ink">Contestação de negativa</span> e <span className="text-ink">Portabilidade</span> têm saída ≤ 2,1: não deflexionar, redesenhar.
                  </li>
                </ul>
              </div>
            </div>
          )}
        </Panel>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1.3fr_1fr]">
        <Panel
          eyebrow="Empatia do agente vs. processo quebrado"
          title="Quando a culpa não é do atendente"
          actions={
            <Segmented
              label="Linha de negócio"
              value={lob}
              onChange={setLob}
              options={[
                { value: "all", label: "Todas" },
                { value: "Auto", label: "Auto" },
                { value: "Saúde", label: "Saúde" },
                { value: "Residencial", label: "Resid." },
              ]}
            />
          }
        >
          <div className="mb-2 flex flex-wrap items-center gap-3">
            {(Object.keys(LOB_COLOR) as CallPoint["lob"][]).map((k) => (
              <LegendItem key={k} color={LOB_COLOR[k]} label={k} />
            ))}
            <LegendItem color="" label="Empatia ≥ 4,4 e saída ≤ 2,1" shape="hatch" />
          </div>
          <EmpathyScatter points={CALL_POINTS} lobFilter={lob} />
        </Panel>

        <Panel eyebrow="Causa-raiz" title="Processo quebrado por dono">
          <div className="mb-4 flex items-baseline gap-2">
            <span className="num text-[32px] font-semibold tracking-tight text-ink">{pct(broken.share)}</span>
            <span className="text-[12px] text-ink-2">
              das chamadas na amostra ({num(broken.n)} de {num(broken.total)})
            </span>
          </div>
          <ul className="space-y-3">
            {ROOT_CAUSES.map((r) => (
              <li key={r.name}>
                <div className="mb-1 flex items-baseline justify-between gap-3 text-[12.5px]">
                  <span className="text-ink">{r.name}</span>
                  <span className="num font-medium text-ink">{pct(r.share, 0)}</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/[0.04]">
                  <div className="h-1.5 rounded-full bg-serious/80" style={{ width: `${r.share * 100 * 2.6}%` }} />
                </div>
                <div className="mt-0.5 text-[11px] text-ink-3">Dono: {r.owner}</div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1.3fr_1fr]">
        <Panel
          eyebrow="Sinistros · motivo L1/L2 × desfecho"
          title="Pago vs. Negado: onde nasce o risco de Procon"
          actions={
            <div className="flex gap-3">
              <LegendItem color={SERIES.s1} label="Pagos" />
              <LegendItem color={SERIES.s2} label="Negados" />
            </div>
          }
        >
          <ClaimsDiverging rows={CLAIM_REASONS} />
          <div className="mt-4 flex flex-wrap gap-2">
            {CLAIM_REASONS.filter((r) => r.proconRisk >= 0.55).map((r) => (
              <StatusPill key={r.l2} tone="critical">
                Procon {pct(r.proconRisk, 0)} · {r.l2}
              </StatusPill>
            ))}
          </div>
        </Panel>

        <div className="flex flex-col gap-5">
          <Panel eyebrow="Falha de venda em canal parceiro" title="Taxa de negativa por canal">
            <table className="w-full text-[12.5px]">
              <thead className="text-left text-ink-3">
                <tr>
                  <th className="pb-2 font-medium">Canal</th>
                  <th className="pb-2 text-right font-medium">Negativa</th>
                  <th className="pb-2 text-right font-medium">Mis-selling</th>
                  <th className="pb-2 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="num">
                {CHANNEL_DENIALS.map((c) => (
                  <tr key={c.channel} className="border-t border-line">
                    <td className="py-2 text-ink">
                      {c.channel}
                      <div className="text-[10.5px] text-ink-3">{num(c.policies)} apólices</div>
                    </td>
                    <td className="py-2 text-right">{pct(c.denialRate, 0)}</td>
                    <td className="py-2 text-right">{pct(c.misSelling, 0)}</td>
                    <td className="py-2 text-right">
                      <StatusPill tone={c.misSelling >= 0.2 ? "critical" : c.misSelling >= 0.1 ? "warning" : "good"} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          <Panel eyebrow="SLA de oficinas e TPAs" title="Parceiros fora do contrato">
            <ul className="space-y-2.5">
              {PARTNER_SLA.map((p) => {
                const late = p.actual > p.sla;
                return (
                  <li key={p.partner} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-black/15 px-3 py-2">
                    <div>
                      <div className="text-[12.5px] text-ink">{p.partner}</div>
                      <div className="text-[11px] text-ink-3">
                        {p.metric}: <span className="num text-ink-2">{d1(p.actual)}</span> vs. SLA <span className="num">{p.sla}</span> {p.unit}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <StatusPill tone={late ? "serious" : "good"}>{late ? "Fora do SLA" : "No SLA"}</StatusPill>
                      {late && <Chip>{num(p.affected)} sinistros</Chip>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
