/**
 * Espelho client-side do sanitizador de borda (edge) LGPD/PCI-DSS.
 * Usado no Co-Pilot para garantir que nenhuma PII digitada pelo analista
 * saia do navegador. A fonte de verdade é o serviço de ingestão no backend.
 */

function luhn(digits: string): boolean {
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = digits.charCodeAt(i) - 48;
    if (dbl) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

function validCpf(raw: string): boolean {
  const c = raw.replace(/\D/g, "");
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  const dv = (len: number) => {
    let s = 0;
    for (let i = 0; i < len; i++) s += Number(c[i]) * (len + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) === Number(c[9]) && dv(10) === Number(c[10]);
}

export interface RedactionResult {
  text: string;
  hits: { type: string; count: number }[];
}

export function redact(input: string): RedactionResult {
  const counts: Record<string, number> = {};
  const bump = (t: string) => (counts[t] = (counts[t] ?? 0) + 1);

  let text = input.replace(/\b\d(?:[ -]?\d){12,18}\b/g, (m) => {
    const d = m.replace(/\D/g, "");
    if (d.length >= 13 && d.length <= 19 && luhn(d)) {
      bump("PCI");
      return "[CARTÃO PCI REDIGIDO]";
    }
    return m;
  });
  text = text.replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, (m) => {
    if (validCpf(m)) {
      bump("CPF");
      return "[CPF REDIGIDO]";
    }
    return m;
  });
  text = text.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, () => {
    bump("EMAIL");
    return "[EMAIL REDIGIDO]";
  });
  text = text.replace(/\(?\b\d{2}\)?\s?9?\d{4}-?\d{4}\b/g, () => {
    bump("TELEFONE");
    return "[TELEFONE REDIGIDO]";
  });

  return { text, hits: Object.entries(counts).map(([type, count]) => ({ type, count })) };
}
