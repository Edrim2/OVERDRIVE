# OVERDRIVE SIM

> **Simulador automotivo de mundo aberto** — física de nível simulador (referência de *tipo de sistema*: Assetto Corsa), para **navegador (GitHub Pages) + PC + Android**. Todo o código e assets são escritos do zero.

![CI](https://github.com/Edrim2/OVERDRIVE/actions/workflows/ci.yml/badge.svg)

## Visão

Criar um simulador automotivo com física veicular convincente (sem arcade): modelo de pneu tipo Pacejka com temperatura/pressão/desgaste, suspensão com geometria real, transferência de carga, superfícies e clima, motor/diferencial/freios térmicos, dano e feedback de direção.

## Roadmap (etapas)

| Etapa | Escopo | Status |
|---|---|---|
| **1** | Estrutura, Vite, ESLint, CI, testes, docs | ✅ **em andamento** |
| **2** | Corpo rígido 6 DOF, controles (teclado/pad/touch), parâmetros do carro em JSON | ⬜ |
| **3** | Pneu (Pacejka + térmico/pressão/desgaste), suspensão McPherson/eixo, transferência de carga | ⬜ |
| **4** | Superfícies, clima, chuva/aquaplanagem, evolução da pista (borracha) | ⬜ |
| **5** | Motor/câmbio/diferencial, freios+fading, dano, painel, som, feedback de direção | ⬜ |

Detalhes de cada etapa: [`docs/arquitetura.md`](docs/arquitetura.md).

## Rodando localmente

```bash
npm install
npm run dev        # servidor de desenvolvimento (Vite)
npm test           # testes automatizados (Node, sem navegador)
npm run lint       # ESLint
npm run build      # build de produção em dist/
npm run sim        # métricas headless da ficha técnica
```

## Controles (atual)

| Ação | Teclado |
|---|---|
| Acelerar / frear | W ↑ / S ↓ |
| Direção | A ← / D → |
| Drift (handbrake) | Espaço |
| Câmera | C |
| Reset | R |

*Controles touch (volante virtual + pedais) e gamepad/volante chegam na Etapa 2.*

## Estrutura

```
├─ index.html            # app raiz (sim)
├─ src/
│  ├─ main.js            # bootstrap
│  ├─ core/              # Engine (loop de passo fixo)
│  ├─ physics/           # FÍSICA PURA — sem DOM/Three, testável em Node
│  │  ├─ chassis/ tires/ suspension/ drivetrain/
│  │  └─ brakes/ aero/ surfaces/ damage/
│  ├─ input/ render/ ui/ vehicles/
├─ public/
│  ├─ cars/hatch.json    # ficha técnica (parâmetros em JSON)
│  └─ legacy/            # demo da Fase 1 (arquivada, preservada)
├─ tests/                # node:test
├─ tools/sim-runner.js   # cenários headless
└─ docs/arquitetura.md   # plano de arquitetura
```

## CI/CD

Cada push roda **lint → test → build**; pushes em `main` publicam automaticamente no **GitHub Pages**.

## Lições da Fase 1 (física arcade, arquivada)

O código em `public/legacy/` passou por 3 bugs clássicos que motivam os testes automatizados (documentados em `docs/arquitetura.md`):

1. Iteração de raycast instável → **falsos contatos** lançavam o carro;
2. Torque da suspensão **não acumulado** (`crossVectors` sobrescrevia) → o carro capotava ao acelerar;
3. Altura do centro de gravidade mal derivada (0,92 m em vez de 0,52 m) → transferência de carga absurda.

## Licença

[MIT](LICENSE)
