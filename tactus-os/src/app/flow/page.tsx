"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Bot, Check, Clock3, Code2, GitBranch, KeyRound, MessageSquareText, Play, Send, ShieldCheck, UserRound, Zap } from "lucide-react";
import { ACTIONS, INTENTS, RULES, STUDIO_FLOWS, type ActionItem, type ActionStatus, type StudioFlow } from "@/lib/data";
import { brl, cx, d1, num } from "@/lib/format";
import { Chip, PageHeader, Panel, Segmented, StatusPill } from "@/components/ui/primitives";

const STATUS_META: Record<ActionStatus, { tone: "good" | "warning" | "serious" | "neutral"; label: string }> = {
  delivered: { tone: "good", label: "Entregue" },
  queued: { tone: "neutral", label: "Na fila" },
  retrying: { tone: "serious", label: "Retry" },
  approval: { tone: "warning", label: "Aprovação" },
};

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16).padStart(8, "0");
}

function endpoint(a: ActionItem) {
  switch (a.target) {
    case "Salesforce":
      return "POST https://atlantico.my.salesforce.com/services/data/v61.0/sobjects/Case";
    case "HubSpot":
      return "POST https://api.hubapi.com/crm/v3/objects/tickets";
    case "WhatsApp Business":
      return "POST https://graph.facebook.com/v21.0/{phone_number_id}/messages";
    default:
      return "POST https://atlantico.atlassian.net/rest/api/3/issue";
  }
}

function payload(a: ActionItem) {
  return JSON.stringify(
    {
      event: "tactus.action.dispatched",
      action_id: a.id,
      rule_id: a.rule.split(" ")[0],
      action: a.action,
      source: { call_id: a.callId, module: "TACTUS Flow" },
      customer: { ref: a.customer, cltv_tier: a.tier, cltv_brl: a.cltv },
      signals: { exit_sentiment: a.exitSentiment, empathy_agent: 4.6, recall_72h: true },
      sla: { minutes: a.slaMinutes, due_at: "2026-12-04T18:02:11-03:00" },
      evidence_url: `https://app.tactus.com.br/forensic/${a.callId}?t=141`,
      pii: "redacted_at_edge",
    },
    null,
    2,
  );
}

const KIND_ICON = { trigger: Zap, auth: KeyRound, api: Code2, decision: GitBranch, message: MessageSquareText, handoff: UserRound } as const;

function FlowInner() {
  const params = useSearchParams();
  const [ruleFilter, setRuleFilter] = useState<string | null>(params.get("rule"));
  const [actions, setActions] = useState<ActionItem[]>(ACTIONS);
  const [selectedId, setSelectedId] = useState<string>(ACTIONS[0].id);
  const [tab, setTab] = useState<"payload" | "response">("payload");
  const [studioIntent, setStudioIntent] = useState<string>(STUDIO_FLOWS[0].intentId);
  const [studioView, setStudioView] = useState<"flow" | "spec">("flow");

  const visible = actions.filter((a) => !ruleFilter || a.rule.startsWith(ruleFilter));
  const selected = actions.find((a) => a.id === selectedId) ?? actions[0];
  const flow: StudioFlow = STUDIO_FLOWS.find((f) => f.intentId === studioIntent) ?? STUDIO_FLOWS[0];
  const flowIntent = INTENTS.find((i) => i.id === flow.intentId)!;

  // progressão de status das ações simuladas
  useEffect(() => {
    const t = setInterval(() => {
      setActions((prev) =>
        prev.map((a) => {
          if (!a.id.startsWith("SIM-")) return a;
          if (a.status === "queued") return { ...a, status: "delivered", httpCode: 201 };
          return a;
        }),
      );
    }, 1800);
    return () => clearInterval(t);
  }, []);

  const counts = useMemo(() => {
    const c = { delivered: 0, queued: 0, retrying: 0, approval: 0 } as Record<ActionStatus, number>;
    actions.forEach((a) => c[a.status]++);
    return c;
  }, [actions]);

  function simulate() {
    const n = actions.filter((a) => a.id.startsWith("SIM-")).length + 1;
    const now = new Date();
    const item: ActionItem = {
      id: `SIM-${String(n).padStart(3, "0")}`,
      rule: "R-01 VIP em risco",
      action: "Abrir caso VIP Save Desk (SLA 4h)",
      customer: `Cliente •••${String(1000 + Math.floor(Math.random() * 8999))}`,
      tier: "A",
      cltv: 58_000 + Math.round(Math.random() * 40_000),
      exitSentiment: 1.4 + Math.round(Math.random() * 6) / 10,
      target: "Salesforce",
      status: "queued",
      slaMinutes: 240,
      callId: "CALL-88213",
      createdAt: now.toLocaleTimeString("pt-BR"),
    };
    setActions((p) => [item, ...p]);
    setSelectedId(item.id);
  }

  return (
    <>
      <PageHeader
        eyebrow="TACTUS Flow™ · Orquestrador de ações"
        title="Do insight à ação em segundos, com trilha de auditoria"
        subtitle="Regras de política sobre sinais de voz + CLTV disparam webhooks REST para Salesforce, HubSpot, Jira e WhatsApp Business. Cada disparo é assinado (HMAC-SHA256) e idempotente."
        right={
          <button onClick={simulate} className="flex items-center gap-2 rounded-xl bg-emerald px-4 py-2 text-[13px] font-medium text-white shadow-lg shadow-emerald/30 hover:bg-emerald/90">
            <Play size={14} /> Simular disparo R-01
          </button>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {(Object.keys(counts) as ActionStatus[]).map((s) => (
          <div key={s} className="panel flex items-center justify-between p-4">
            <div>
              <div className="text-[11.5px] text-ink-2">{STATUS_META[s].label}</div>
              <div className="num mt-1 text-2xl font-semibold text-ink">{counts[s]}</div>
            </div>
            <StatusPill tone={STATUS_META[s].tone}>{STATUS_META[s].label}</StatusPill>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.45fr_1fr]">
        <Panel
          eyebrow="Fila de execução"
          title="Ações disparadas hoje"
          bodyClass="px-0"
          actions={
            ruleFilter && (
              <button onClick={() => setRuleFilter(null)} className="rounded-lg border border-line px-2 py-1 text-[11.5px] text-ink-2 hover:text-ink">
                Filtro {ruleFilter} ✕
              </button>
            )
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead className="text-left text-ink-3">
                <tr>
                  {["Ação", "Cliente", "Destino", "SLA", "Status"].map((h) => (
                    <th key={h} className="px-5 pb-2 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((a) => (
                  <tr
                    key={a.id}
                    onClick={() => setSelectedId(a.id)}
                    className={cx("cursor-pointer border-t border-line transition-colors", a.id === selected.id ? "bg-emerald-bright/[0.06]" : "hover:bg-white/[0.03]")}
                  >
                    <td className="px-5 py-2.5">
                      <div className="font-medium text-ink">{a.action}</div>
                      <div className="font-mono text-[10.5px] text-ink-3">
                        {a.id} · {a.rule} · {a.createdAt}
                      </div>
                    </td>
                    <td className="px-5 py-2.5">
                      <div className="text-ink">{a.customer}</div>
                      <div className="text-[11px] text-ink-3">
                        Tier {a.tier} · {brl(a.cltv, { compact: true })} · saída {d1(a.exitSentiment)}
                      </div>
                    </td>
                    <td className="px-5 py-2.5 text-ink-2">{a.target}</td>
                    <td className="num px-5 py-2.5 text-ink-2">{a.slaMinutes === 0 ? "imediato" : a.slaMinutes >= 1440 ? `${a.slaMinutes / 1440} d` : `${Math.floor(a.slaMinutes / 60)}h${String(a.slaMinutes % 60).padStart(2, "0")}`}</td>
                    <td className="px-5 py-2.5">
                      <StatusPill tone={STATUS_META[a.status].tone}>
                        {STATUS_META[a.status].label}
                        {a.httpCode ? ` ${a.httpCode}` : ""}
                      </StatusPill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel
          eyebrow="Webhook REST"
          title={selected.id}
          actions={<Segmented label="Conteúdo" value={tab} onChange={setTab} options={[{ value: "payload", label: "Request" }, { value: "response", label: "Response" }]} />}
        >
          <div className="mb-3 rounded-lg border border-line bg-black/30 px-3 py-2 font-mono text-[11px] text-ink-2">{endpoint(selected)}</div>
          <div className="mb-3 grid grid-cols-1 gap-1 font-mono text-[10.5px] text-ink-3">
            <div>
              X-Tactus-Signature: <span className="text-ink-2">sha256={hash(selected.id + "sig")}{hash(selected.callId)}…</span>
            </div>
            <div>
              Idempotency-Key: <span className="text-ink-2">{selected.id.toLowerCase()}-{hash(selected.id)}</span>
            </div>
          </div>
          <pre className="max-h-[560px] overflow-auto rounded-xl border border-line bg-[#070d1b] p-3 font-mono text-[11px] leading-relaxed text-[#b7c4d8]">
            {tab === "payload"
              ? payload(selected)
              : selected.status === "delivered"
                ? JSON.stringify({ status: selected.httpCode, id: `5003k00001${hash(selected.id).toUpperCase()}`, success: true, latency_ms: 184 }, null, 2)
                : selected.status === "retrying"
                  ? JSON.stringify({ status: 429, error: "rate_limited", retry_policy: "exponential_backoff", next_attempt_in_s: 32, attempt: 2, max_attempts: 6 }, null, 2)
                  : selected.status === "approval"
                    ? JSON.stringify({ status: "pending_human_approval", reason: "R-02 exige aprovação da Ouvidoria (exposição > R$ 100 mil)", approver_group: "ouvidoria-n2" }, null, 2)
                    : JSON.stringify({ status: "queued", position: 1 }, null, 2)}
          </pre>
          <div className="mt-3 flex items-center gap-2 text-[11px] text-ink-3">
            <ShieldCheck size={13} className="text-good" /> Payload sem PII: identificadores tokenizados e evidência por link com controle de acesso.
          </div>
        </Panel>
      </div>

      <Panel className="mt-5" eyebrow="Motor de políticas" title="Regras ativas e valor gerado (30 dias)">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {RULES.map((r) => (
            <button
              key={r.id}
              onClick={() => setRuleFilter((f) => (f === r.id ? null : r.id))}
              className={cx(
                "rounded-xl border bg-black/15 p-4 text-left transition-colors",
                ruleFilter === r.id ? "border-emerald-bright/50 bg-emerald-bright/[0.05]" : "border-line hover:border-line-strong",
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] text-ink-3">{r.id}</span>
                <span className="num text-[11px] text-ink-3">{num(r.fired30d)} disparos</span>
              </div>
              <div className="mt-1 text-[14px] font-semibold text-ink">{r.name}</div>
              <div className="mt-2 rounded-lg bg-black/30 px-2.5 py-1.5 font-mono text-[11px] text-ink-2">
                <span className="text-s1">QUANDO</span> {r.when}
                <br />
                <span className="text-emerald-bright">ENTÃO</span> {r.then}
              </div>
              <div className="mt-2 text-[12.5px] font-medium text-emerald-bright">{r.value}</div>
            </button>
          ))}
        </div>
      </Panel>

      <Panel
        className="mt-5"
        eyebrow="Autonomous Deflection Studio"
        title="Fluxos e APIs sintetizados para intenções de score 4–5"
        actions={<Segmented label="Artefato" value={studioView} onChange={setStudioView} options={[{ value: "flow", label: "Fluxo conversacional" }, { value: "spec", label: "OpenAPI" }]} />}
      >
        <div className="mb-4 flex flex-wrap gap-2">
          {STUDIO_FLOWS.map((f) => {
            const i = INTENTS.find((x) => x.id === f.intentId)!;
            return (
              <button
                key={f.intentId}
                onClick={() => setStudioIntent(f.intentId)}
                className={cx(
                  "flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-[12.5px] transition-colors",
                  studioIntent === f.intentId ? "border-emerald-bright/50 bg-emerald-bright/[0.06] text-ink" : "border-line text-ink-2 hover:border-line-strong",
                )}
              >
                <Bot size={14} className="text-emerald-bright" />
                {i.name}
                <Chip>score {i.propensity}</Chip>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_280px]">
          {studioView === "flow" ? (
            <ol className="relative grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
              {flow.steps.map((s, idx) => {
                const Icon = KIND_ICON[s.kind];
                return (
                  <li key={idx} className="relative rounded-xl border border-line bg-gradient-to-b from-white/[0.03] to-transparent p-3.5">
                    <div className="flex items-center gap-2">
                      <span className="grid h-7 w-7 place-items-center rounded-lg bg-navy/70 ring-1 ring-white/10">
                        <Icon size={14} className="text-emerald-bright" />
                      </span>
                      <span className="font-mono text-[10.5px] uppercase tracking-wider text-ink-3">
                        {String(idx + 1).padStart(2, "0")} · {s.kind}
                      </span>
                      {idx < flow.steps.length - 1 && <ArrowRight size={13} className="ml-auto text-ink-3" />}
                    </div>
                    <div className="mt-2 text-[13px] font-medium text-ink">{s.title}</div>
                    <div className="mt-0.5 text-[11.5px] leading-snug text-ink-2">{s.detail}</div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <pre className="max-h-[380px] overflow-auto rounded-xl border border-line bg-[#070d1b] p-4 font-mono text-[11px] leading-relaxed text-[#b7c4d8]">{flow.openapi}</pre>
          )}
          <div className="space-y-3 rounded-xl border border-line bg-black/20 p-4">
            <div className="eyebrow">Impacto estimado</div>
            <div>
              <div className="text-[11.5px] text-ink-3">Volume elegível / mês</div>
              <div className="num text-lg font-semibold text-ink">{num(flowIntent.volume)}</div>
            </div>
            <div>
              <div className="text-[11.5px] text-ink-3">Economia líquida a 55% de contenção</div>
              <div className="num text-lg font-semibold text-emerald-bright">
                {brl(flowIntent.volume * flowIntent.aht * 0.55 * (2.35 * 0.86 - 0.38) * 12, { compact: true })}/ano
              </div>
              <div className="font-mono text-[10px] text-ink-3">vol × AHT × 55% × (R$2,35 × 0,86 − R$0,38) × 12</div>
            </div>
            <div className="flex flex-col gap-2 pt-1">
              <button className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald px-3 py-2 text-[12.5px] font-medium text-white hover:bg-emerald/90">
                <Send size={13} /> Exportar para Studio do cliente
              </button>
              <div className="flex items-center gap-1.5 text-[11px] text-ink-3">
                <Clock3 size={12} /> Gerado a partir de 2.140 chamadas reais
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-ink-3">
                <Check size={12} className="text-good" /> Fallback humano e guarda de sentimento incluídos
              </div>
            </div>
          </div>
        </div>
      </Panel>
    </>
  );
}

export default function FlowPage() {
  return (
    <Suspense>
      <FlowInner />
    </Suspense>
  );
}
