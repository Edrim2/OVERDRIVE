# Fase 4 — Oficina e modificações dos carros (APK Android)

> Escopo recebido em 2026-12-15 (Parte 8 completada com itens 8–10; ver "pendências" ao final).
> Dependências: física (Fase 2) + HUD/som/interior (Fase 3). Modificações **não** reescrevem esses sistemas: eles leem os parâmetros efetivos do carro.
> Mantêm-se: PROGRESS.md, /docs, SI, determinismo, testes, versões Realista/Leve, LICENCAS.md, pausa entre itens.

## Plataforma e empacotamento
- **Alvo: APK Android.** Ignorar itens exclusivos de navegador das fases anteriores (wake lock, autoplay, `navigator.vibrate`, Web Audio como alvo) → usar APIs nativas: vibração, áudio de baixa latência, tela cheia, orientação, ciclo de vida da atividade, armazenamento interno.
- A stack da Fase 1 é web (Three.js + Vite + JS) ⇒ empacotar com **Capacitor** e **documentar a escolha no plano** (muda desempenho, áudio e acesso a arquivos). Se engine nativa (Godot/Unity) fosse usada, seria exportação p/ Android — não é o caso.

## Princípios
- Todo carro é uma **montagem de peças**. Física, som, HUD e interior calculam seus valores a partir das peças instaladas, **nunca de números fixos**. Trocar o turbo muda, de forma coerente: curva de torque, temperatura, som, consumo, confiabilidade e resposta do acelerador.
- **Nada destrutivo:** peça removida vai ao inventário e pode ser reinstalada.
- Peça decorativa é declarada como decorativa e **não** altera a física.
- Lista da oficina gerada a partir dos **slots** e peças compatíveis do carro — **nenhuma lista escrita à mão por modelo**.

## Parte 1 — Modelo de peças
- **1.1 Cada peça define:** id, nome, categoria, marca fictícia, nível (original/esportiva/competição); compra (preço, tempo de instalação, ferramentas, habilidade); compatibilidade (carros, exigidas, incompatíveis **com motivo escrito**); efeitos (modificadores de física, som, HUD, interior); efeitos colaterais (turbo maior ↑ lag/temperatura/desgaste; mola rígida ↑ resposta ↓ conforto); massa e posição (alteram CG); durabilidade e intervalo de manutenção; fonte do valor ou **"estimado"**.
- **1.2 Árvore:** Sistema > subsistema > peça > componente (ex.: Motor > Cabeçote > Válvulas > Molas). Cada carro declara seus slots (hatch sem gaiola por padrão; picape com redutora e eixo rígido).
- **1.3 Estado e desgaste:** 0–100% altera o efeito real (pastilha gasta ↓ atrito ↑ temperatura; radiador entupido → superaquecimento; pneu com pouco sulco ↓ aderência na chuva). **Falha com causa física, não sorteio** (correia gasta arrebenta; bomba falha com pressão baixa). Manutenção por km e tempo: óleo, filtros, velas, pastilhas, pneus, fluido de freio, arrefecimento, correia.
- **1.4 Aplicação:** carro efetivo recalculado ao instalar/remover peça (**não a cada quadro**). Tela mostra valor **antes e depois**.

## Parte 2 — A oficina
- **2.1 Entrada:** POI no mapa e no menu com placa e ícone; caixa "Entrar na oficina?" com custo em tempo/dinheiro (configurável); confirmar "Modificar" → carro sobe no elevador (animação) e abre a tela; cancelar volta sem perda de estado.
- **2.2 Lista completa:** mostra **TODAS** as peças e ajustes suportados. Nada escondido. Indisponíveis em cinza **com o motivo** (ex.: "Este modelo não tem slot para gaiola"). Filtros: disponível, instalado, comprado, usado, incompatível, com desgaste.
- **2.3 Visão:** modelo 3D com câmera orbital, zoom, visão de baixo (elevador), capô/porta-malas/portas abertos, interior. Tocar numa parte destaca e abre a categoria. Busca por nome ou atributo ("potência", "peso", "aderência").
- **2.4 Categorias (A–Q), todas com subitens:**
  - **A. Motor, bloco e interno** — cilindrada (alesagem/curso), material, camisas; pistões (forjado/fundido, peso, folga, taxa); bielas; virabrequim; comando (perfil, SOHC/DOHC, variador); cabeçote (porte, câmara, polimento, válvulas, molas, guias, sedes, retentores); junta (original/reforçada); taqués/balancins; correia/ção + tensionador; volante do motor; cárter (capacidade, chicanas); bomba/filtro/resfriador de óleo; óleo (viscosidade, tipo); dry sump; diesel (bomba, injetores, VGT); carburador (jatos, borboleta, cuba); distribuidor/platinado.
  - **B. Admissão, combustível, arrefecimento** — filtro de ar; caixa/tubulação; coletor (comprimento, diâmetro, plenum); borboleta; MAP/MAF; injetores (vazão, bicos); bomba de combustível; regulador, filtro, rail; velas; bobinas/cabos; tanque; combustível (comum/aditivado/alta octanagem); radiador; ventilador; termostato; bomba d'água; líquido; resfriadores.
  - **C. Turbo, sobrealimentação e escape** — turbina/compressor; wastegate; blow-off/recirculação; intercooler; tubulação; boost com limite; coletor 4→4 ou 4→1; catalisador (original/removido, efeito legal); silencioso (original/esportivo/competição); válvula flap e ponteira; tubulação completa.
  - **D. ECU e mapas** — injeção (mistura/enriquecimento), avanço, limitador, detonação (sensibilidade), pressão do turbo, corte de combustível.
  - **E. Transmissão e tração** — embreagem (disco/platô/rolamento); caixa manual (relações, sincronizadores, óleo, 5/6 marchas); automática (conversor, óleo, programa); CVT; relação final; diferencial (aberto/limitado fricção%/bloqueado/viscoso, rampas, pinhão/coroa); semieixos; cardã; distribuição AWD; caixa de transferência/redutora; óleo do diff/caixa.
  - **F. Suspensão e geometria** — molas (N/mm, livre, pré-carga, tipo); amortecedores (curvas comp/ext baixa/alta velocidade, cliques, monotubo/bitubo/coilover); barras (diâmetro, posição, furos); bandejas/braços; buchas (borracha/poli/rígida/rótula); batentes; cubos/rolamentos; altura de rodagem; cambagem D/T; toe D/T; caster e kingpin; camber plates; reforços (strut bar, contraventamentos); eixo rígido; pneumática (opcional).
  - **G. Rodas e pneus** — rodas (diâmetro, largura, offset, material, peso, furação); pneus (largura, perfil, diâmetro, índices, tipo, composto); sulco/desgaste; pressão D/T com efeito da temperatura; correntes de neve; balanceamento/alinhamento; parafusos (torque).
  - **H. Freios** — discos (diâmetro, espessura, material, massa); pastilhas (composto, μ, faixa de T); pinças (pistões, diâmetro); linhas (borracha/aço); cilindro-mestre; servofreio; fluido (DOT 3/4/5.1/competição); válvula bias; freio de mão; ABS; TC/ESC (limiares).
  - **I. Direção** — cremalheira (relação, tamanho); assistência (hidráulica/elétrica); coluna (folga, peso); terminais/barras; volante (diâmetro, material, peso); sensibilidade e zona morta do jogador.
  - **J. Aerodinâmica e carroceria** — para-choques, difusor, splitter, aerofólio (altura/ângulo/tamanho), spoiler de capô/teto, saias, grade, defletores, capô (material, tomada de ar), para-lamas alargados, portas/porta-malas/teto (material, peso), capota, vidros (transparência, laminado, policarbonato), faróis (halógeno/LED/xenon, milha), lanternas, retrovisores, skid plate, snorkel, barras de proteção, guincho (massa), estribos, **acessórios decorativos (declarados sem efeito físico)**.
  - **K. Pintura e visual** — cor (sólida/metálica/perolizada/fosca), verniz, editor de adesivos/vinil (camadas, cor, posição, escala), faixas, envelhecimento (arranhões, sujeira, poeira, desbotamento + lavar), cromados, aros, placas/números, película/vitrificação (efeito pequeno de manutenção).
  - **L. Interior** — bancos (padrão/esportivo/competição, material, ajuste, aquecimento, fixação de cinto), volante (material, diâmetro, forma, botões), cluster (analógico/digital, cor), tela central (aparência), console (alavanca curta/longa, manopla, porta-copos), tapetes/forros/pedaleira, isolamento acústico (camadas: ↑ massa), gaiola (rigidez/massa/espaço), cintos (3/4/5/6 pontos, arnês), airbags (instalados/removidos, efeito legal), ar-condicionado (carga no motor, filtro, difusores), som (alto-falantes, sub, amp — massa), iluminação interna, retrovisor interno, banco traseiro (manter/remover), janelas, travas.
  - **M. Sistema elétrico** — bateria (Ah, tipo, massa), alternador (A, carga no motor), motor de partida, chave/botão e imobilizador, fiação/fusíveis (confiabilidade), luzes, buzina (original/esportiva/ar), limpadores, sensores (óleo, T, combustível, ABS, TPMS), elétrico (baterias de tração, motores, inversores).
  - **N. Peso e balanceamento** — lastro com posição; remoção de itens (AC, som, bancos tras., isolamento, vidros/policarbonato); nível do tanque; carga/passageiros; distribuição medida por roda.
  - **O. Controles e ajustes de software (sem peça física)** — modos (eco/normal/esportivo/corrida), curva do acelerador, câmbio (troca rápida/suave, ponto de corte), ABS/TC/ESC (limiares), bloqueio do diff ajustável, **ajustes extremos com risco** (boost excessivo → detonação e falha; mistura errada → desgaste acelerado).
  - **P. Legalidade, inspeção e segurança** — cada item declara se é legal em via pública (ilegais: escape sem silencioso, película escura demais, airbag removido, gaiola sem certificação); inspeção aprovada/reprovada com motivos; multa/restrição em blitz; seguro opcional cobrindo peças declaradas.
  - **Q. Acessórios** — bagageiro, engate, suporte de bicicleta, caixa de teto; estepe/macaco/chave/triângulo/extintor/kit; tapetes, rede, organizador; suporte de celular (sem efeito físico); chave corta-bateria, extintor de competição.
- **2.5 Ferramentas:** elevador, dinamômetro (potência/torque c/ gráfico e perdas), alinhamento (leitura por roda), balança (peso por roda), balanceadora, scanner (códigos, histórico, sensores), cabine de pintura, compressor, torquímetro, registro de manutenção.
- **2.6 Comparação e teste:** antes/depois de cada peça — potência, torque, peso, peso/potência, 0–100, v máx., g lateral, distância de frenagem, temperaturas, consumo, "indicador de som", durabilidade, custo, tempo; curvas sobrepostas; **test drive curto** antes de confirmar; desfazer na sessão sem custo; pré-visualização de dimensões.
- **2.7 Inventário:** novas, usadas (desgaste em faixa), oportunidade (preço menor + defeito conhecido); venda pelo estado; **presets** nomeados ("Pista", "Trilha", "Chuva") com comparação; exportar/importar preset em arquivo.
- **2.8 Estado de fábrica:** reset com cópia de segurança.

## Parte 3 — Integração com o jogo
- Modificações aparecem **ao vivo**: rodas, aerofólio, faróis, escape visível, bancos, volante, cluster.
- Som muda com coletor, escape, turbo, admissão.
- Física lê parâmetros efetivos: potência, massa, rigidez, Cd, pneus, freios, geometria.
- HUD se atualiza: limite do conta-giros, velocímetro recalibrado, luzes conforme sensores.
- Interior se atualiza: bancos, volante, cluster, gaiola.
- Garagem: vários carros com estado, histórico e presets.

## Parte 4 — Economia e balanceamento
- Moeda com preços coerentes (entrada barata, competição cara); ganhos por corridas, missões, venda de carros e peças; custo de oficina por tempo e manutenção programada.
- **A física valida as combinações: nenhum valor fisicamente impossível. Nenhuma peça dominante sem custo/risco proporcional.**

## Parte 5 — Catálogo e dados
- Catálogo global em JSON, reutilizado entre carros, com regras de compatibilidade; cada carro define seus slots.
- Validação automática: sem referência quebrada, sem parâmetro fora da faixa física, cada peça com fonte ou "estimado".
- Versionamento do catálogo e migração de saves entre versões do APK.
- Peça/carro novo = só dados, sem mudar código.

## Parte 6 — APK, desempenho e armazenamento
- **Offline primeiro** (funciona sem internet). Permissões: só vibração, se usada (armazenamento interno não exige permissão).
- Saves no armazenamento interno, **gravação assíncrona** sem travar a UI.
- Exportar/importar save em arquivo (backup/troca de aparelho, sem conta).
- Listas e grades **virtualizadas** (só o que está na tela) — centenas de peças sem travar.
- Miniaturas de peças comprimidas (WebP/PNG otimizado); modelos 3D sob demanda com LOD.
- Tela da oficina responsiva, em paisagem, celular e tablet.
- **Metas:** abrir oficina < 1,5 s em aparelho médio; trocar peça e atualizar carro < 300 ms.
- Ciclo de vida: salvar ao 2º plano; retomar sessão da oficina sem perda; **botão voltar do Android fecha a tela atual antes de sair do jogo**.

## Parte 7 — Testes
- Catálogo: compatibilidade, dependências, faixas físicas, referências.
- **Coerência física:** cada peça altera o parâmetro na direção esperada (rodas mais largas ↑ aderência e massa não suspensa; ↑ massa ↑ distância de frenagem e ↓ aceleração; ↑ potência **não** reduz 0–100 quando limitado pela aderência).
- Integração: instalar peça atualiza física, som, HUD e interior.
- Persistência: sair/voltar sem perder modificações; restaurar backup; migrar save antigo.
- Dinamômetro: curva medida vs calculada dentro de limite definido no plano.
- Estresse: 300 peças no inventário e 20 carros na garagem sem travar.
- Aparelho real, em paisagem, com gravação de tela.

## Parte 8 — Ordem de entrega
1. Catálogo, modelo de peças e validações.
2. Oficina básica: entrar, confirmar, visão geral, lista completa, instalação de rodas, suspensão e aerodinâmica.
3. Motor, admissão e escape, com integração de física e som.
4. Freios, direção e transmissão.
5. Comparação antes e depois, test drive e desfazer.
6. Ferramentas: dinamômetro, alinhamento, balança, scanner e torquímetro.
7. Interior, pintura, vinil e carroc[eria] *(mensagem cortada aqui — receber resto)*
8. Inventário, compra e venda, presets e persistência.
9. Economia, inspeção e legalidade.
10. Otimização e testes em aparelho real.

**Para cada item:** plano (entradas, saídas, testes, custo de CPU/memória/armazenamento) → execução → PROGRESS.md + testes, gráficos, capturas e **vídeo curto em paisagem** → **pausa p/ confirmação**. Critério reprovado ⇒ não avance. Commits por item. Listar estimado vs criado do zero.

## REGRA FINAL
> **Se um item existe no carro, ele aparece na oficina. Se não existe, aparece indisponível, com o motivo.**

## Pendências do escopo
- [ ] "Três testes que mostram se a oficina está certa:" — **mensagem cortada**, aguardando os 3 testes.
- [ ] Parte 8 item 7 — texto cortado ("Interior, pintura, vinil e carroc…"), aguardando resto.
