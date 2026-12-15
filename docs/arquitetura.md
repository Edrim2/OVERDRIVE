# OVERDRIVE SIM — Arquitetura

> Plano vivo do projeto. Aprovado em 2026-03; atualizar a cada etapa concluída.

## 1. Decisões

| Item | Decisão |
|---|---|
| Stack | **Three.js + Vite + JavaScript** (ES modules) — render separado da física |
| Física | Escrita do zero, módulo **puro** (sem DOM/Three) → roda em Node nos testes |
| Plataforma | **Navegador (GitHub Pages) + PC + Android** desde o início |
| Hardware alvo (Android) | Snapdragon 880+, 8 GB RAM — sem otimização para aparelho fraco; passo fixo de 400 Hz mantido |
| Carro de referência | Hatch leve de rua, FWD, ~1020 kg |
| Referência de sensação | Assetto Corsa (só como referência de *tipo* de sistema — nada copiado) |

## 2. Ficha técnica (`public/cars/hatch.json`)

| Parâmetro | Valor |
|---|---|
| Massa / distribuição | 1020 kg · 61% dianteiro |
| Entre-eixos / via / CG | 2490 mm · 1500/1490 mm · **520 mm** |
| Motor | 145 cv @ 6200 rpm · 191 N·m @ 3000–3500 · corte 6500 rpm |
| Câmbio | 6 marchas 3.46/1.94/1.35/1.03/0.84/0.70 · final 4.06 · ré 3.40 |
| Pneu | 205/45 R17 (raio rolamento 0,308 m) · ótimo ≈ 2,3 bar quente |
| Suspensão | McPherson diant. 130 mm · eixo de torção tras. 140 mm |
| Aerodinâmica | Cd 0,32 · A 2,1 m² · sem downforce relevante |
| Freios | 280 mm diant. ventilado · bias 65/35 |

Os JSONs são validados por `tests/car-spec.test.js` (schema mínimo + plausibilidade).

## 3. Camadas

```
UI / HUD / Painel / Apps
Input (teclado/pad/volante/touch) · Audio (Web Audio) · Render (Three.js)
┌──────────────────────────────────────────────┐
│ SIM LOOP — passo fixo 400 Hz · render 60 fps │
├──────────────────────────────────────────────┤
│ physics/ (PURO, testável em Node)           │
│ Chassis 6-DOF · Pneus · Suspensão · Drivetrain│
│ Freios · Aero · Superfícies/Clima · Dano      │
├──────────────────────────────────────────────┤
│ Dados: JSON (carro, pista, superfícies)      │
└──────────────────────────────────────────────┘
```

**Princípios:** física não importa Three.js; parâmetros em JSON; fórmulas comentadas no código; cada subsistema é uma classe pequena com `update(dt, state)`.

## 4. Especificação por subsistema

### 4.1 Pneu (prioridade — Etapa 3)

Magic Formula (Pacejka), por eixo:

```
F0(s) = D · sin( C · atan( B·s − E·(B·s − atan(B·s)) ) )
D = μ(Fz) · Fz          (pico)
μ(Fz) = μ0 · (1 − k_load·(Fz − Fz_ref)/Fz_ref)     sensibilidade à carga
α = atan(v_lat/|v_long|)     κ = (ω·R − v_long)/|v_long|
```

- **Slip combinado:** normaliza σx, σy = F0/D, usa σ = √(σx²+σy²) → elipse de atrito.
- **Temperatura:** 3 zonas (centro/bordo) por pneu; aquecimento ∝ potência de escorregamento; resfriamento ∝ v, T_ar, T_pista; janela ideal 80–111 °C → fora dela o μ cai.
- **Pressão:** curva μ vs pressão com pico na ótima; afeta calor e forma do contato.
- **Desgaste:** ∝ energia dissipada; reduz μ e altera térmica.
- **Água/aquaplanagem:** μ colapsa quando profundidade da água > sulcos(v).
- **μ efetivo = μ₀ · f(temp) · f(pressão) · f(desgaste) · f(superfície) · f(água).**

### 4.2 Chassi (Etapa 2)

```
v̇ = F_total/m ;  ẋ = v
ω̇ = I⁻¹·(τ_total − ω×(I·ω))      (I no corpo; conversão p/ mundo)
q̇ = ½·(ω_quat ⊗ q)
```

Passo fixo h = 1/400 s, semi-implícita. Colisão por pontos de contato (cantos + envelope das rodas) → penalidade/mola → energia > limiar ⇒ dano.

### 4.3 Suspensão (Etapa 3)

```
F = mola(x) + amortecedor(ẋ)   [curvas DIFERENTES compressão/extensão]
    + batente_progressivo(max(0, x − x_lim))
    ± barra_estabilizadora(x_L − x_R)
γ = γ0 + k_camber·x            (McPherson: camber com o curso)
toe = toe(x)                   (eixo de torção: convergência com o curso)
```

- Transferência de carga surge das forças nas suspensões (momento F·h_cg).
- Torque de auto-alinhamento Mz → feedback do volante.

### 4.4 Drivetrain (Etapa 2–5)

- Motor: curva T(rpm) interpolada do JSON, inércia, limitador com corte, freio-motor.
- Câmbio: T_roda = T_motor · razão · final · η; troca com corte de torque.
- Diferencial: aberto / bloqueado / LSD (preload + rampas power/coast, limitado por Δω).
- Layout FWD (ficha) — arquitetura aceita RWD/AWD.

### 4.5 Freios (Etapa 5)

- Distribuição fixa + balanço dinâmico.
- Térmico: Ṫ = (P − h(T − T_ar))/(m·c); **fading** acima da faixa ideal (300–500 °C).
- ABS/TC opcionais e configuráveis.

### 4.6 Aero (Etapa 2)

```
F_drag = ½·ρ·Cd·A·v² ;  F_down_eixo = ½·ρ·Cl_eixo·A·v²
ρ = 1.225·(288/T_ar)·(p/1013)
```

Dano altera Cd/Cl; altura do chassi eixo afetam Cl (ground effect simples).

### 4.7 Superfícies e clima (Etapa 4)

- Tabela: asfalto seco/molhado, zebra, grama, terra, cascalho, areia → μ, resistência à rolagem, vibração, cedência.
- Evolução: μ_local = μ·(1 + Δμ·borracha) — cresce com voltas/tráfego.
- Chuva crescente na sessão → profundidade de água → aquaplanagem.
- T_ar/T_pista afetam térmica dos pneus e μ.

### 4.8 Direção/FFB, dano, áudio, painel (Etapa 5)

- FFB = Mz (trail mecânico) + demora + amortecimento; some ao escorregar.
- Dano: deformação visual + degradação (Cd, potência, alinhamento).
- Áudio: camadas motor (rpm×carga), pneu (slip), vento (v), freio, impacto — Web Audio.
- Painel: velocímetro, RPM, marcha, temps (pneu/freio/motor), combustível, alertas.

## 5. Etapas de entrega

| Etapa | Escopo | Pronto quando |
|---|---|---|
| 1 | Repo, Vite, ESLint, CI, README, docs, scaffolds | CI verde (lint+test+build) |
| 2 | Corpo rígido + pneus simplificados + controles + JSON + HUD debug | testes de estabilidade/aceleração/freagem verdes |
| 3 | Pacejka completo + térmico/pressão/desgaste + suspensão + transferência | curva × referência, skidpad g, frenagem 100–0 |
| 4 | Superfícies + pista + borracha + clima/chuva | μ por superfície, aquaplanagem, evolução |
| 5 | Motor/câmbio/diff + freios + dano + painel + som + FFB | 0–100 vs ficha, fading, dano, áudio |

Regras: commits pequenos com mensagens claras; CI verde antes da próxima etapa; fórmulas comentadas.

## 6. Estratégia de testes

- **Unidade:** Pacejka (pontos de referência + monotonicidade), elipse combinada, sensibilidade à carga, camber, torque split do diff, curva do motor, fading, μ por superfície, schema do JSON.
- **Integração headless (`tools/sim-runner.js`):** distância de frenagem, 0–100, skidpad, gradiente de sub/sobre-esterço, conservação de energia, fuzz de estabilidade (10⁶ passos sem NaN).
- Física idêntica no Node e no navegador → mesmos testes nos dois.

## 7. Lições da Fase 1 (`public/legacy/`)

Três bugs reais corrigidos na fase arcade — regressão coberta pelos testes:

1. **Raycast instável:** a iteração `t = (origin.y + down.y·t − h)/(−down.y)` oscila entre A e 0; o clamp `t<0→0` capturava o zero por arredondamento → **falso contato a 1,87 m de altura** → mola no fim de curso → lançamento. Correção: Newton `t = (origin.y − h(p_n))/(−down.y)` com tolerância.
2. **Torque não acumulado:** `T.crossVectors(...)` **sobrescreve** o torque em vez de somar (e a suspensão não contribuía) → sem torque restaurador, o carro capotava ao acelerar. Correção: `T.add(tq.crossVectors(...))` em todas as forças, incluindo a suspensão aplicada no ponto de contato.
3. **Altura do CG:** a geometria da suspensão derivou CG a 0,92 m (deveria ser 0,52 m) → transferência de carga `F·h/L` absurda, dianteira levantava. Correção: `comHeight = −0,08` (apoio da suspensão acima do CG).

## 8. Riscos

- **Volante no navegador:** Gamepad API limitada → curvas/zona morta configuráveis; WebHID opcional.
- **Multplayer futuro:** passo fixo + determinismo → lockstep/replay.
- **Android:** testes manuais no aparelho documentados por etapa (CI não cobre dispositivo).
