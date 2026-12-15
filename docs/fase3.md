# Fase 3 — HUD celular, mapa montanhoso, som e interiores

> Escopo recebido em 2026-12-15. Dependência: telemetria da Fase 2 (a física nunca depende destes sistemas).
> Regras da Fase 2 mantidas: PROGRESS.md, /docs, SI, determinismo, testes, versões Realista/Leve por item, pausa entre itens.

## Referências de estilo (guia visual/sonoro apenas)

- BeamNG.drive (mapa, sensação de condução) · paisagens dos Apeninas e Alpes italianos.
- **Proibido copiar** mapas, texturas, modelos, sons, código ou interface de jogos comerciais.
- Fontes permitidas: dados públicos (SRTM, Copernicus DEM, OpenStreetMap) com atribuição; sons CC0/CC-BY com atribuição; material próprio.
- [`LICENCAS.md`](../../LICENCAS.md) lista origem + licença de cada dado/textura/som externo.

## Ordem de entrega (aprovada)

1. Telemetria única e eventos.
2. HUD para celular e controles touch.
3. Interior do hatch, depois os demais carros.
4. Som do motor do primeiro carro, depois escape, transmissão e pneus.
5. Piloto do mapa: setor 3 km × 3 km.
6. Ambiente sonoro, mixagem e espacialização.
7. Expansão do mapa, vegetação, clima, dia e noite.
8. Interiores e sons dos demais carros.

**Para cada item:** plano (entradas, saídas, testes, custo CPU/GPU/memória) → execução → PROGRESS.md + testes/gráficos/capturas/vídeo curto em celular paisagem → **pausa p/ confirmação**. Critério reprovado ⇒ não avance: explicar e propor mudança. Commits por item. Listar estimado vs licença livre vs criado do zero.

## Resumo por parte

### Parte 1 — HUD para celular
- **1.1** Paisagem obrigatória (aviso em retrato sem travar), áreas seguras (insets), controles no alcance do polegar, instrumentos no topo/canto oposto, modo canhoto, alvos ≥ 48 dp (área de toque > desenho).
- **1.2** Direção: slider com retorno ao centro **ou** inclinação (acelerômetro/gyro) com calibração/zona morta/curva; pedais analógicos (força ∝ distância ao centro, curva configurável); embreagem (manual); câmbio auto/manual/paddles; botões: freio de mão, faróis, setas, buzina, câmera, recuperar, pausa; haptic (colisão, troca, ABS, slip, derrapagem, intensidade configurável); cada controle reposicionável/redimensionável/opacidade, salvo no aparelho.
- **1.3** Velocímetro digital (km/h ou mph), conta-giros em arco com vermelho piscando, marcha (auto: em uso), motor/combustível/óleo, temp+pressão dos 4 pneus com cor pela janela ideal, luzes de alerta (óleo, bateria, temp, ABS, mão, alto, setas, TC…), cronômetro volta/sessão, altitude e inclinação (%), bússola e minimapa.
- **1.4** Avisos: curva à frente (direção+distância), descida longa (fading), pista molhada, saída da pista, pneu furado, superaquecimento, dano; rota p/ marcador (linha no minimapa + distância).
- **1.5** Minimapa circular (norte fixo ou girando com o carro; relevo sombreado, estradas por classe, carro, destino); mapa cheio com zoom por gesto, marcadores, legenda, curvas de nível; modo exploração (só estradas percorridas).
- **1.6** Fluxo: inicial → seleção de carro → mapa → clima → loading com dicas; pausa com ajustes rápidos; config separada (controles, sensibilidade, gráficos, áudio por categoria, HUD tamanho/cor/opacidade, acessibilidade); textos ≥ 14 sp, contraste ≥ 4,5:1.
- **1.7** Acessibilidade: alto contraste, daltonismo sem depender de vermelho/verde, ícone sempre com texto/forma diferente, desligar vibração, reduzir animações, legendas p/ sons importantes.
- **1.8** Desempenho: HUD em camada própria (canvas/overlay), sem reflow de DOM por quadro; só atualiza valores mudados com interpolação; 60 fps alvo, 30 fps mínimo com redução automática; latência toque→visível < 100 ms (medida).
- **1.9** Plataforma: tela cheia, wake lock durante corrida, prevenção de gestos do sistema; pausa ao minimizar/ligação/perda de foco; APK: vibração, áudio baixa latência, orientação nativa.
- **1.10 Critérios:** nenhum controle cobre velocímetro/conta-giros/estrada à frente; legível a 40 cm em 6"; controles principais acessíveis com os dois polegares sem trocar a mão; alertas sonoros+vitais funcionam com volume baixo.

### Parte 2 — Mapa montanhoso (estilo italiano)
- **2.1** Vales com rios, encostas íngremes, serpentinas, aldeias de pedra com campanário, vinhedos em socalcos, oliveiras/castanheiros/pinheiros/carvalhos, pontes antigas, túneis, desfiladeiros. Paisagem **fictícia** (sem lugar real exato).
- **2.2** Heightmap: DEM público (SRTM/Copernicus, atribuição) **ou** procedural (fractal + erosão hidráulica/térmica) — escolher e justificar. 1 unidade = 1 m; vales ≈ 200 m, picos > 1800 m; ≥ 30×30 km com streaming por setores; mapas de normais/declividade p/ vegetação, estradas, rochas; rocha exposta em declividade alta.
- **2.3** Estradas: splines sobre o terreno seguindo curvas de nível; inclinação máx. realista (ex.: 12%), raio mínimo, superelevação; corte/aterro, muros; guarda-corpos, muretas, marcações, placas, sinalização; pontes/viadutos/túneis; secundárias de terra e cascalho; desgaste (remendos, rachaduras, poças, buracos).
- **2.4** Vegetação/biomas por altitude: vales (campos, pomares, ribeirinhas), encostas (bosques mistos, castanheiros, carvalhos, pinheiros), terraços (vinhedos/oliveiras nas curvas de nível), topo (pastagens, rochas, arbustos, neve opcional). Instancing, LOD, billboards, densidade configurável.
- **2.5** Água: rios com fluxo (sobem com chuva), lagos alpinos, pequenas represas, cachoeiras (partículas+som); travessia rasa perde aderência (e opcionalmente afoga o motor).
- **2.6** Aldeias: pedra e telha, ruas estreitas, praças, fontes, igrejas; campanários com sinos em horários; muros de pedra seca, cercas, portões, pontes; postos, oficinas, mirantes; **colisão com todas as estruturas**.
- **2.7** Clima/dia-noite: posição solar real, sombras longas, luz dourada no entardecer; névoa matinal nos vales; nuvens com sombra; chuva molha asfalto → poças → rios ↑ → aquaplanagem (Fase 2); neve opcional em altitude.
- **2.8** Superfícies por região (asfalto, terra, cascalho, grama, rocha, lama, água) usadas por física+som+visual; grade/textura em streaming.
- **2.9** Streaming/LOD/orçamento: chunks 256 m, LOD 0–4, carga em Web Worker; impostores p/ montanhas/florestas distantes; atlas com limite de memória de textura (ex.: 256 MB); 30 fps estáveis em aparelho médio; visão padrão 3 km (configurável); medir tempo de carregamento por chunk.
- **2.10 Piloto primeiro:** setor 3 km × 3 km com vale, aldeia, estrada de montanha, rio e bosque. Expandir só após aprovação em estilo, desempenho e física.
- **2.11 Critérios visuais do piloto:** declividade > ~35% mostra rocha/vegetação rala (nunca grama uniforme); estradas seguem o relevo com muretas/guarda-corpos em precipício; cada vale tem rio/córrego + ≥ 1 ponte; aldeias em encostas/cumes (não no fundo plano); vegetação acompanha altitude (oliveiras/vinhedos baixos e terraços, castanheiros/carvalhos no meio, pinheiros/pastagens no alto — orientativo); paleta terra/verde-oliva/pedra sem saturação exagerada; asfalto com desgaste e marcações imperfeitas; névoa azulada no horizonte.

### Parte 3 — Som
- **3.1** Motor: perfil em JSON (cilindros, ordem de disparo, harmônicos, resposta RPM×carga); síntese física (pulsos de combustão + ressonâncias admissão/escape) **ou** amostras em grade RPM×carga com crossfade; estados: lenta, aceleração, desaceleração, corte, carga pesada; estalos/pops no overrun.
- **3.2** Admissão/turbo/escape: timbres distintos, ressonâncias com rotação; assobio+sopro+blow-off; 3 escapes (original, esportivo, competição).
- **3.3** Transmissão/diferencial: whine ∝ rotação×carga; troca (sincronização+engate, manual≠auto); zumbido/ranger do diff em curva com carga.
- **3.4** Pneus/superfícies: rolamento por superfície e velocidade (asfalto liso/áspero, paralelepípedo, terra, cascalho, grama, lama, molhado); chiado ∝ escorregamento da física; respingos de água/cascalho.
- **3.5** Suspensão/freios/impactos: batente e impacto seco ∝ energia; ranger de buchas/carroceria; atrito de freio, pulsação ABS, judder; colisões por material (metal, plástico, madeira, pedra, vidro).
- **3.6** Vento/cabine: vento ∝ velocidade (janelas abertas ↑); cabine abafa o externo e destaca motor/interior; transição suave ao abrir janela/porta.
- **3.7** Ambiente: vento em árvores/campos (altitude, relevo), pássaros de manhã, insetos/cigarras no fim do dia/verão por bioma, rios/cachoeiras/lagos por distância, sinos em horários, chuva no teto e no asfalto, trovão distante, tráfego distante e cães em aldeias, noite com grilos/corujas, rádio opcional só com música livre.
- **3.8** 3D: atenuação por distância (ambiente e carros próximos), reverberação por lugar (túnel, vale, floresta, aldeia, campo), oclusão pelo relevo (rio atrás de colina abafado), Doppler em carros que passam.
- **3.9** Mixagem: limite de vozes mobile (ex.: 32) com prioridade p/ carro do jogador; ducking em buzina/sirene/alertas; compressor+limitador no mestre; níveis-alvo por categoria documentados; pico sem clipping, abaixo de 0 dBFS.
- **3.10** Web Audio no navegador; áudio nativo baixa latência no APK; ativar só após toque (aviso se bloqueado); pausar ao minimizar; Opus/AAC e streaming p/ longos; latência acelerador→som do motor < 80 ms (medida).
- **3.11 Critérios:** medir latência, CPU de áudio, pico, loudness; transição cabine↔exterior sem cliques; nº máximo de vozes sem queda; motor muda de timbre com carga (não só volume); escape sem loop perceptível em 10 s; ambiente sem padrão óbvio em 5 min; Doppler claro.

### Parte 4 — Interiores
- **4.1** Cabine por arquétipo: hatch (painel 3 saídas, cluster 2 ponteiros + tela pequena, volante 3 raios, bancos c/ cabeça, banco tras., console, alavanca), sedã (painel largo, tela no console, costuras, volante 4 raios, retrovisores int/ext), esportivo (cluster digital, volante achatado c/ botões, bancos esportivos, alavanca curta, gaiola visível), picape (painel alto, bancos largos, retrovisores grandes, degraus, alavanca da redutora), monoposto (cockpit aberto c/ halo, volante c/ displays, cinto 6 pontos, pedais, sem janelas).
- **4.2** Componentes funcionais: volante com ângulo real do esterço; pedais ∝ pedais; alavanca ∝ marcha; cinto com travamento; portas/maçaneta/janelas/retrovisores ajustáveis; para-sol, porta-luvas, piso, tapetes, forro; ajuste de banco salvo.
- **4.3** Instrumentos/iluminação: cluster com ponteiros animados + alertas ligados à telemetria; dia/noite (luz do painel, reflexos nos vidros, sombras do sol); PBR simples, atlas por carro (1024/2048 px).
- **4.4** Câmeras: interna com FOV e posição da cabeça configuráveis; olhar ao redor (gyro ou arraste); retrovisores em render-to-texture baixa resolução (menos frequência no mobile); troca suave int↔ext.
- **4.5** Vidros: chuva no para-brisa + limpador ∝ velocidade configurável; embaçamento úmido (opcional); reflexo do painel à noite; sujeira/respingos (opcional).
- **4.6** Custo: LOD reduzido quando câmera externa, completo só na interna; atlas e poucos draw calls; oclusão/culling; **registrar draw calls e triângulos com metas no plano**.
- **4.7** Interação: lê telemetria (esterço, pedais, marcha, RPM, velocidade, alertas); abrir porta, ajustar espelho, cinto, ignição, faróis.
- **4.8 Critérios:** painel/cluster legíveis na câmera interna sem zoom; volante sem atraso visível vs rodas; retrovisor reflete atrás com movimento coerente; nenhum reflexo/brilho impede leitura do cluster sob sol forte.

### Parte 5 — Carros e integração
- Cada carro da Fase 2 recebe interior + perfil de som + config de HUD; carro novo = só arquivos de dados (física, interior, som, instrumentos); um arquivo por carro com seções.

### Parte 6 — Arquitetura e testes
- Fonte única de telemetria (física) lida por HUD/som/interior/câmeras — **nenhum recalcula física**.
- Eventos desacoplados: colisão, troca de marcha, ABS, derrapagem, pneu furado, reset.
- Carregamento assíncrono (mapa, interior, sons) com pool de objetos (evitar GC frequente).
- Download total e 1º carregamento definidos no plano (ex.: 150 MB).
- Testes: HUD (latência, fps, legibilidade), mapa (fps, tempo de chunk, memória), som (latência, CPU, pico), interior (draw calls, triângulos).

### Critérios de aprovação por item (consolidados)
- HUD: sem controle cobrindo instrumentos/estrada; legível a 40 cm em 6"; dois polegares sem trocar a mão; alertas com volume baixo.
- Mapa (piloto): 2.11 acima.
- Som: 3.11 acima.
- Interior: 4.8 acima.
