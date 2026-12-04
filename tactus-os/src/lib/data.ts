/**
 * Dados de demonstração determinísticos (seeded) do tenant fictício "Seguradora Atlântico".
 * Nenhum dado real. Em produção, estes objetos são servidos pela API (FastAPI) do TACTUS OS.
 */

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function walk(seed: number, n: number, start: number, drift: number, vol: number): number[] {
  const r = rng(seed);
  const out: number[] = [];
  let v = start;
  for (let i = 0; i < n; i++) {
    v += drift + (r() - 0.5) * vol;
    out.push(v);
  }
  return out;
}

export const TENANT = {
  name: "Seguradora Atlântico",
  segment: "Seguradora Média · Auto / Saúde / Residencial",
  region: "sa-east-1",
  period: "Últimos 90 dias",
  callsAnalyzed: 312_480,
  minutesMonthly: 1_840_000,
  coverage: 1,
};

/* ─────────────────────────── Cockpit BAU ─────────────────────────── */

export type Tone = "good" | "warning" | "serious" | "critical" | "neutral";

export interface Kpi {
  key: string;
  label: string;
  value: string;
  unit?: string;
  delta: string;
  deltaTone: Tone;
  hint: string;
  spark: number[];
}

export const KPIS: Kpi[] = [
  {
    key: "inps",
    label: "iNPS calibrado por IA",
    value: "38,4",
    delta: "+4,1 pp vs. tri anterior",
    deltaTone: "good",
    hint: "r = 0,87 vs. survey (n = 1.214) · 100% das chamadas",
    spark: walk(11, 26, 31, 0.28, 2.4),
  },
  {
    key: "ndv",
    label: "Net Deflection Value",
    value: "R$ 6,52 mi",
    unit: "/ano",
    delta: "líquido de spillover 72h e custo digital",
    deltaTone: "neutral",
    hint: "Bruto R$ 9,34 mi − spillover R$ 1,31 mi − digital R$ 1,51 mi",
    spark: walk(12, 26, 380, 6.5, 30),
  },
  {
    key: "recall",
    label: "Rechamada em 72h",
    value: "18,7%",
    delta: "−2,3 pp em 90 dias",
    deltaTone: "good",
    hint: "Clientes crônicos (≥ 3 contatos / 90d): 7.942",
    spark: walk(13, 26, 22, -0.12, 0.9),
  },
  {
    key: "broken",
    label: "Processo quebrado",
    value: "11,4%",
    delta: "+1,6 pp · ERP de cobrança",
    deltaTone: "serious",
    hint: "Empatia ≥ 4,4 e sentimento de saída ≤ 2,1",
    spark: walk(14, 26, 9, 0.08, 0.7),
  },
  {
    key: "vip",
    label: "CLTV VIP em risco",
    value: "R$ 9,59 mi",
    delta: "214 clientes · SLA Save Desk 4h",
    deltaTone: "warning",
    hint: "Tier A/B com sentimento de saída ≤ 2,1",
    spark: walk(15, 26, 7.2, 0.09, 0.6),
  },
  {
    key: "procon",
    label: "Risco Procon / judicial",
    value: "63",
    unit: "casos",
    delta: "+18 vs. mês anterior",
    deltaTone: "critical",
    hint: "Menção a Procon, advogado, Reclame Aqui ou ANS/SUSEP",
    spark: walk(16, 26, 38, 0.9, 6),
  },
];

/** iNPS semanal (IA, 100% das chamadas) vs. NPS de survey (amostral, mensal). */
export const INPS_WEEKLY = (() => {
  const raw = walk(21, 26, 30.5, 0.31, 2.2);
  const shift = 38.4 - raw[raw.length - 1]; // última semana = KPI do Cockpit
  const ai = raw.map((v) => v + shift);
  const r = rng(22);
  const start = new Date(2026, 5, 8);
  return ai.map((v, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i * 7);
    const survey = i % 4 === 3 ? v + (r() - 0.5) * 7 - 1.5 : null;
    return {
      label: d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", ""),
      ai: Math.round(v * 10) / 10,
      survey: survey === null ? null : Math.round(survey * 10) / 10,
    };
  });
})();

export const ALERTS: { tone: Tone; title: string; detail: string; module: string; ago: string }[] = [
  { tone: "critical", title: "Pico de menções a Procon em Sinistro Auto", detail: "Negativas por \"terceiro sem B.O.\" — 27 chamadas em 48h, 81% via Bancassurance Banco Horizonte", module: "Pulse", ago: "há 12 min" },
  { tone: "serious", title: "Processo quebrado: débito duplicado no ERP", detail: "Empatia média 4,6 / saída 1,7 em 1.384 chamadas — causa-raiz na régua de cobrança", module: "Pulse", ago: "há 38 min" },
  { tone: "warning", title: "Oficina Rede Sul fora do SLA de orçamento", detail: "Mediana 9,2 dias vs. SLA 5 dias · 212 sinistros afetados", module: "Flow", ago: "há 1 h" },
  { tone: "good", title: "Deflexão \"2ª via de boleto\" acima da meta", detail: "Deflexão líquida 61% · spillover 72h caiu para 9,8%", module: "Twin", ago: "há 3 h" },
];

/* ─────────────────────────── Pulse ─────────────────────────── */

export interface Intent {
  id: string;
  name: string;
  lob: "Auto" | "Saúde" | "Residencial" | "Banco";
  volume: number; // chamadas / mês
  complexity: number; // 1–5
  propensity: 1 | 2 | 3 | 4 | 5; // propensão de deflexão
  aht: number; // minutos
  exitSentiment: number; // 1–5
}

export const INTENTS: Intent[] = [
  { id: "boleto", name: "2ª via de boleto", lob: "Auto", volume: 48_200, complexity: 1.2, propensity: 5, aht: 3.8, exitSentiment: 3.9 },
  { id: "carteirinha", name: "Carteirinha / ID digital", lob: "Saúde", volume: 19_400, complexity: 1.1, propensity: 5, aht: 3.1, exitSentiment: 4.1 },
  { id: "cadastro", name: "Atualização cadastral", lob: "Banco", volume: 25_100, complexity: 1.5, propensity: 5, aht: 4.4, exitSentiment: 3.8 },
  { id: "status-sinistro", name: "Status do sinistro", lob: "Auto", volume: 36_300, complexity: 2.1, propensity: 4, aht: 5.9, exitSentiment: 2.6 },
  { id: "oficina", name: "Agendamento de oficina", lob: "Auto", volume: 18_100, complexity: 2.2, propensity: 4, aht: 6.4, exitSentiment: 2.9 },
  { id: "guincho", name: "Assistência 24h / guincho", lob: "Auto", volume: 29_000, complexity: 2.6, propensity: 3, aht: 7.1, exitSentiment: 3.2 },
  { id: "endosso", name: "Endosso / troca de veículo", lob: "Auto", volume: 14_300, complexity: 3.0, propensity: 3, aht: 8.2, exitSentiment: 3.4 },
  { id: "reembolso", name: "Reembolso de consulta", lob: "Saúde", volume: 21_200, complexity: 3.2, propensity: 3, aht: 8.8, exitSentiment: 2.4 },
  { id: "cobertura", name: "Dúvida de cobertura", lob: "Residencial", volume: 8_200, complexity: 2.8, propensity: 3, aht: 7.4, exitSentiment: 3.3 },
  { id: "cobranca", name: "Cobrança indevida / débito duplo", lob: "Banco", volume: 11_300, complexity: 3.5, propensity: 2, aht: 11.2, exitSentiment: 1.8 },
  { id: "cancelamento", name: "Cancelamento de apólice", lob: "Auto", volume: 12_100, complexity: 3.8, propensity: 2, aht: 10.6, exitSentiment: 2.2 },
  { id: "autorizacao", name: "Autorização de procedimento", lob: "Saúde", volume: 16_200, complexity: 4.0, propensity: 2, aht: 12.4, exitSentiment: 2.3 },
  { id: "negativa", name: "Contestação de negativa", lob: "Auto", volume: 9_200, complexity: 4.6, propensity: 1, aht: 14.8, exitSentiment: 1.6 },
  { id: "portabilidade", name: "Portabilidade consignado", lob: "Banco", volume: 7_500, complexity: 4.3, propensity: 1, aht: 13.1, exitSentiment: 2.1 },
];

export const COST_PER_MINUTE = 2.35;
export const intentMonthlyCost = (i: Intent) => i.volume * i.aht * COST_PER_MINUTE;

/** Chamadas individuais: empatia do agente (CH0) × sentimento de saída do cliente (CH1). */
export interface CallPoint {
  id: string;
  lob: "Auto" | "Saúde" | "Residencial";
  empathy: number;
  exit: number;
  rootCause?: string;
}

export const ROOT_CAUSES = [
  { name: "ERP de cobrança — débito duplicado", share: 0.31, owner: "TI Financeiro" },
  { name: "Oficina parceira fora do SLA", share: 0.24, owner: "Sinistros / Rede" },
  { name: "Regulação TPA com atraso", share: 0.18, owner: "Operações Saúde" },
  { name: "Venda Bancassurance sem explicar cobertura", share: 0.15, owner: "Canais Parceiros" },
  { name: "Outros", share: 0.12, owner: "—" },
];

export const CALL_POINTS: CallPoint[] = (() => {
  const r = rng(31);
  const lobs: CallPoint["lob"][] = ["Auto", "Saúde", "Residencial"];
  const pts: CallPoint[] = [];
  const clamp = (v: number) => Math.max(1, Math.min(5, v));
  for (let i = 0; i < 240; i++) {
    const lob = lobs[Math.floor(r() * 3)];
    const empathy = clamp(2 + r() * 3 + (r() - 0.5) * 0.4);
    // sentimento acompanha empatia, com ruído
    const exit = clamp(empathy * 0.72 + 0.6 + (r() - 0.5) * 1.6);
    pts.push({ id: `c${i}`, lob, empathy, exit });
  }
  // cluster de processo quebrado (empatia alta, saída baixa)
  for (let i = 0; i < 31; i++) {
    const rc = r();
    const rootCause =
      rc < 0.31 ? ROOT_CAUSES[0].name : rc < 0.55 ? ROOT_CAUSES[1].name : rc < 0.73 ? ROOT_CAUSES[2].name : rc < 0.88 ? ROOT_CAUSES[3].name : ROOT_CAUSES[4].name;
    pts.push({
      id: `b${i}`,
      lob: lobs[Math.floor(r() * 3)],
      empathy: 4.42 + r() * 0.55,
      exit: 1.05 + r() * 1.0,
      rootCause,
    });
  }
  return pts;
})();

export interface ClaimReason {
  l1: string;
  l2: string;
  paid: number;
  denied: number;
  proconRisk: number; // 0–1
  topChannel: string;
}

export const CLAIM_REASONS: ClaimReason[] = [
  { l1: "Colisão", l2: "Terceiro sem B.O.", paid: 412, denied: 538, proconRisk: 0.71, topChannel: "Bancassurance Horizonte" },
  { l1: "Roubo / Furto", l2: "Rastreador inativo", paid: 188, denied: 301, proconRisk: 0.64, topChannel: "Bancassurance Horizonte" },
  { l1: "Saúde", l2: "Carência não informada", paid: 520, denied: 392, proconRisk: 0.58, topChannel: "Corretor varejo" },
  { l1: "Vidros", l2: "Franquia não explicada", paid: 1_240, denied: 286, proconRisk: 0.29, topChannel: "Digital direto" },
  { l1: "Residencial", l2: "Danos elétricos", paid: 690, denied: 214, proconRisk: 0.33, topChannel: "Corretor varejo" },
  { l1: "Assistência", l2: "Fora do raio de cobertura", paid: 1_980, denied: 176, proconRisk: 0.18, topChannel: "Digital direto" },
  { l1: "Colisão", l2: "Perda total", paid: 860, denied: 92, proconRisk: 0.22, topChannel: "Corretor varejo" },
];

export const CHANNEL_DENIALS = [
  { channel: "Bancassurance Horizonte", denialRate: 0.38, misSelling: 0.27, policies: 41_200 },
  { channel: "Bancassurance Pampa", denialRate: 0.24, misSelling: 0.14, policies: 18_900 },
  { channel: "Corretor varejo", denialRate: 0.16, misSelling: 0.07, policies: 66_300 },
  { channel: "MGA parceira", denialRate: 0.19, misSelling: 0.09, policies: 12_400 },
  { channel: "Digital direto", denialRate: 0.11, misSelling: 0.03, policies: 29_800 },
];

export const PARTNER_SLA = [
  { partner: "Oficina Rede Sul", metric: "Orçamento", sla: 5, actual: 9.2, unit: "dias", affected: 212 },
  { partner: "TPA MedReg", metric: "Regulação", sla: 3, actual: 4.6, unit: "dias", affected: 148 },
  { partner: "Guincho Expresso", metric: "Chegada", sla: 60, actual: 54, unit: "min", affected: 0 },
  { partner: "Oficina Centro-Oeste", metric: "Reparo", sla: 15, actual: 17.8, unit: "dias", affected: 96 },
];

/* ─────────────────────────── Flow ─────────────────────────── */

export type ActionStatus = "delivered" | "queued" | "retrying" | "approval";

export interface ActionItem {
  id: string;
  rule: string;
  action: string;
  customer: string;
  tier: "A" | "B" | "C" | "D";
  cltv: number;
  exitSentiment: number;
  target: "Salesforce" | "HubSpot" | "WhatsApp Business" | "Jira Service";
  status: ActionStatus;
  httpCode?: number;
  slaMinutes: number;
  callId: string;
  createdAt: string;
}

export const ACTIONS: ActionItem[] = [
  { id: "ACT-24817", rule: "R-01 VIP em risco", action: "Abrir caso VIP Save Desk (SLA 4h)", customer: "Cliente •••4821", tier: "A", cltv: 86_400, exitSentiment: 1.6, target: "Salesforce", status: "delivered", httpCode: 201, slaMinutes: 212, callId: "CALL-88213", createdAt: "14:02:11" },
  { id: "ACT-24816", rule: "R-03 Pico de confiança", action: "Oferta cross-sell Residencial", customer: "Cliente •••1190", tier: "B", cltv: 41_900, exitSentiment: 4.7, target: "WhatsApp Business", status: "delivered", httpCode: 200, slaMinutes: 1_440, callId: "CALL-88207", createdAt: "14:01:48" },
  { id: "ACT-24815", rule: "R-04 Proteção de margem", action: "Bloquear desconto de retenção", customer: "Cliente •••7734", tier: "D", cltv: 2_100, exitSentiment: 1.9, target: "Salesforce", status: "delivered", httpCode: 200, slaMinutes: 0, callId: "CALL-88199", createdAt: "13:59:30" },
  { id: "ACT-24814", rule: "R-05 SLA de parceiro", action: "Notificar Oficina Rede Sul (multa contratual)", customer: "Sinistro •••0912", tier: "B", cltv: 38_700, exitSentiment: 2.0, target: "Jira Service", status: "retrying", httpCode: 429, slaMinutes: 2_880, callId: "CALL-88195", createdAt: "13:58:02" },
  { id: "ACT-24813", rule: "R-02 Risco Procon", action: "Escalar para Ouvidoria + jurídico preventivo", customer: "Cliente •••5521", tier: "A", cltv: 112_300, exitSentiment: 1.2, target: "Salesforce", status: "approval", slaMinutes: 120, callId: "CALL-88188", createdAt: "13:55:47" },
  { id: "ACT-24812", rule: "R-01 VIP em risco", action: "Abrir caso VIP Save Desk (SLA 4h)", customer: "Cliente •••3307", tier: "A", cltv: 74_800, exitSentiment: 1.8, target: "HubSpot", status: "queued", slaMinutes: 238, callId: "CALL-88181", createdAt: "13:54:10" },
  { id: "ACT-24811", rule: "R-06 Mis-selling canal", action: "Abrir não-conformidade p/ Bancassurance", customer: "Apólice •••6610", tier: "C", cltv: 9_400, exitSentiment: 1.7, target: "Jira Service", status: "delivered", httpCode: 201, slaMinutes: 4_320, callId: "CALL-88176", createdAt: "13:51:33" },
  { id: "ACT-24810", rule: "R-03 Pico de confiança", action: "Oferta upgrade Auto → Auto + Vidros", customer: "Cliente •••2045", tier: "B", cltv: 33_100, exitSentiment: 4.5, target: "WhatsApp Business", status: "delivered", httpCode: 200, slaMinutes: 1_440, callId: "CALL-88170", createdAt: "13:49:05" },
];

export const RULES = [
  { id: "R-01", name: "VIP em risco", when: "tier ∈ {A,B} ∧ exit_sentiment ≤ 2,1", then: "Caso VIP Save Desk · SLA 4h", fired30d: 642, value: "R$ 2,81 mi retidos" },
  { id: "R-02", name: "Risco Procon", when: "menção(Procon|advogado|ANS|SUSEP) ∧ tensão_acústica ≥ 0,7", then: "Ouvidoria + jurídico preventivo", fired30d: 63, value: "R$ 1,10 mi exposição evitada" },
  { id: "R-03", name: "Pico de confiança", when: "exit_sentiment ≥ 4,5 ∧ propensão_compra ≥ 0,6", then: "Cross-sell via WhatsApp em até 24h", fired30d: 1_918, value: "R$ 0,74 mi prêmio novo" },
  { id: "R-04", name: "Proteção de margem", when: "tier = D ∧ intenção = cancelamento", then: "Bloquear desconto de retenção", fired30d: 2_204, value: "R$ 0,52 mi desconto evitado" },
  { id: "R-05", name: "SLA de parceiro", when: "sinistro.oficina.atraso > SLA contratual", then: "Notificação + cobrança de multa", fired30d: 456, value: "R$ 0,31 mi em multas" },
  { id: "R-06", name: "Mis-selling de canal", when: "negado ∧ motivo ∈ cobertura_não_explicada", then: "Não-conformidade ao canal vendedor", fired30d: 211, value: "R$ 0,48 mi chargeback comissão" },
];

export interface StudioFlow {
  intentId: string;
  steps: { kind: "trigger" | "auth" | "api" | "message" | "decision" | "handoff"; title: string; detail: string }[];
  openapi: string;
}

export const STUDIO_FLOWS: StudioFlow[] = [
  {
    intentId: "boleto",
    steps: [
      { kind: "trigger", title: "Intenção detectada", detail: "\"segunda via\", \"boleto\", \"código de barras\" · confiança ≥ 0,92" },
      { kind: "auth", title: "Autenticação leve", detail: "Últimos 4 dígitos do CPF + data de nascimento (OTP WhatsApp)" },
      { kind: "api", title: "GET /policies/{id}/invoices?status=open", detail: "Core de apólices · timeout 2s · cache 5 min" },
      { kind: "decision", title: "Fatura vencida > 30 dias?", detail: "Sim → regra de reativação; Não → envio direto" },
      { kind: "message", title: "Enviar PIX copia-e-cola + PDF", detail: "Template HSM aprovado: invoice_copy_v3" },
      { kind: "handoff", title: "Fallback humano", detail: "Se 2 falhas ou sentimento ≤ 2,0 → fila Cobrança N1 com contexto" },
    ],
    openapi: `openapi: 3.1.0
info:
  title: TACTUS Deflection — 2a via de boleto
  version: 1.0.0
paths:
  /policies/{policyId}/invoices:
    get:
      operationId: listOpenInvoices
      parameters:
        - in: path
          name: policyId
          required: true
          schema: { type: string }
        - in: query
          name: status
          schema: { type: string, enum: [open, overdue] }
      responses:
        "200":
          description: Faturas em aberto
          content:
            application/json:
              schema:
                type: array
                items:
                  type: object
                  properties:
                    invoiceId: { type: string }
                    dueDate:   { type: string, format: date }
                    amount:    { type: number }
                    pixCopyPaste: { type: string }
                    pdfUrl:    { type: string, format: uri }`,
  },
  {
    intentId: "status-sinistro",
    steps: [
      { kind: "trigger", title: "Intenção detectada", detail: "\"andamento do sinistro\", \"meu carro\", \"oficina\" · confiança ≥ 0,88" },
      { kind: "auth", title: "Autenticação", detail: "Placa + CPF parcial · OTP" },
      { kind: "api", title: "GET /claims/{id}/timeline", detail: "Sistema de sinistros + status da oficina (TPA)" },
      { kind: "decision", title: "Etapa atrasada vs. SLA?", detail: "Sim → disparar R-05 (cobrança parceiro) e informar prazo revisado" },
      { kind: "message", title: "Linha do tempo visual", detail: "Mensagem interativa com etapa atual e próxima ação" },
      { kind: "handoff", title: "Fallback humano", detail: "Negativa ou tensão ≥ 0,7 → Especialista Sinistros N2" },
    ],
    openapi: `openapi: 3.1.0
info:
  title: TACTUS Deflection — Status do sinistro
  version: 1.0.0
paths:
  /claims/{claimId}/timeline:
    get:
      operationId: getClaimTimeline
      parameters:
        - in: path
          name: claimId
          required: true
          schema: { type: string }
      responses:
        "200":
          description: Linha do tempo do sinistro
          content:
            application/json:
              schema:
                type: object
                properties:
                  stage:      { type: string, enum: [aviso, vistoria, orcamento, reparo, entrega] }
                  slaDueAt:   { type: string, format: date-time }
                  isLate:     { type: boolean }
                  partnerId:  { type: string }`,
  },
  {
    intentId: "carteirinha",
    steps: [
      { kind: "trigger", title: "Intenção detectada", detail: "\"carteirinha\", \"número do plano\" · confiança ≥ 0,95" },
      { kind: "auth", title: "Autenticação", detail: "CPF parcial + OTP SMS" },
      { kind: "api", title: "GET /members/{id}/card", detail: "Cadastro de beneficiários" },
      { kind: "message", title: "Enviar carteirinha digital", detail: "Imagem + link Wallet · template member_card_v2" },
      { kind: "handoff", title: "Fallback humano", detail: "Beneficiário inativo → Relacionamento Saúde" },
    ],
    openapi: `openapi: 3.1.0
info:
  title: TACTUS Deflection — Carteirinha digital
  version: 1.0.0
paths:
  /members/{memberId}/card:
    get:
      operationId: getMemberCard
      parameters:
        - in: path
          name: memberId
          required: true
          schema: { type: string }
      responses:
        "200":
          description: Carteirinha digital
          content:
            application/json:
              schema:
                type: object
                properties:
                  cardNumber: { type: string }
                  plan:       { type: string }
                  walletUrl:  { type: string, format: uri }`,
  },
];

/* ─────────────────────────── Forensic ─────────────────────────── */

export interface Segment {
  t: number; // segundos
  ch: 0 | 1; // 0 = agente, 1 = cliente
  text: string;
  tension: number; // 0–1
  tag?: string;
}

export interface CallRecord {
  id: string;
  intent: string;
  lob: string;
  duration: number;
  outcome: string;
  empathy: number;
  exit: number;
  tier: string;
  flags: string[];
  segments: Segment[];
}

export const CALLS: CallRecord[] = [
  {
    id: "CALL-88213",
    intent: "Contestação de negativa",
    lob: "Auto",
    duration: 262,
    outcome: "Negado · VIP Save Desk acionado",
    empathy: 4.6,
    exit: 1.6,
    tier: "A",
    flags: ["Processo quebrado", "Risco Procon", "VIP"],
    segments: [
      { t: 3, ch: 0, text: "Seguradora Atlântico, boa tarde, meu nome é Paula. Com quem eu falo?", tension: 0.12 },
      { t: 9, ch: 1, text: "Oi Paula, é sobre o sinistro do meu carro. Meu CPF é [CPF REDIGIDO].", tension: 0.34 },
      { t: 21, ch: 0, text: "Obrigada. Localizei aqui, sinistro de colisão aberto no dia 12. Como posso ajudar?", tension: 0.18 },
      { t: 30, ch: 1, text: "Recebi uma carta dizendo que foi negado porque não tinha B.O. do terceiro. Ninguém me falou disso quando eu contratei no banco.", tension: 0.58, tag: "Mis-selling Bancassurance" },
      { t: 52, ch: 0, text: "Entendo completamente a sua frustração, e sinto muito por isso. Vou verificar exatamente o que consta na sua apólice.", tension: 0.22, tag: "Empatia alta" },
      { t: 78, ch: 1, text: "Eu pago esse seguro há seis anos. Já liguei três vezes essa semana.", tension: 0.71, tag: "Cliente crônico" },
      { t: 104, ch: 0, text: "O sistema exige o boletim do terceiro para liberar. Eu não consigo reverter por aqui, mas posso registrar uma reanálise.", tension: 0.4, tag: "Limitação de sistema" },
      { t: 141, ch: 1, text: "Se não resolverem vou no Procon e no Reclame Aqui. Já falei com um advogado.", tension: 0.92, tag: "Risco Procon" },
      { t: 166, ch: 0, text: "Compreendo. Vou encaminhar seu caso para a nossa equipe especial, que retorna em até 4 horas.", tension: 0.45, tag: "VIP Save Desk" },
      { t: 198, ch: 1, text: "Pode debitar no mesmo cartão [CARTÃO PCI REDIGIDO] se precisar de franquia, mas eu quero uma resposta hoje.", tension: 0.66 },
      { t: 231, ch: 0, text: "Anotado. Seu protocolo é 2026-1204-8813. Mais alguma coisa em que eu possa ajudar?", tension: 0.3 },
      { t: 246, ch: 1, text: "Não. Só quero que resolvam.", tension: 0.62 },
    ],
  },
  {
    id: "CALL-88207",
    intent: "Status do sinistro",
    lob: "Auto",
    duration: 78,
    outcome: "Resolvido · cross-sell enviado",
    empathy: 4.3,
    exit: 4.7,
    tier: "B",
    flags: ["Pico de confiança"],
    segments: [
      { t: 2, ch: 0, text: "Seguradora Atlântico, aqui é o Rafael. Em que posso ajudar?", tension: 0.1 },
      { t: 8, ch: 1, text: "Queria saber do meu carro que está na oficina.", tension: 0.2 },
      { t: 19, ch: 0, text: "Claro. O reparo foi concluído ontem e a entrega está agendada para amanhã às 10h.", tension: 0.08 },
      { t: 33, ch: 1, text: "Nossa, que ótimo! Foi bem mais rápido do que eu imaginava.", tension: 0.05, tag: "Sentimento positivo" },
      { t: 47, ch: 0, text: "Fico feliz! Aliás, vi que o senhor não tem cobertura residencial conosco. Posso enviar uma proposta pelo WhatsApp?", tension: 0.06, tag: "Cross-sell" },
      { t: 62, ch: 1, text: "Pode mandar sim, meu número é [TELEFONE REDIGIDO].", tension: 0.04 },
    ],
  },
  {
    id: "CALL-88199",
    intent: "Cobrança indevida / débito duplo",
    lob: "Banco",
    duration: 138,
    outcome: "Estorno manual · processo quebrado",
    empathy: 4.7,
    exit: 1.9,
    tier: "D",
    flags: ["Processo quebrado", "ERP cobrança"],
    segments: [
      { t: 4, ch: 0, text: "Banco Atlântico, Marcos falando. Como posso ajudar?", tension: 0.14 },
      { t: 11, ch: 1, text: "Fui cobrado duas vezes da parcela do consignado de novo.", tension: 0.55, tag: "Débito duplicado" },
      { t: 26, ch: 0, text: "Peço desculpas pelo transtorno. Estou vendo aqui as duas cobranças e já vou abrir o estorno.", tension: 0.2, tag: "Empatia alta" },
      { t: 58, ch: 1, text: "É a terceira vez esse ano. Eu quero cancelar tudo.", tension: 0.78, tag: "Intenção de cancelamento" },
      { t: 84, ch: 0, text: "Entendo. O estorno cai em até 5 dias úteis. Infelizmente o sistema de cobrança gera esse erro quando muda a data de crédito.", tension: 0.36, tag: "Causa-raiz: ERP" },
      { t: 120, ch: 1, text: "Isso não é problema meu.", tension: 0.81 },
    ],
  },
];

/** Forma de onda sintética por canal (amplitudes 0–1) e envelope de tensão acústica. */
export function waveform(call: CallRecord, bins = 220) {
  const r = rng(call.id.split("").reduce((a, c) => a + c.charCodeAt(0), 0));
  const ch0: number[] = [];
  const ch1: number[] = [];
  const tension: number[] = [];
  const segs = call.segments;
  for (let b = 0; b < bins; b++) {
    const t = (b / bins) * call.duration;
    let active: Segment | undefined;
    for (const s of segs) if (s.t <= t) active = s;
    const idx = active ? segs.indexOf(active) : -1;
    const next = idx >= 0 && idx < segs.length - 1 ? segs[idx + 1].t : call.duration;
    const speaking = active && t < next - 1.5;
    const base = active?.tension ?? 0.1;
    const env = speaking ? 0.35 + base * 0.6 : 0.04;
    const amp = env * (0.55 + r() * 0.45);
    if (active?.ch === 0) {
      ch0.push(amp);
      ch1.push(0.03 + r() * 0.04);
    } else {
      ch1.push(amp);
      ch0.push(0.03 + r() * 0.04);
    }
    tension.push(base);
  }
  // suavização do envelope
  const smooth = tension.map((_, i) => {
    let s = 0;
    let n = 0;
    for (let k = -6; k <= 6; k++) {
      const v = tension[i + k];
      if (v !== undefined) {
        s += v;
        n++;
      }
    }
    return s / n;
  });
  return { ch0, ch1, tension: smooth };
}

export interface CopilotAnswer {
  q: string;
  answer: string;
  sql: string;
  rows: { label: string; value: string }[];
  citations: { callId: string; t: number; quote: string }[];
}

export const COPILOT: CopilotAnswer[] = [
  {
    q: "Por que as negativas de sinistro Auto geraram tanta menção a Procon este mês?",
    answer:
      "71% das chamadas com menção a Procon em Sinistro Auto têm motivo L2 \"terceiro sem B.O.\" e 81% dessas apólices foram vendidas via Bancassurance Horizonte. A empatia média do agente é 4,5 — o problema é de venda (cobertura não explicada) e de regra de regulação, não de atendimento. Recomendação: abrir não-conformidade R-06 ao canal e revisar o roteiro de venda.",
    sql: `SELECT c.l2_reason,
       p.sales_channel,
       COUNT(*)                                  AS calls,
       AVG(a.empathy_score)                      AS empathy,
       AVG(a.exit_sentiment)                     AS exit_sentiment
FROM   calls c
JOIN   policies p ON p.policy_id = c.policy_id
JOIN   call_scores a ON a.call_id = c.call_id
WHERE  c.lob = 'AUTO'
  AND  c.claim_outcome = 'DENIED'
  AND  a.flags @> ARRAY['PROCON_MENTION']
  AND  c.started_at >= now() - interval '30 days'
GROUP  BY 1, 2
ORDER  BY calls DESC
LIMIT  5;`,
    rows: [
      { label: "Terceiro sem B.O. · Bancassurance Horizonte", value: "27 chamadas · empatia 4,5 · saída 1,6" },
      { label: "Rastreador inativo · Bancassurance Horizonte", value: "9 chamadas · empatia 4,3 · saída 1,9" },
      { label: "Terceiro sem B.O. · Corretor varejo", value: "4 chamadas · empatia 4,4 · saída 2,2" },
    ],
    citations: [
      { callId: "CALL-88213", t: 30, quote: "Ninguém me falou disso quando eu contratei no banco." },
      { callId: "CALL-88213", t: 141, quote: "Se não resolverem vou no Procon e no Reclame Aqui." },
    ],
  },
  {
    q: "Quanto o débito duplicado no ERP custa por mês?",
    answer:
      "O padrão \"débito duplicado\" gerou 1.384 chamadas em 30 dias (AHT 11,2 min), 31% de rechamada em 72h e 214 pedidos de cancelamento. Custo operacional direto: R$ 47,9 mil/mês. Somando churn atribuído (margem perdida), o impacto total estimado é de R$ 312 mil/mês. A empatia média é 4,6 — o atendente não é a causa.",
    sql: `WITH dup AS (
  SELECT c.call_id, c.customer_id, c.duration_sec
  FROM   calls c
  JOIN   call_intents i ON i.call_id = c.call_id
  WHERE  i.l2_intent = 'DEBITO_DUPLICADO'
    AND  c.started_at >= now() - interval '30 days'
)
SELECT COUNT(*)                                         AS calls,
       SUM(duration_sec)/60.0 * 2.35                    AS opex_brl,
       AVG(recall_72h::int)                             AS recall_rate,
       SUM(churned_90d::int * margin_remaining)         AS churn_margin_brl
FROM   dup d
JOIN   customer_outcomes o USING (customer_id);`,
    rows: [
      { label: "Chamadas (30d)", value: "1.384" },
      { label: "Custo operacional direto", value: "R$ 47,9 mil/mês" },
      { label: "Margem perdida por churn", value: "R$ 264,1 mil/mês" },
      { label: "Rechamada 72h", value: "31,0%" },
    ],
    citations: [
      { callId: "CALL-88199", t: 58, quote: "É a terceira vez esse ano. Eu quero cancelar tudo." },
      { callId: "CALL-88199", t: 84, quote: "O sistema de cobrança gera esse erro quando muda a data de crédito." },
    ],
  },
  {
    q: "Quais clientes VIP estão em risco agora e qual a margem envolvida?",
    answer:
      "214 clientes Tier A/B estão com sentimento de saída ≤ 2,1 nos últimos 7 dias, somando R$ 9,59 mi de CLTV. 61% já têm caso aberto no VIP Save Desk dentro do SLA de 4h; 38 estão fora do SLA e foram priorizados no Flow. Descontos de retenção estão bloqueados para Tier D (R-04).",
    sql: `SELECT cu.tier,
       COUNT(DISTINCT cu.customer_id)              AS customers,
       SUM(cu.cltv_brl)                            AS cltv_at_risk,
       AVG((sd.opened_at - c.ended_at) <= interval '4 hours')::numeric AS within_sla
FROM   calls c
JOIN   customers cu ON cu.customer_id = c.customer_id
JOIN   call_scores s ON s.call_id = c.call_id
LEFT   JOIN save_desk_cases sd ON sd.call_id = c.call_id
WHERE  cu.tier IN ('A','B')
  AND  s.exit_sentiment <= 2.1
  AND  c.started_at >= now() - interval '7 days'
GROUP  BY cu.tier;`,
    rows: [
      { label: "Tier A", value: "71 clientes · R$ 5,84 mi" },
      { label: "Tier B", value: "143 clientes · R$ 3,75 mi" },
      { label: "Fora do SLA 4h", value: "38 casos" },
    ],
    citations: [{ callId: "CALL-88213", t: 166, quote: "Vou encaminhar seu caso para a nossa equipe especial, que retorna em até 4 horas." }],
  },
];
