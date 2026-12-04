# TACTUS OS — Voice-to-Margin Intelligence (frontend)

Protótipo navegável do **TACTUS OS** em Next.js 15 (App Router) + React 19 + Tailwind v4.
Todos os dados são fictícios e determinísticos (tenant demo "Seguradora Atlântico").

```bash
cd tactus-os
npm install
npm run dev      # http://localhost:3000
npm run build    # build de produção (tipagem verificada)
```

## Módulos

| Rota | Módulo | O que demonstra |
|---|---|---|
| `/` | **Cockpit BAU™** | Resultado líquido anualizado, 6 KPIs com sparkline, iNPS IA vs. survey (r = 0,87), alertas closed-loop, síntese do Co-Pilot |
| `/pulse` | **Pulse™** | Matriz 2×2 Volume × Complexidade com Escala de Propensão 1–5; dispersão Empatia (CH0) × Sentimento de saída (CH1) com zona de processo quebrado; Sinistros Pago × Negado por L1/L2; negativa por canal (mis-selling Bancassurance); SLA de oficinas/TPAs |
| `/twin` | **Twin™** | Simulador What-If com 5 alavancas; ponte de P&L (waterfall); payback com setup + rampa de 90 dias; trilha de auditoria com a fórmula de cada linha |
| `/flow` | **Flow™** | Fila de ações com webhooks assinados (HMAC) para Salesforce/HubSpot/Jira/WhatsApp; motor de regras R-01…R-06; Autonomous Deflection Studio (fluxo conversacional + OpenAPI) |
| `/forensic` | **Forensic™** | Player dual-channel com tensão acústica e eventos clicáveis; transcrição com tokens LGPD/PCI; Co-Pilot RAG + SQL com citações que fazem seek no áudio |

Atalho global: **⌘K / Ctrl+K** abre a paleta de comandos.

## Estrutura

```
src/
  app/                 rotas (uma por módulo)
  components/
    shell/Shell.tsx    sidebar, topbar, paleta de comandos
    ui/primitives.tsx  Panel, StatusPill, Segmented, LegendItem
    charts/            SVG próprios: Sparkline, CalibrationTrend, CashCurve,
                       BubbleMatrix, EmpathyScatter, ClaimsDiverging, Waterfall, DualWaveform
  lib/
    twin.ts            motor financeiro (fórmulas auditáveis, premissas do tenant)
    redact.ts          espelho client-side do sanitizador de borda (CPF c/ DV, cartão c/ Luhn, e-mail, telefone)
    data.ts            dados demo seeded; ponto de troca para a API FastAPI
    format.ts          formatação pt-BR (R$ mil / mi / bi)
```

## Decisões de design

- **Superfície escura navy** derivada de `#002060` com acento esmeralda (`#0F766E` / `#2DD4BF`); Inter + JetBrains Mono (via `@fontsource`, sem dependência de Google Fonts).
- **Paleta de dados validada** contra a superfície `#0b1324`: até 3 séries categóricas (`#338ced`, `#e76624`, `#00a888`) e escala ordinal de propensão (`#1757ac → #cce3fd`), aprovadas em separação para daltonismo e contraste.
- **Status reservado** (bom/atenção/sério/crítico) sempre com ícone + rótulo, nunca só cor.
- Todo gráfico tem tooltip ao passar o mouse; a matriz 2×2 tem visão em tabela.
- Os números do Cockpit e do Twin saem do mesmo motor (`simulate(DEFAULT_INPUTS)`), então o que aparece no board é o mesmo que a Controladoria audita.

## Próximos passos de integração

1. Trocar `lib/data.ts` por chamadas à API (FastAPI) com React Query/SWR.
2. Player: ligar `<audio>` real (URL assinada S3 `sa-east-1`) ao relógio do `DualWaveform`.
3. Co-Pilot: endpoint de streaming (SSE) que devolve `answer`, `sql`, `rows` e `citations` no mesmo shape de `CopilotAnswer`.
4. Flow: o disparo real e a assinatura HMAC ficam no backend; o frontend só exibe a trilha.
5. Auth (SSO/OIDC) e RBAC por persona (CFO, COO, Ops, Ouvidoria).

## Capturas

![Cockpit BAU](docs/cockpit.png)
![TACTUS Twin](docs/twin.png)
