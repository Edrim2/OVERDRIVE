# PROGRESS — OVERDRIVE SIM

> Status: ⬜ pendente · 🟡 em andamento · ✅ concluído · ❌ reprovado no critério.
> Regra de ouro: antes de cada item, plano com entradas, saídas, equações, testes e custo de CPU/GPU/memória. Ao concluir, atualizar este arquivo + testes/gráficos e **parar e aguardar confirmação**.

## Convenções rápidas

- SI internamente; interface converte (km/h, psi, °C).
- Passo base **500 Hz**; pneus/suspensão em subpasso **1 kHz**; painel 25 Hz.
- Determinismo: PRNG com semente, sem relógio de parede na física.
- Cada parâmetro: unidade + fonte ou marcação **(estimado)**.

## Entregas concluídas

| Item | Data | Resultado |
|---|---|---|
| Base (Etapa 1): Vite + ESLint + CI + testes + Pages | 2026-12-15 | ✅ 15/15 testes, CI verde, https://edrim2.github.io/OVERDRIVE/ |
| Tela inicial estilo jogo | 2026-12-15 | ✅ menu Jogar/Garagem/Config/Créditos, navegação teclado |
| Release v0.1.0 | 2026-12-15 | ✅ https://github.com/Edrim2/OVERDRIVE/releases/tag/v0.1.0 |

## Fase 2 — Física realista (acelerada: núcleo mínimo p/ telemetria primeiro)

Ordem da Fase 2 aprovada: 1 Pneus → 2 Superfícies → 3 Suspensão → 4 Corpo rígido → 5 Motor → 6 Transmissão → 7 Freios → 8 Aero → 9 Direção/FFB → 10 Eletricidade/Painel → 11 Dano → 12 Modelos → 13 Som.

| # | Subsistema | Status | Frequência | Testes | Métricas |
|---|---|---|---|---|---|
| 0 | Base | ✅ | — | 15/15 | — |
| 1 | Pneus | ⬜ | 1 kHz | — | — |
| 2 | Superfícies, clima, lâmina d'água | ⬜ | 1 kHz | — | — |
| 3 | Suspensão e cinemática | ⬜ | 1 kHz | — | — |
| 4 | Corpo rígido | ⬜ | 500 Hz | — | — |
| 5 | Motor | ⬜ | 500 Hz | — | — |
| 6 | Transmissão | ⬜ | 500 Hz | — | — |
| 7 | Freios | ⬜ | 500 Hz | — | — |
| 8 | Aerodinâmica | ⬜ | 500 Hz | — | — |
| 9 | Direção e feedback | ⬜ | 500 Hz | — | — |
| 10 | Eletricidade e painel | ⬜ | 25 Hz | — | — |
| 11 | Dano e falhas | ⬜ | event-driven @500 Hz | — | — |
| 12 | Modelos de carro (5 JSONs) | ⬜ | — | — | — |
| 13 | Som | ⬜ | callback de áudio | — | — |

### Fase 2 acelerada — Item A (núcleo mínimo p/ telemetria) — 🟡 em andamento (base restaurada)

**Base:** estado 22/23 restaurado (opção 2 ΣF+atraso-1-passo descartada por oscilação; alterações preservadas em `/tmp/overdrive-wip-opcao2/`). `main` restaurada ao estado do item (a) (D4 e subpasso 4/3 do item b fora da `main`).

**Status real (atual):**
- (a) Pacejka `|F| ≤ μ*Fz*(1+ε)` — **FECHADO** (`tests/pacejka.test.js` passa).
- (b) integração roda estável — **ABERTO**. D4 (semi-implícita dFx/dκ) testada: melhora com transferência OFF (speed 6,4%) mas não fecha ≤1%; com transferência ON piora/bifurca; estabilidade 60 s regrediu com D4. D4 preservada em branch local `wip/item-b-d4` (commit `fac92ca`), fora da `main`.
- Convergência interna 500×1000 Hz (aceleração, estado item a, transferência ON): **58,4% speed** (0→5 s) e **70,7%** na janela tardia 1→5 s (regime bifurca: 1000 Hz wheelspin κ=1,0; 500 Hz aderência) — não é só arranque.
- `main`: lint verde, `npm test` **23/24** (único fail = golden test esperado). **Estabilidade 60 s PASSA** na `main`.
- (c) acoplamento transferência↔forças (fonte da transferência) — **APROVADO para iniciar (somente fonte da transferência Δv/dt → ΣF/m)**. Plano abaixo; nenhuma mudança aplicada ainda.

**Falha atual:** convergência interna aceleração 58% (transferência por Δv/dt, atraso 1 passo, defeito D2) + golden desatualizado (recaptura só Etapa 4).

#### Critérios reais (aprovados para fechamento)
- **Convergência interna (prova real):** passo interno 500 Hz × 1000 Hz nas grandezas do HUD: `speedKmh, rpm, gear, gLong, gLat, yawRate` e por roda `normalForceN, slipKappa, slipAlpha`. Meta: diferença relativa ≤ 1% quando |ref| > ε; absoluta ≤ ε quando |ref| próximo de zero. (Convergência externa dt×dt/2 removida como prova.)
- **Pneu:** `|F| ≤ μ*Fz*(1+ε)` em todo o intervalo de escorregamento (combinado). Teste unitário.
- **Estabilidade 60 s:** sem NaN, sem divergência, **sem cap de 18000 N**.
- **Clamp N_min:** zero ativações nos cenários nominais (repouso, aceleração, frenagem, direção). Direção: causa investigada antes de aceitar.
- **Frenagem 100→0:** max δN por passo informado e sem crescimento acumulado.
- **Transferência longitudinal:** `|ΔN_long| ≤ μ*ΣN_i*h/L` com `ΣN_i` medido no passo.
- **gLong:** sinal correto nos dois sentidos (aceleração para frente > 0, frenagem < 0).

#### Plano de correção (ordem)
1. **Pacejka (a):** normalizar D para que `|F_comb| ≤ μ*Fz*(1+ε)` em todo escorregamento. Teste unitário.
2. **Integração da roda (b):** subpasso interno fixo + integração estável (semi-implícita/iteração no subpasso) para ω/κ/Fx. Sem atraso de 1 passo.
3. **Acoplamento transferência↔forças (c):** resolver sem atraso (iteração de ponto fixo dentro do passo, N_max iterações e critério de convergência declarados; reportar iterações médias). Sem filtro sintético.
4. **Sinal gLong (d):** convenção explícita (aceleração para frente = positiva) + teste nos dois sentidos.
5. **Clamp N_min (e):** medir ativações por cenário; corrigir causa (não esconder perda de força).
6. **Estabilidade 60 s (f):** passar sem cap e sem NaN após (a)-(e); se falhar, reportar causa antes de mexer no cap.
7. **Remendos (g):** remover os desnecessários após (a)-(f); registrar o que saiu e por quê.

#### Remendos atuais (registrados)
| Remendo | Motivo | Prazo/saída |
|---|---|---|
| Transferência de carga sintética por aceleração (Δv/dt) | Suspensão desacoplada do CG; fonte ruidosa (causa do overflow anterior) | Substituir por ΣF resolvido no passo (item c) sem Δv/dt; remover na Etapa 2 completa |
| Anti-creep (zera v < 0,3 m/s com freio) | Motor em marcha mantém creep | Etapa 3 (embreagem/ralenti) |
| Boost freio mínimo 8000 N·m | Spec 2000 N·m insuficiente p/ modelo mínimo | Etapa 3 (freio por roda/ABS calibrado) |
| Damping angular seletivo + clamp atitude/ω | Estabilidade numérica 6-DOF desacoplado | Etapa 2 |
| Damping vertical (`pow(0.0001,dt)`) | Sem pneu vertical | Etapa 2 |
| Cap suspensão 18000 N (SuspensionCorner) | Guarda de compressão; irrelevante para o NaN (C) | Avaliar remoção no gate (f)/(g) |

#### Definição de pronto do Item A
Todos os gates acima passam, suíte 23/23, lint verde, golden recapturado com justificativa (tabela antiga×nova, tol 0,5%), sem remendo novo. Só então Item A fechado.

## Fase 3 — HUD celular, mapa montanhoso, som e interiores

Escopo completo em `docs/fase3.md`. Ordem de entrega:

1. Telemetria única e eventos.
2. HUD para celular e controles touch.
3. Interior do hatch, depois os demais carros.
4. Som do motor do primeiro carro, depois escape, transmissão e pneus.
5. Piloto do mapa: setor 3 km × 3 km.
6. Ambiente sonoro, mixagem e espacialização.
7. Expansão do mapa, vegetação, clima, dia e noite.
8. Interiores e sons dos demais carros.

Críticos de aprovação consolidados (legível a 40 cm em 6", dois polegares sem trocar a mão, sem controle cobrindo instrumentos, alertas com volume baixo; 30–60 fps; latência toque→visível < 100 ms; latência acelerador→som < 80 ms; etc.).

---

## Fase 4 — Oficina e modificações dos carros (APK Android)

Escopo completo em `docs/fase4.md`. Plataforma: APK via Capacitor (stack web mantida — justificativa no plano). Todas as peças do carro aparecem na oficina; se não existe no carro, aparece indisponível com motivo.

**Pendências do escopo recebido:**
- [ ] Parte 8 item 7 texto cortado ("Interior, pintura, vinil e carroc…") — aguardando resto.
- [ ] "Três testes que mostram se a oficina está certa:" — mensagem cortada, aguardando os 3 testes.

---

## Registro de mudanças

- 2026-12-15: base (Etapa 1) concluída — CI verde, Pages no ar, 15 testes.
- 2026-12-15: tela inicial estilo jogo + release v0.1.0.
- 2026-12-15: planos Fase 3 e Fase 4 registrados em `docs/fase3.md` e `docs/fase4.md`; plano acelerado da Fase 2 apresentado (aguardando confirmação).
