# PROGRESS — Fase 2 (Realismo máximo)

> Atualizar a cada subsistema concluído. Status: ⬜ pendente · 🟡 em andamento · ✅ concluído · ❌ reprovado no critério.

## Convenções rápidas

- SI internamente; interface converte (km/h, psi, °C).
- Passo base **500 Hz**; pneus/suspensão em subpasso **1 kHz**; painel 25 Hz.
- Determinismo: PRNG com semente, sem relógio de parede na física.
- Cada parâmetro: unidade + fonte ou marcação **(estimado)**.
- Detalhes: [`docs/fisica/README.md`](docs/fisica/README.md).

## Status dos subsistemas

| # | Subsistema | Status | Frequência | Testes | Métricas |
|---|---|---|---|---|---|
| 0 | Base (repo, CI, cena, controles, painel) | ✅ | — | 15/15 CI verde | — |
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

## Testes de realismo (item 14)

| Critério | Alvo | Resultado |
|---|---|---|
| Conservação de energia (sem dissipação) | ≤ 0,5% em 60 s | — |
| Convergência (dobrar frequência) | ≤ 1% nas métricas-chave | — |
| Frenagem 100→0 (ABS, rua, seco) | 36–40 m | — |
| Skidpad rua (seco) | 0,8–1,0 g | — |
| Monoposto com downforce | > 2 g | — |
| μ rua em asfalto molhado | 0,5–0,7 | — |
| μ terra solta | 0,4–0,6 | — |
| Marcha lenta 4 cil. | 700–900 rpm estável | — |
| Aquaplanagem (Horne, 32 psi) | ≈ 94 km/h, perda gradual | — |
| Estabilidade | 10 min sem NaN/divergência | — |
| Golden tests (1 por modelo) | regressão ≤ 0,5% | — |

## Orçamento de CPU (ms por segundo simulado, estimado)

| Modo | Total alvo | Medido |
|---|---|---|
| Realista | ≤ 25 ms/s (~2,5% de 1 núcleo em tempo real) | — |
| Leve | ≤ 6 ms/s | — |

## Estimado vs fonte

- **Fonte:** literatura (Milliken & Milliken, Gillespie, Heywood), fórmulas públicas (Horne, Chen-Flynn, lei dos gases), estrutura da Magic Formula (Pacejka).
- **Estimado:** todos os numéricos sem publicação correspondente — hardpoints, coeficientes por carro, tabelas Cd/CL, coeficientes MF por perfil (calibrados p/ classe e validados pelos testes de referência).
- Lista detalhada por subsistema: em `docs/fisica/NN-*.md`.

## Registro de mudanças

- 2026-12-15: base (Etapa 1) concluída — CI verde, Pages no ar, 15 testes.
- 2026-12-15: plano da Fase 2 aprovado (diagnóstico + 13 subsistemas).
