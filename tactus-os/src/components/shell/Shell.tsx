"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  AudioWaveform,
  Calculator,
  ChevronDown,
  Command,
  Gauge,
  LayoutGrid,
  Lock,
  Search,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import { cx } from "@/lib/format";
import { TENANT } from "@/lib/data";

const NAV = [
  { href: "/", label: "Cockpit BAU", sub: "Visão executiva", Icon: Gauge },
  { href: "/pulse", label: "Pulse", sub: "Radar P&L & Sinistros", Icon: Activity },
  { href: "/twin", label: "Twin", sub: "Simulador What-If", Icon: Calculator },
  { href: "/flow", label: "Flow", sub: "Orquestrador de ações", Icon: Workflow },
  { href: "/forensic", label: "Forensic", sub: "Co-Pilot & player", Icon: AudioWaveform },
];

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-navy to-emerald ring-1 ring-white/10">
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
          <path d="M3 12h2l2-6 3 12 3-9 2 5 2-2h4" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="leading-tight">
        <div className="text-[13px] font-bold tracking-[0.14em] text-ink">TACTUS OS</div>
        <div className="text-[10px] text-ink-3">Voice-to-Margin Intelligence</div>
      </div>
    </div>
  );
}

function Sidebar() {
  const path = usePathname();
  return (
    <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col border-r border-line bg-surface-1/60 px-3 py-4 backdrop-blur-xl lg:flex">
      <div className="px-2 pb-6">
        <Logo />
      </div>
      <div className="eyebrow px-3 pb-2">Módulos</div>
      <nav className="flex flex-col gap-0.5" aria-label="Módulos">
        {NAV.map(({ href, label, sub, Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cx(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors",
                active ? "bg-white/[0.06] text-ink" : "text-ink-2 hover:bg-white/[0.03] hover:text-ink",
              )}
            >
              {active && <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-emerald-bright" />}
              <Icon size={17} className={active ? "text-emerald-bright" : "text-ink-3 group-hover:text-ink-2"} />
              <div className="leading-tight">
                <div className="text-[13px] font-medium">
                  {label}
                  {label !== "Cockpit BAU" && <span className="ml-0.5 align-super text-[8px] text-ink-3">™</span>}
                </div>
                <div className="text-[11px] text-ink-3">{sub}</div>
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3">
        <div className="rounded-xl border border-line bg-black/20 p-3">
          <div className="flex items-center gap-2 text-[11px] font-medium text-ink-2">
            <ShieldCheck size={14} className="text-good" /> Conformidade ativa
          </div>
          <ul className="mt-2 space-y-1 text-[11px] text-ink-3">
            <li className="flex justify-between"><span>LGPD · redação no edge</span><span className="text-good">OK</span></li>
            <li className="flex justify-between"><span>PCI-DSS · cartões</span><span className="text-good">OK</span></li>
            <li className="flex justify-between"><span>Residência de dados</span><span className="font-mono text-ink-2">{TENANT.region}</span></li>
          </ul>
        </div>
        <div className="flex items-center gap-2 px-1 text-[11px] text-ink-3">
          <Lock size={12} /> Clean-room · TLS 1.3 · AES-256
        </div>
      </div>
    </aside>
  );
}

function MobileNav() {
  const path = usePathname();
  return (
    <nav className="sticky top-0 z-30 flex gap-1 overflow-x-auto border-b border-line bg-surface-1/80 px-3 py-2 backdrop-blur lg:hidden" aria-label="Módulos">
      {NAV.map(({ href, label, Icon }) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link key={href} href={href} className={cx("flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs", active ? "bg-white/10 text-ink" : "text-ink-2")}>
            <Icon size={14} /> {label}
          </Link>
        );
      })}
    </nav>
  );
}

function Topbar({ onOpenPalette }: { onOpenPalette: () => void }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 px-6 pt-5 lg:px-10">
      <div className="flex items-center gap-3">
        <button className="flex items-center gap-2 rounded-xl border border-line bg-surface-1/70 px-3 py-1.5 text-left hover:border-line-strong">
          <div className="grid h-6 w-6 place-items-center rounded-md bg-navy text-[10px] font-bold text-white">SA</div>
          <div className="leading-tight">
            <div className="text-[12.5px] font-medium text-ink">{TENANT.name}</div>
            <div className="text-[10.5px] text-ink-3">{TENANT.segment}</div>
          </div>
          <ChevronDown size={14} className="text-ink-3" />
        </button>
        <div className="hidden items-center gap-2 rounded-full border border-line bg-surface-1/50 px-3 py-1 text-[11px] text-ink-2 md:flex">
          <span className="live-dot h-1.5 w-1.5 rounded-full bg-emerald-bright" />
          Ingestão ao vivo · <span className="num">{TENANT.callsAnalyzed.toLocaleString("pt-BR")}</span> chamadas · 100% cobertura
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={onOpenPalette}
          className="flex w-[280px] items-center gap-2 whitespace-nowrap rounded-xl border border-line bg-surface-1/70 px-3 py-1.5 text-[12.5px] text-ink-3 hover:border-line-strong"
        >
          <Search size={14} />
          <span className="truncate">Buscar ou perguntar ao Co-Pilot…</span>
          <kbd className="ml-auto flex items-center gap-0.5 rounded border border-line px-1 font-mono text-[10px]">
            <Command size={10} />K
          </kbd>
        </button>
        <div className="rounded-xl border border-line bg-surface-1/70 px-3 py-1.5 text-[12px] text-ink-2">{TENANT.period}</div>
        <div className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-emerald to-navy text-[11px] font-semibold text-white ring-1 ring-white/10">CFO</div>
      </div>
    </header>
  );
}

const PALETTE_ITEMS = [
  ...NAV.map((n) => ({ group: "Módulos", label: `${n.label} — ${n.sub}`, href: n.href, Icon: n.Icon })),
  { group: "Co-Pilot", label: "Por que as negativas de sinistro Auto geraram menção a Procon?", href: "/forensic?q=0", Icon: Search },
  { group: "Co-Pilot", label: "Quanto o débito duplicado no ERP custa por mês?", href: "/forensic?q=1", Icon: Search },
  { group: "Co-Pilot", label: "Quais clientes VIP estão em risco agora?", href: "/forensic?q=2", Icon: Search },
  { group: "Ações", label: "Simular +5 pp de deflexão no Twin", href: "/twin?deflection=0.23", Icon: Calculator },
  { group: "Ações", label: "Abrir fila VIP Save Desk", href: "/flow?rule=R-01", Icon: Workflow },
  { group: "Ações", label: "Ver matriz Volume × Complexidade", href: "/pulse", Icon: LayoutGrid },
];

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const items = useMemo(() => PALETTE_ITEMS.filter((i) => i.label.toLowerCase().includes(q.toLowerCase())), [q]);

  useEffect(() => {
    if (open) {
      setQ("");
      setIdx(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  if (!open) return null;
  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[14vh] backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Paleta de comandos" className="panel w-full max-w-xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <Search size={16} className="text-ink-3" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") setIdx((i) => Math.min(items.length - 1, i + 1));
              if (e.key === "ArrowUp") setIdx((i) => Math.max(0, i - 1));
              if (e.key === "Enter" && items[idx]) go(items[idx].href);
              if (e.key === "Escape") onClose();
            }}
            placeholder="Navegar, simular ou perguntar…"
            className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-3"
          />
          <kbd className="rounded border border-line px-1.5 font-mono text-[10px] text-ink-3">ESC</kbd>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2" role="listbox">
          {items.map((it, i) => (
            <li key={it.label} role="option" aria-selected={i === idx}>
              {(i === 0 || items[i - 1].group !== it.group) && <div className="eyebrow px-2 pb-1 pt-2">{it.group}</div>}
              <button
                onMouseEnter={() => setIdx(i)}
                onClick={() => go(it.href)}
                className={cx("flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px]", i === idx ? "bg-white/[0.07] text-ink" : "text-ink-2")}
              >
                <it.Icon size={15} className="text-ink-3" />
                {it.label}
              </button>
            </li>
          ))}
          {items.length === 0 && <li className="px-3 py-6 text-center text-sm text-ink-3">Nada encontrado. Pressione Enter no Forensic para perguntar ao Co-Pilot.</li>}
        </ul>
      </div>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="app-backdrop relative min-h-screen">
      <div className="app-grid pointer-events-none fixed inset-0" aria-hidden />
      <div className="relative flex">
        <Sidebar />
        <div className="min-w-0 flex-1">
          <MobileNav />
          <Topbar onOpenPalette={() => setOpen(true)} />
          <main className="px-6 pb-16 pt-6 lg:px-10">{children}</main>
        </div>
      </div>
      <CommandPalette open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
