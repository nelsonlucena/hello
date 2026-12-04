"use client";

import { AlertOctagon, AlertTriangle, CheckCircle2, Info, OctagonAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "@/lib/format";
import type { Tone } from "@/lib/data";

export function Panel({
  title,
  eyebrow,
  actions,
  children,
  className,
  bodyClass,
}: {
  title?: ReactNode;
  eyebrow?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClass?: string;
}) {
  return (
    <section className={cx("panel panel-hover rise flex min-w-0 flex-col", className)}>
      {(title || actions) && (
        <header className="flex items-start justify-between gap-4 px-5 pt-4">
          <div className="min-w-0">
            {eyebrow && <div className="eyebrow mb-1">{eyebrow}</div>}
            {title && <h2 className="text-[15px] font-semibold tracking-tight text-ink">{title}</h2>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cx("min-w-0 flex-1 px-5 pb-5 pt-3", bodyClass)}>{children}</div>
    </section>
  );
}

const TONE_STYLE: Record<Tone, { cls: string; Icon: typeof Info; label: string }> = {
  good: { cls: "text-good bg-good/10 ring-good/30", Icon: CheckCircle2, label: "Saudável" },
  warning: { cls: "text-warning bg-warning/10 ring-warning/30", Icon: AlertTriangle, label: "Atenção" },
  serious: { cls: "text-serious bg-serious/10 ring-serious/30", Icon: OctagonAlert, label: "Sério" },
  critical: { cls: "text-critical bg-critical/12 ring-critical/35", Icon: AlertOctagon, label: "Crítico" },
  neutral: { cls: "text-ink-2 bg-white/5 ring-white/10", Icon: Info, label: "Info" },
};

/** Status sempre com ícone + rótulo — nunca só cor. */
export function StatusPill({ tone, children, className }: { tone: Tone; children?: ReactNode; className?: string }) {
  const s = TONE_STYLE[tone];
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset", s.cls, className)}>
      <s.Icon size={12} strokeWidth={2.2} aria-hidden />
      {children ?? s.label}
    </span>
  );
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-md border border-line bg-white/[0.03] px-1.5 py-0.5 text-[11px] text-ink-2", className)}>
      {children}
    </span>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border border-line bg-black/20 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
            value === o.value ? "bg-white/10 text-ink shadow-sm" : "text-ink-3 hover:text-ink-2",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function LegendItem({ color, label, shape = "dot" }: { color: string; label: string; shape?: "dot" | "line" | "ring" | "hatch" }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-2">
      {shape === "dot" && <span className="h-2 w-2 rounded-full" style={{ background: color }} />}
      {shape === "ring" && <span className="h-2 w-2 rounded-full ring-2 ring-inset" style={{ ["--tw-ring-color" as string]: color }} />}
      {shape === "line" && <span className="h-[2px] w-3.5 rounded-full" style={{ background: color }} />}
      {shape === "hatch" && (
        <span
          className="h-2.5 w-3.5 rounded-[3px] border border-critical/50"
          style={{ background: "repeating-linear-gradient(135deg, rgb(220 60 61 / .35) 0 2px, transparent 2px 5px)" }}
        />
      )}
      {label}
    </span>
  );
}

export function PageHeader({ eyebrow, title, subtitle, right }: { eyebrow: string; title: string; subtitle: string; right?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-3xl">
        <div className="eyebrow mb-2 text-emerald-bright/80">{eyebrow}</div>
        <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-ink">{title}</h1>
        <p className="mt-1.5 text-sm text-ink-2">{subtitle}</p>
      </div>
      {right}
    </div>
  );
}
