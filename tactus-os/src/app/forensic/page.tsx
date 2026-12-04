"use client";

import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Database, Pause, Play, Quote, SendHorizontal, ShieldCheck, Sparkles, SkipBack, SkipForward } from "lucide-react";
import { DualWaveform } from "@/components/charts/Waveform";
import { SERIES } from "@/components/charts/core";
import { Chip, LegendItem, PageHeader, Panel, StatusPill } from "@/components/ui/primitives";
import { CALLS, COPILOT, type CallRecord, type CopilotAnswer } from "@/lib/data";
import { cx, d1, mmss } from "@/lib/format";
import { redact } from "@/lib/redact";

function withRedactions(text: string): ReactNode[] {
  return text.split(/(\[(?:CPF|CARTÃO PCI|TELEFONE|EMAIL) REDIGIDO\])/g).map((part, i) =>
    /^\[.+REDIGIDO\]$/.test(part) ? (
      <span key={i} className="redacted" title="Removido no edge antes da persistência (LGPD / PCI-DSS)">
        {part}
      </span>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

interface ChatMsg {
  role: "user" | "assistant";
  text: string;
  answer?: CopilotAnswer;
  redactions?: { type: string; count: number }[];
}

function ForensicInner() {
  const params = useSearchParams();
  const [call, setCall] = useState<CallRecord>(CALLS[0]);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(4);
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [typing, setTyping] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [showSql, setShowSql] = useState<Record<number, boolean>>({});
  const transcriptRef = useRef<HTMLDivElement>(null);
  const chatRef = useRef<HTMLDivElement>(null);

  // relógio do player (demo: sem áudio real, timeline simulada)
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setTime((t) => {
        const n = t + 0.1 * speed;
        if (n >= call.duration) {
          setPlaying(false);
          return call.duration;
        }
        return n;
      });
    }, 100);
    return () => clearInterval(id);
  }, [playing, speed, call.duration]);

  const activeIdx = call.segments.reduce((acc, s, i) => (s.t <= time ? i : acc), -1);

  useEffect(() => {
    const el = transcriptRef.current?.querySelector<HTMLElement>(`[data-seg="${activeIdx}"]`);
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeIdx]);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, typing]);

  function ask(q: string, preset?: CopilotAnswer) {
    const r = redact(q);
    const lower = q.toLowerCase();
    const routed = /erp|d[ée]bito|cobran/.test(lower) ? 1 : /vip|cltv|churn|reten/.test(lower) ? 2 : 0;
    const answer = preset ?? COPILOT.find((c) => c.q === q) ?? COPILOT[routed];
    setMsgs((m) => [...m, { role: "user", text: r.text, redactions: r.hits }]);
    setTyping("");
    let i = 0;
    const full = answer.answer;
    const id = setInterval(() => {
      i += 6;
      if (i >= full.length) {
        clearInterval(id);
        setTyping(null);
        setMsgs((m) => [...m, { role: "assistant", text: full, answer }]);
      } else setTyping(full.slice(0, i));
    }, 18);
  }

  const asked = useRef(false);
  useEffect(() => {
    const q = params.get("q");
    if (q !== null && !asked.current && COPILOT[Number(q)]) {
      asked.current = true;
      ask(COPILOT[Number(q)].q, COPILOT[Number(q)]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  function jump(callId: string, t: number) {
    const c = CALLS.find((x) => x.id === callId);
    if (c) {
      setCall(c);
      setTime(t);
      setPlaying(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="TACTUS Forensic™ · AI Co-Pilot & Player Acústico"
        title="Pergunte ao P&L. Ouça a evidência."
        subtitle="Co-Pilot com RAG + SQL sobre 100% das gravações. Cada resposta vem com a consulta executada e o timestamp exato da evidência. Redação LGPD/PCI aplicada no edge."
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_420px] min-[1800px]:grid-cols-[300px_1fr_440px]">
        {/* lista de chamadas */}
        <Panel eyebrow="Gravações" title="Fila forense" className="xl:col-span-2 min-[1800px]:col-span-1" bodyClass="px-3">
          <ul className="grid gap-2 md:grid-cols-3 min-[1800px]:grid-cols-1">
            {CALLS.map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => {
                    setCall(c);
                    setTime(0);
                    setPlaying(false);
                  }}
                  className={cx(
                    "w-full rounded-xl border p-3 text-left transition-colors",
                    c.id === call.id ? "border-emerald-bright/50 bg-emerald-bright/[0.05]" : "border-line bg-black/15 hover:border-line-strong",
                  )}
                >
                  <div className="flex items-center justify-between font-mono text-[10.5px] text-ink-3">
                    <span>{c.id}</span>
                    <span>{mmss(c.duration)}</span>
                  </div>
                  <div className="mt-1 text-[13px] font-medium text-ink">{c.intent}</div>
                  <div className="mt-0.5 text-[11px] text-ink-2">{c.outcome}</div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {c.flags.map((f) => (
                      <Chip key={f}>{f}</Chip>
                    ))}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </Panel>

        {/* player */}
        <Panel
          eyebrow={`${call.lob} · Tier ${call.tier} · ${call.intent}`}
          title={call.id}
        >
          <div className="mb-4 grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-line bg-black/15 p-3">
              <div className="text-[11px] text-ink-3">Empatia agente</div>
              <div className="num text-lg font-semibold text-ink">{d1(call.empathy)} / 5</div>
            </div>
            <div className="rounded-xl border border-line bg-black/15 p-3">
              <div className="text-[11px] text-ink-3">Sentimento de saída</div>
              <div className="num text-lg font-semibold text-ink">{d1(call.exit)} / 5</div>
            </div>
            <div className="rounded-xl border border-line bg-black/15 p-3">
              <div className="text-[11px] text-ink-3">Diagnóstico</div>
              <div className="mt-1">
                {call.empathy >= 4.4 && call.exit <= 2.1 ? <StatusPill tone="serious">Processo quebrado</StatusPill> : <StatusPill tone="good">Atendimento OK</StatusPill>}
              </div>
            </div>
          </div>

          <div className="mb-2 flex flex-wrap items-center gap-3">
            <LegendItem color={SERIES.s1} label="CH0 Agente" />
            <LegendItem color={SERIES.s2} label="CH1 Cliente" />
            <LegendItem color="#fbb315" label="Tensão acústica (verde → vermelho)" shape="line" />
            <LegendItem color="#dc3c3d" label="Evento crítico" />
          </div>
          <div className="rounded-xl border border-line bg-[#070d1b] px-3 pb-2 pt-8">
            <DualWaveform call={call} time={time} onSeek={(t) => setTime(t)} />
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button onClick={() => setTime((t) => Math.max(0, t - 10))} className="grid h-8 w-8 place-items-center rounded-lg border border-line text-ink-2 hover:text-ink" aria-label="Voltar 10 segundos">
              <SkipBack size={14} />
            </button>
            <button
              onClick={() => {
                if (time >= call.duration) setTime(0);
                setPlaying((p) => !p);
              }}
              className="grid h-10 w-10 place-items-center rounded-full bg-white text-canvas shadow-lg hover:bg-white/90"
              aria-label={playing ? "Pausar" : "Reproduzir"}
            >
              {playing ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
            </button>
            <button onClick={() => setTime((t) => Math.min(call.duration, t + 10))} className="grid h-8 w-8 place-items-center rounded-lg border border-line text-ink-2 hover:text-ink" aria-label="Avançar 10 segundos">
              <SkipForward size={14} />
            </button>
            <span className="ml-2 font-mono text-[12px] text-ink">
              {mmss(time)} <span className="text-ink-3">/ {mmss(call.duration)}</span>
            </span>
            <div className="ml-auto flex items-center gap-1">
              {[1, 2, 4].map((s) => (
                <button key={s} onClick={() => setSpeed(s)} className={cx("rounded-md px-2 py-0.5 font-mono text-[11px]", speed === s ? "bg-white/10 text-ink" : "text-ink-3")}>
                  {s}×
                </button>
              ))}
            </div>
          </div>

          <div ref={transcriptRef} className="mt-4 max-h-[360px] space-y-1 overflow-y-auto pr-1">
            {call.segments.map((s, i) => (
              <button
                key={i}
                data-seg={i}
                onClick={() => setTime(s.t)}
                className={cx(
                  "flex w-full gap-3 rounded-lg px-2.5 py-2 text-left transition-colors",
                  i === activeIdx ? "bg-white/[0.06]" : "hover:bg-white/[0.03]",
                  s.ch === 1 && "flex-row",
                )}
              >
                <span className="w-11 shrink-0 pt-0.5 font-mono text-[11px] text-emerald-bright">{mmss(s.t)}</span>
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: s.ch === 0 ? SERIES.s1 : SERIES.s2 }} />
                <span className="min-w-0 flex-1">
                  <span className="mr-2 text-[11px] font-semibold text-ink-3">{s.ch === 0 ? "Agente" : "Cliente"}</span>
                  <span className={cx("text-[13px] leading-relaxed", i === activeIdx ? "text-ink" : "text-ink-2")}>{withRedactions(s.text)}</span>
                  {s.tag && (
                    <span className="ml-2 inline-block align-middle">
                      <StatusPill tone={s.tension >= 0.7 ? "critical" : s.tag.includes("Empatia") || s.tag.includes("positivo") ? "good" : "neutral"}>{s.tag}</StatusPill>
                    </span>
                  )}
                </span>
                <span className="num shrink-0 pt-0.5 font-mono text-[10.5px] text-ink-3" title="Tensão acústica">
                  {Math.round(s.tension * 100)}
                </span>
              </button>
            ))}
          </div>
        </Panel>

        {/* co-pilot */}
        <Panel eyebrow="RAG + SQL" title="AI Co-Pilot" actions={<Sparkles size={16} className="text-emerald-bright" />} bodyClass="flex flex-col">
          <div ref={chatRef} className="max-h-[640px] min-h-[320px] flex-1 space-y-3 overflow-y-auto pr-1">
            {msgs.length === 0 && typing === null && (
              <div className="space-y-2">
                <p className="text-[12.5px] text-ink-2">Perguntas sugeridas a partir dos alertas desta semana:</p>
                {COPILOT.map((c) => (
                  <button key={c.q} onClick={() => ask(c.q, c)} className="w-full rounded-xl border border-line bg-black/15 p-3 text-left text-[12.5px] text-ink hover:border-line-strong">
                    {c.q}
                  </button>
                ))}
              </div>
            )}
            {msgs.map((m, idx) =>
              m.role === "user" ? (
                <div key={idx} className="ml-8 rounded-xl rounded-tr-sm bg-navy/80 px-3 py-2 text-[12.5px] text-ink ring-1 ring-white/10">
                  {withRedactions(m.text)}
                  {m.redactions && m.redactions.length > 0 && (
                    <div className="mt-1 flex items-center gap-1 text-[10.5px] text-ink-2">
                      <ShieldCheck size={11} className="text-good" /> PII removida antes do envio: {m.redactions.map((r) => `${r.count} ${r.type}`).join(", ")}
                    </div>
                  )}
                </div>
              ) : (
                <div key={idx} className="rounded-xl rounded-tl-sm border border-line bg-black/20 p-3">
                  <p className="text-[12.5px] leading-relaxed text-ink">{m.text}</p>
                  {m.answer && (
                    <>
                      <div className="mt-3 space-y-1 rounded-lg border border-line bg-black/20 p-2">
                        {m.answer.rows.map((r) => (
                          <div key={r.label} className="flex justify-between gap-3 text-[11.5px]">
                            <span className="text-ink-2">{r.label}</span>
                            <span className="num whitespace-nowrap font-medium text-ink">{r.value}</span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 space-y-1.5">
                        {m.answer.citations.map((c) => (
                          <button
                            key={c.callId + c.t}
                            onClick={() => jump(c.callId, c.t)}
                            className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-[11.5px] hover:bg-white/[0.04]"
                          >
                            <Quote size={12} className="mt-0.5 shrink-0 text-emerald-bright" />
                            <span className="text-ink-2">
                              “{c.quote}” <span className="font-mono text-emerald-bright">{c.callId} @ {mmss(c.t)}</span>
                            </span>
                          </button>
                        ))}
                      </div>
                      <button onClick={() => setShowSql((s) => ({ ...s, [idx]: !s[idx] }))} className="mt-2 flex items-center gap-1 text-[11px] text-ink-3 hover:text-ink-2">
                        <Database size={11} /> {showSql[idx] ? "Ocultar" : "Ver"} SQL executado
                      </button>
                      {showSql[idx] && (
                        <pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-[#070d1b] p-2.5 font-mono text-[10.5px] leading-relaxed text-[#b7c4d8]">{m.answer.sql}</pre>
                      )}
                    </>
                  )}
                </div>
              ),
            )}
            {typing !== null && (
              <div className="rounded-xl rounded-tl-sm border border-line bg-black/20 p-3 text-[12.5px] leading-relaxed text-ink">
                {typing || <span className="text-ink-3">Consultando 312.480 chamadas…</span>}
                <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-emerald-bright align-middle" />
              </div>
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!input.trim() || typing !== null) return;
              ask(input.trim());
              setInput("");
            }}
            className="mt-3 flex items-center gap-2 rounded-xl border border-line bg-black/25 p-1.5 focus-within:border-emerald-bright/50"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pergunte sobre margem, churn, sinistros…"
              className="min-w-0 flex-1 bg-transparent px-2 text-[12.5px] text-ink outline-none placeholder:text-ink-3"
            />
            <button type="submit" className="grid h-8 w-8 place-items-center rounded-lg bg-emerald text-white hover:bg-emerald/90" aria-label="Enviar">
              <SendHorizontal size={14} />
            </button>
          </form>
          <div className="mt-1.5 text-[10.5px] text-ink-3">Protótipo: respostas roteirizadas. CPF, cartão, e-mail e telefone digitados são redigidos no navegador.</div>
        </Panel>
      </div>
    </>
  );
}

export default function ForensicPage() {
  return (
    <Suspense>
      <ForensicInner />
    </Suspense>
  );
}
