/**
 * TACTUS Twin™ — motor do gêmeo digital de P&L.
 *
 * Todas as linhas são determinísticas e reproduzíveis a partir dos inputs:
 * cada valor exibido no simulador tem a sua fórmula exposta em `lines[].formula`
 * para que o CFO/Controladoria possa auditar o cálculo linha a linha.
 */

export interface TwinInputs {
  /** Minutos mensais de atendimento humano */
  minutes: number;
  /** Custo all-in por minuto humano (R$) — PA BPO + supervisão + telecom */
  costPerMinute: number;
  /** % de minutos deflexionados para canal digital/autônomo */
  deflection: number;
  /** Redução relativa da taxa de rechamada em 72h */
  recallReduction: number;
  /** Conversão do VIP Save Desk sobre clientes VIP em risco */
  vipConversion: number;
}

/** Premissas fixas (editáveis apenas via configuração do tenant). */
export const ASSUMPTIONS = {
  spilloverRate72h: 0.14, // deflexões que voltam ao humano em até 72h
  digitalCostPerMinute: 0.38, // custo do canal digital por minuto-equivalente
  recallRateBase: 0.187, // participação de minutos de rechamadas 72h no total
  vipAtRiskPerMonth: 214, // clientes VIP (Tier A/B CLTV) com sentimento de saída <= 2,1
  vipChurnProbability: 0.35, // churn esperado sem intervenção
  vipMarginPerClient: 9_800, // margem de contribuição remanescente por cliente VIP (R$)
  platformFeeMonthly: 15_000,
  pricePerMinute: 0.045,
  setupFee: 48_000,
  rampDays: 90, // curva de realização linear dos benefícios
  paProductiveMinutes: 22 * 6 * 60 * 0.75, // 22 dias × 6h × 60 min × 75% ocupação = 5.940
} as const;

export const DEFAULT_INPUTS: TwinInputs = {
  minutes: 1_840_000,
  costPerMinute: 2.35,
  deflection: 0.18,
  recallReduction: 0.25,
  vipConversion: 0.32,
};

export type LineKind = "gain" | "loss" | "subtotal" | "total";

export interface TwinLine {
  key: string;
  label: string;
  monthly: number;
  kind: LineKind;
  formula: string;
}

export interface TwinResult {
  lines: TwinLine[];
  netDeflectionMonthly: number;
  benefitMonthly: number;
  tactusCostMonthly: number;
  netMonthly: number;
  netAnnual: number;
  roiMultiple: number;
  paReduction: number;
  minutesRemoved: number;
  paybackDays: number | null;
  /** Caixa acumulado dia a dia (0..horizonDays) já com setup e curva de realização */
  cashCurve: { day: number; cumulative: number }[];
}

export function simulate(i: TwinInputs, horizonDays = 180): TwinResult {
  const A = ASSUMPTIONS;
  const deflectedMin = i.minutes * i.deflection;

  const gross = deflectedMin * i.costPerMinute;
  const spill = deflectedMin * A.spilloverRate72h * i.costPerMinute;
  const digital = deflectedMin * A.digitalCostPerMinute;
  const ndv = gross - spill - digital;

  const recallMin = i.minutes * A.recallRateBase * i.recallReduction;
  const recall = recallMin * i.costPerMinute;

  const vip = A.vipAtRiskPerMonth * A.vipChurnProbability * i.vipConversion * A.vipMarginPerClient;

  const tactus = A.platformFeeMonthly + i.minutes * A.pricePerMinute;
  const benefit = ndv + recall + vip;
  const net = benefit - tactus;

  const minutesRemoved = deflectedMin * (1 - A.spilloverRate72h) + recallMin;
  const paReduction = minutesRemoved / A.paProductiveMinutes;

  // Payback com curva de realização: benefício diário cresce linearmente até rampDays.
  const dailyBenefit = benefit / 30;
  const dailyCost = tactus / 30;
  const cashCurve: { day: number; cumulative: number }[] = [];
  let cum = -A.setupFee;
  let payback: number | null = null;
  cashCurve.push({ day: 0, cumulative: cum });
  for (let d = 1; d <= horizonDays; d++) {
    const realization = Math.min(d / A.rampDays, 1);
    cum += dailyBenefit * realization - dailyCost;
    if (payback === null && cum >= 0) payback = d;
    cashCurve.push({ day: d, cumulative: cum });
  }

  const f = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 3 });
  const p = (n: number) => `${(n * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

  const lines: TwinLine[] = [
    { key: "gross", label: "Deflexão bruta", monthly: gross, kind: "gain", formula: `${f(i.minutes)} min × ${p(i.deflection)} × R$ ${f(i.costPerMinute)}` },
    { key: "spill", label: "Spillover 72h", monthly: -spill, kind: "loss", formula: `min deflexionados × ${p(A.spilloverRate72h)} × R$ ${f(i.costPerMinute)}` },
    { key: "digital", label: "Custo digital", monthly: -digital, kind: "loss", formula: `min deflexionados × R$ ${f(A.digitalCostPerMinute)}` },
    { key: "ndv", label: "Net Deflection Value", monthly: ndv, kind: "subtotal", formula: "bruta − spillover − digital" },
    { key: "recall", label: "Rechamadas evitadas", monthly: recall, kind: "gain", formula: `${f(i.minutes)} × ${p(A.recallRateBase)} × ${p(i.recallReduction)} × R$ ${f(i.costPerMinute)}` },
    { key: "vip", label: "Margem VIP retida", monthly: vip, kind: "gain", formula: `${A.vipAtRiskPerMonth} VIP × ${p(A.vipChurnProbability)} churn × ${p(i.vipConversion)} × R$ ${f(A.vipMarginPerClient)}` },
    { key: "tactus", label: "Custo TACTUS", monthly: -tactus, kind: "loss", formula: `R$ ${f(A.platformFeeMonthly)} + ${f(i.minutes)} × R$ ${f(A.pricePerMinute)}` },
    { key: "net", label: "Resultado líquido", monthly: net, kind: "total", formula: "NDV + rechamadas + VIP − TACTUS" },
  ];

  return {
    lines,
    netDeflectionMonthly: ndv,
    benefitMonthly: benefit,
    tactusCostMonthly: tactus,
    netMonthly: net,
    netAnnual: net * 12,
    roiMultiple: benefit / tactus,
    paReduction,
    minutesRemoved,
    paybackDays: payback,
    cashCurve,
  };
}
