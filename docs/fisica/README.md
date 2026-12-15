# Física — convenções, fontes e critérios

## 1. Convenções

- **Unidades:** SI em todo o código (m, kg, s, N, N·m, rad, K, Pa). Só a **interface** converte: km/h, psi, °C.
- **Determinismo:** mesma semente + mesmas entradas ⇒ mesmo resultado. PRNG próprio (xoshiro256++ semeado); nada de `Date.now()`/`Math.random()` na física; séries temporais (vento, ruído de pista) derivam da semente.
- **Integração:** passo fixo. Frequências:

  | Subsistema | Frequência | Justificativa |
  |---|---|---|
  | Pneus, superfícies, suspensão | **1000 Hz** | rigidez do contato e do amortecedor exige dt ≤ 1 ms (rigidez de mola de roda ~200 N/mm ⇒ ω_n ≈ 110 rad/s; dt·ω ≈ 0,11 estável com margem p/ batentes) |
  | Corpo rígido, motor, transmissão, freios, aero, direção | **500 Hz** | dinâmica de massa suspensa (~1–15 Hz) e motor bem resolvida; dt = 2 ms |
  | Eletricidade/painel | **25 Hz** | grandezas lentas (temperaturas, SOC) |
  | Dano | event-driven (checagem a 500 Hz) | só em impactos |
  | Som | callback de áudio (fora da física) | — |
  | Render | rAF independente | nunca altera o passo da física |

- **Modos:** *Realista* (tudo acima) e *Leve* (pneu simplificado 200 Hz, suspensão 250 Hz, térmico desligado) — troca em tempo de execução.
- **Sem engine de física genérica** para pneu/suspensão/motor/transmissão/freios. (Nenhuma está no projeto; colisão de objetos do mundo também é nossa — heightfield + pontos de contato.)

## 2. Fontes

| Fonte | Uso |
|---|---|
| Milliken & Milliken, *Race Car Vehicle Dynamics* | suspensão, geometria, barras, aerodinâmica de corrida |
| Gillespie, *Fundamentals of Vehicle Dynamics* | dinâmica longitudinal/lateral, transferência de carga, frenagem |
| Heywood, *Internal Combustion Engine Fundamentals* | motor valor médio, eficiência volumétrica, atrito (Chen-Flynn), térmico |
| Pacejka, *Tire and Vehicle Dynamics* | Magic Formula 5.2/6.x, combined slip, Mz, relaxação |
| Fórmula de Horne (SAE) | aquaplanagem: v_crit ≈ 10,35·√(p_psi) km/h ≈ 94 km/h @ 32 psi |
| Fichas técnicas públicas | potência/torque/relações dos arquétipos |
| — | sem dados/assets de jogos comerciais |

## 3. Política "fonte vs estimado"

Todo parâmetro em JSON/docs declara: `{"value": X, "unit": "...", "source": "Milliken&Milliken, tab. 8-3"}` ou `"source": "estimado"` + justificativa curta (classe do veículo, faixa publicada, calibração por teste). Parâmetros **estimado** são listados no fim de cada `docs/fisica/NN-*.md`.

## 4. Critérios de aceitação (testes obrigatórios)

| Teste | Limiar | Justificativa do limiar |
|---|---|---|
| Conservação de energia (arrasto/rolamento/dissipação desligados) | erro ≤ **0,5%** em 60 s | integrador semi-implícito é dissipativo; 0,5% pega bugs de torque (ex.: os da Fase 1) sem falso positivo de arredondamento |
| Convergência (dobrar as frequências) | variação ≤ **1%** em: distância de frenagem, g lateral estável, 0–100 | método 1ª ordem com dissipação forte; 1% = ordem esperada de erro ao halvar dt |
| Sensibilidade | + pressão ⇒ μ muda na direção da curva; CG ↑ ⇒ mais rolamento/oversteer; amortecedor ↑ ⇒ menos oscilação | qualitativo + monotonicidade |
| Sub/sobre-esterço | consistente com distribuição de peso e rigidez diant./tras. | gradiente de esterço com sinal correto |
| Térmico do pneu | sobe sob carga, cai solto | monotonicidade |
| Motor | pico de torque na rpm da ficha (±2%), marcha lenta 700–900 rpm estável 60 s | ficha + item 14 |
| Fading | perde >25% de torque após séries em descida; recupera ao esfriar | faixa de operação publicada de pastilha |
| Estabilidade | 10 min (300 000 ticks) sem NaN, \|v\| < 150 m/s, \|ω\| < 20 rad/s, penetração ≤ 5 cm | integridade numérica |
| Golden tests | 1 execução de referência por modelo; regressão > **0,5%** falha | detecta mudança acidental de parâmetro |

## 5. Índice dos subsistemas

| Arquivo | Subsistema | Status |
|---|---|---|
| `01-pneus.md` | Pacejka, térmico, pressão, desgaste, perfis | ⬜ |
| `02-superficies.md` | mapas, borracha, água/Horne, clima, vento | ⬜ |
| `03-suspensao.md` | hardpoints, cinemática, mola/amortecedor/batente, ARB | ⬜ |
| `04-corpo-rigido.md` | 6 DOF, inércia, massas, combustível | ⬜ |
| `05-motor.md` | valor médio, coletor, Chen-Flynn, térmico, partida, vibração, turbo | ⬜ |
| `06-transmissao.md` | embreagem, caixa, diferencial, eixo torsional | ⬜ |
| `07-freios.md` | hidráulica, μ(T,p,v), disco 2 camadas, ABS | ⬜ |
| `08-aero.md` | tabelas Cd/CL(β, altura), efeito solo, vento | ⬜ |
| `09-direcao.md` | cremalheira, assistência, FFB pela física, kickback | ⬜ |
| `10-eletrica.md` | bateria/alternador, alertas, instrumentos | ⬜ |
| `11-dano.md` | componentes %, ZDC, efeitos na física | ⬜ |
| `12-modelos.md` | 5 arquétipos JSON + schema | ⬜ |
| `13-som.md` | motor por ordem, pneu, vento, ABS | ⬜ |
