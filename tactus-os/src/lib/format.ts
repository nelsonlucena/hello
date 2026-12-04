const brlFull = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const brlCents = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 3 });
const int = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const dec1 = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const dec2 = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** R$ com sufixo executivo: mil / mi / bi */
export function brl(v: number, opts: { compact?: boolean } = {}): string {
  if (!opts.compact) return brlFull.format(v);
  const a = Math.abs(v);
  const sign = v < 0 ? "−" : "";
  if (a >= 1e9) return `${sign}R$ ${dec2.format(a / 1e9)} bi`;
  if (a >= 1e6) return `${sign}R$ ${dec2.format(a / 1e6)} mi`;
  if (a >= 1e3) return `${sign}R$ ${dec1.format(a / 1e3)} mil`;
  return `${sign}R$ ${int.format(a)}`;
}

export const brlUnit = (v: number) => brlCents.format(v);
export const num = (v: number) => int.format(v);
export const d1 = (v: number) => dec1.format(v);
export const d2 = (v: number) => dec2.format(v);
export const pct = (v: number, digits = 1) =>
  `${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v * 100)}%`;

export function compactNum(v: number): string {
  const a = Math.abs(v);
  if (a >= 1e6) return `${dec2.format(v / 1e6)} mi`;
  if (a >= 1e3) return `${dec1.format(v / 1e3)} mil`;
  return int.format(v);
}

export function mmss(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function cx(...c: (string | false | null | undefined)[]): string {
  return c.filter(Boolean).join(" ");
}
