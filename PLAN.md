# Plano do Projeto: Captain America vs. Red Skull (HD-2D Beat 'em Up)

> **Título provisório:** *CapGame — Shield of Liberty* (ou *Captain America: Tesseract Protocol*)  
> **Gênero:** Beat 'em up 2.5D estilo Arcade (*Streets of Rage 4* / *TMNT: Shredder's Revenge*)  
> **Estilo Visual:** HD-2D (Sprites Pixel Art 2D em cenários 3D com iluminação dinâmica e pós-processamento)  
> **Plataforma / Stack:** Web — TypeScript + Three.js + Vite  
> **Modo de Jogo:** Single-player Arcade (Teclado + Gamepad) com Ranking (S/A/B/C) e High Score local

---

## 1. Visão Geral & Pilares de Design

Um beat 'em up arcade de ritmo intenso ambientado em uma **Segunda Guerra Mundial retro-futurista (1943)**, onde o Capitão América invade as instalações da Hydra — de um posto avançado na neve até o dirigível *Valkyrie* — para impedir o Caveira Vermelha de liberar o poder do Tesseract.

### Pilares Fundamentais
1. **Estética HD-2D Cinematográfica:** Sprites pixel art nítidos (`NearestFilter`) vivendo dentro de dioramas 3D texturizados em pixel art, com profundidade real (eixo Z), sombras projetadas, neblina atmosférica e brilho neon azul/vermelho (Bloom) das armas do Tesseract.
2. **O Escudo como Coração do Combate:** O jogador não tem apenas socos e chutes — o escudo oferece ataque à distância com ricochete automático, defesa ativa com **Parry refletor de projéteis**, investida (*Shield Bash*) e super ataque (*Charging Star*).
3. **Ritmo Arcade Rejogável:** Mini-campanha enxuta de 3 fases com progressão clara, ondas em arenas travadas (*camera locks*), objetos destrutíveis, sistema de combos, ranking por fase e placar de pontuação máxima salvo localmente.

---

## 2. Direção de Arte & Renderização HD-2D (Three.js)

### Câmera, Viewport & Perspectiva
- **Viewport 16:9 Fixa com Letterbox Responsivo:** O canvas e o overlay de HUD ocupam um container 16:9 centralizado com barras pretas sutis em telas ultrawide/verticais, garantindo enquadramento, bordas de spawn fora da tela e posicionamento de HUD idênticos em qualquer monitor.
- `THREE.PerspectiveCamera` com FOV baixo (`30°–35°`) e leve inclinação superior (`~15°–20°`), criando o efeito clássico de diorama HD-2D sem distorcer a leitura da faixa de profundidade (eixo Z).
- **Camera Tracking:** Segue o Capitão suavemente no eixo X (com *deadzone* central), travando em zonas de combate (*Arena Locks*) até todos os inimigos da onda serem derrotados, exibindo então o indicador clássico `GO! ->`.

### Sprites 2D em Espaço 3D & Contrato de Resolução
- **Resolução Padrão:** Grade **32×32 pixels** para o Capitão América, soldados comuns e objetos; **48×48 pixels** para inimigos Pesados, Sub-chefe e Caveira Vermelha.
- Personagens, projéteis e itens usam planos 3D (`THREE.PlaneGeometry`) com texturas pixel art configuradas com `magFilter = THREE.NearestFilter`, `minFilter = THREE.NearestFilter`, `generateMipmaps = false`.
- **Sombras:** Cada entidade projeta sombra real no chão 3D (`castShadow` via `customDepthMaterial` com `alphaTest`) complementada por uma sombra de contato circular sutil diretamente abaixo dos pés (fundamental em beat 'em ups para o jogador ler perfeitamente a posição Z durante pulos).
- **Transparência & Profundidade:** Uso de `alphaTest: 0.5` em sprites opacos para evitar artefatos de ordenação (*Z-fighting* / *transparent sorting*), reservando blending aditivo apenas para VFX (energia do Tesseract, faíscas, explosões).

### Iluminação, Pós-Processamento & Qualidade Gráfica
- `THREE.DirectionalLight` principal (com shadow map `1024x1024`) + `HemisphereLight` ambiente.
- `THREE.PointLight` dinâmicas anexadas a fontes do cenário (tochas, postes, reatores do Tesseract, disparos de plasma e ao próprio Caveira Vermelha na Fase 2).
- `EffectComposer` com `RenderPass` + `UnrealBloomPass` calibrado (`threshold` alto) para fazer apenas emissivos (lasers azuis da Hydra, núcleos do Tesseract, faíscas do escudo) brilharem sem borrar a pixel art.
- Partículas 3D estilizadas (flocos de neve na Fase 1, faíscas industriais na Fase 2, fumaça e raios azuis na Fase 3).
- **Toggle de Qualidade Gráfica (Menu Título/Pause):**
  - *Alto (Padrão):* Shadow Maps dinâmicos + `UnrealBloomPass` + partículas completas.
  - *Baixo (Compatibilidade):* Apenas sombras de contato, sem Bloom e partículas reduzidas, garantindo 60 FPS estáveis em GPUs integradas.

---

## 3. Gameplay & Mecânicas do Capitão América

### Movimentação 2.5D
- **Eixo X:** Esquerda / Direita ao longo da fase.
- **Eixo Z:** Profundidade dentro da faixa caminhável (`zMin` a `zMax`), com velocidade ligeiramente reduzida (~75% da velocidade X) para manter a sensação clássica de beat 'em up.
- **Eixo Y:** Pulo com gravidade responsiva e controle aéreo moderado.

### Kit de Combate (Combate Técnico & Dinâmico)
| Ação | Descrição | Detalhes Técnicos |
| :--- | :--- | :--- |
| **Combo Corpo a Corpo** | Sequência de 4 golpes (Jab → Cruzado → Golpe de Escudo → Uppercut/Chute que derruba) | Cancela facilmente para Defesa/Dash; último golpe aplica *knockdown*. |
| **Ataque Aéreo** | Voadora ou mergulho com o escudo durante o pulo | Ótimo para iniciar combos ou derrubar inimigos. |
| **Arremesso do Escudo** | Lança o escudo para frente; ao atingir um inimigo, **ricocheteia automaticamente** para até **2 alvos próximos** (total 3 acertos) e retorna em arco ao Capitão | Enquanto o escudo está no ar, o Capitão pode se mover e usar golpes rápidos sem escudo (sem poder bloquear até o retorno). |
| **Defesa / Parry** | Segurar defesa reduz dano frontal e bloqueia golpes leves. Pressionar no timing exato (**janela de ~150ms**) ativa **Parry Perfeito** | Parry Perfeito anula 100% do dano, gera *hitstop* + flash dourado/azul, ganha energia especial e **reflete projéteis de energia da Hydra de volta ao atirador**! |
| **Shield Bash (Dash)** | Investida rápida para frente com o escudo erguido | Rompe guarda de inimigos com escudo/armadura leve e atravessa zonas de perigo; pequeno *cooldown*. |
| **Agarrão & Arremesso** | Encostar em inimigo próximo/atordoado inicia agarrão: **`Ataque` neutro** aplica joelhada (até 2x) e **`Direção + Ataque`** arremessa o inimigo contra outros, derrubando em efeito dominó | Excelente para controle de multidão quando cercado pelos dois lados (padrão *Streets of Rage*). |
| **Juggle Leve com Escudo** | O 4º hit do combo (Uppercut) lança o inimigo no ar, permitindo **1 acerto aéreo (juggle)** com arremesso do escudo ou voadora | Estende o combo e recompensa timing sem quebrar o equilíbrio com combos infinitos. |
| **Especial: *Charging Star*** | Consome barra de energia cheia (carregada via combos e parries) | Investida invulnerável envolta em aura estelar que varre toda a faixa frontal, causando alto dano e empurrão. |
| **Recuperação & I-Frames** | Invencibilidade temporária após sofrer dano (`~0.4s`) e ao levantar de *knockdown* (`~1.0s`), com piscada visual no sprite | Evita *stunlock* injusto ao ser cercado; durações configuráveis em `src/config/balance.ts`. |

### Game Feel (*Juice*) & Impacto Cinematográfico
- **Hitstop (Freeze Frames):** Pausa de 35ms–70ms nos impactos pesados, ricochetes e parries.
- **Screen Shake:** Tremor direcional curto da câmera em golpes finais, explosões e *Charging Star*.
- **Rastro Tricolor do Escudo:** Trail luminoso (azul/branco/vermelho) seguindo o arco do escudo arremessado e a aura do *Charging Star*.
- **Slow-Motion Dramático no KO de Chefes:** Ao derrotar o Sub-chefe ou o Caveira Vermelha, a câmera aplica zoom leve + `0.8s` de câmera lenta com flash de impacto.
- **Feedback Visual:** Flash branco de 1–2 frames no sprite atingido, faíscas pixelizadas direcionais, texto flutuante para `PARRY!`, `COUNTER!` e contador de combos.

### Mapeamento de Controles
- **Teclado:**
  - Movimento: `WASD` ou `Setas`
  - Ataque Corpo a Corpo: `J` ou `Z`
  - Pulo: `K` ou `X` (ou `Espaço`)
  - Arremesso de Escudo: `L` ou `C`
  - Defesa / Parry: `U` ou `Shift`
  - Shield Bash (Dash): `I` ou `V`
  - Especial (*Charging Star*): `O` ou `Q`
  - Pause: `Esc` / `P`
- **Gamepad (Gamepad API nativa):**
  - Analógico Esquerdo / D-Pad: Movimento
  - X / Quadrado: Ataque | A / Cruz: Pulo | B / Círculo: Arremesso de Escudo | Y / Triângulo: Especial | LB/L1: Defesa/Parry | RB/R1: Shield Bash | Start: Pause.

---

## 4. Mini-Campanha (3 Fases), Narrativa HQ, Inimigos & Boss Final

### Apresentação & Narrativa Estilo HQ/Arcade
- **Diálogos Curtos Puláveis (`DialogueBox`):** Caixas de diálogo estilo quadrinhos/arcade com retratos pixel art expressivos (`32×32`) e efeito de texto digitado (pulável com um clique/botão):
  - **Início das Fases 1 e 2:** Briefing rápido via rádio com aliados (ex: Peggy Carter / Comando Aliado) situando o objetivo.
  - **Início da Fase 3 & Transição do Boss:** Troca curta e icônica de provocações entre Capitão América e Caveira Vermelha antes do confronto e no momento em que ele ativa o Tesseract (50% HP).

### Progressão das 3 Fases
1. **Fase 1 — Posto Avançado da Hydra na Neve (Alpes, 1943)**
   - **Clima/Paleta:** Noite azulada fria, neve branca/cinza, holofotes amarelos, bandeiras vermelhas da Hydra e brilho azul-ciano dos primeiros rifles experimentais.
   - **Estrutura:** 3 zonas de combate (*camera locks*), caixas de suprimento destrutíveis, trincheiras e portão fortificado ao final.
   - **Objetivo de Design:** Ensinar combos, arremesso com ricochete e introdução ao Parry contra os primeiros atiradores.

2. **Fase 2 — Fábrica de Armas do Tesseract**
   - **Clima/Paleta:** Aço escuro, fornalhas alaranjadas ao fundo, conduítes pulsando energia azul do Tesseract, fumaça industrial.
   - **Perigos Ambientais:** Descargas periódicas de bobinas do Tesseract (telegrafadas no chão 3D) e barris explosivos.
   - **Sub-Chefe:** **Soldado Pesado "Flammenwerfer / Exoesqueleto Hydra"** — inimigo grande com armadura frontal (exige *Shield Bash* ou flanqueio/ricochete) e ataques de área telegrafados.

3. **Fase 3 — Hangar & Convés do Dirigível *Valkyrie***
   - **Clima/Paleta:** Interior monumental metálico, luzes de alerta vermelhas pulsando, nuvens/tempestade passando pelas janelas panorâmicas, núcleo central do Tesseract.
   - **Estrutura:** 2 ondas de elite da Hydra no hangar de embarque, abrindo caminho para a plataforma principal do **Caveira Vermelha**.

### Bestiário da Hydra
- **Soldado Raso (Melee):** Anda em grupo, tenta cercar o jogador pelos dois lados (sistema de *attack tokens* para evitar que todos ataquem no mesmo frame).
- **Atirador do Tesseract (Ranged):** Mantém distância na mesma linha Z, mira com aviso luminoso (telegrafia visual/sonora) e dispara raio azul — **alvo ideal para Parry refletor**.
- **Soldado de Choque (Shielded):** Carrega escudo balístico da Hydra; bloqueia ataques frontais comuns, vulnerável a *Shield Bash*, arremesso por trás ou ricochete.
- **Brute / Pesado (Heavy):** Alta vida, ataques lentos com *super armor* que exigem esquiva ou Parry.

### Chefe Final: Caveira Vermelha (Multi-Fase)
- **Fase 1 — Combate Tático (100% → 50% HP):**
  - Movimentação ágil, sequência de golpes marciais rápidos, disparos com sua **Pistola Luger do Tesseract** (rajadas de 1 ou 3 tiros) e granadas de gás/energia.
  - Aos 75% HP, convoca 2 soldados da Hydra para pressionar o posicionamento do jogador.
- **Transição Cinematográfica (50% HP):**
  - Caveira Vermelha empunha o **Tesseract**; o hangar escurece, luz azul intensa toma a cena, onda de choque empurra o Capitão para trás.
- **Fase 2 — Poder do Tesseract (50% → 0% HP):**
  - **Teleporte de Energia:** Desaparece em flash azul e surge no lado oposto da arena para emboscar.
  - **Feixes Orbitais / Linhas de Energia:** Marca faixas luminosas no chão 3D que explodem após ~0.9s (exige reposicionamento em Z ou pulo).
  - **Orbe Carregado do Tesseract:** Carrega um disparo massivo de energia; se o jogador executar um **Parry Perfeito**, o orbe retorna ao Caveira Vermelha, quebrando sua postura e deixando-o atordoado (*stagger*) por 2.5s para um combo completo!

---

## 5. Design de UI/UX, HUD, Áudio & Rejogabilidade

### Identidade Visual da Interface (UI Art Direction)
- **Estética HQ Clássica 1943 + Arcade 16-bit (Capcom CPS-2):**
  - Painéis pixel art chanfrados em **azul marinho**, **vermelho vibrante** e **creme/dourado**, com acentos em **azul-ciano do Tesseract** para energia/alertas da Hydra.
  - Tipografia pixelada de alto contraste para títulos, combos e `GO! ->`, combinada com caixas de diálogo no estilo dossiê militar / balão de quadrinhos.

### HUD & Feedback In-World (Legibilidade de Combate)
- **HUD Principal (Overlay HTML/CSS 16:9 nítido):**
  - *Superior Esquerdo:* Retrato pixel art do Capitão América (expressão reativa ao levar dano, fazer Parry ou usar Especial), Barra de Vida com *trailing damage* (barra branca/vermelha atrasada), Barra de Energia Especial (pulsa dourada/azul quando pronta), indicador sutil de **Escudo em Mão / Cooldown do Shield Bash** e Vidas restantes.
  - *Superior Direito:* Pontuação (`SCORE`), Multiplicador/Contador de Combo ativo (`12 HITS!`) com escala elástica.
  - *Superior/Inferior Central:* Barra de vida dupla do Sub-chefe / Caveira Vermelha com nome e indicador de fase.
- **Feedback In-World Limpo & Funcional:**
  - **Telegrafia de Parry:** Brilho/exclamação rápida (`!`) sobre atiradores e golpes pesados da Hydra indicando a janela de Parry/desvio.
  - **Vida do Alvo:** Mini-barra de vida discreta exibida apenas no último inimigo atingido (ou alvo atual na HUD superior), evitando poluição visual sobre a multidão.
  - **Inimigos Fora de Tela:** Setas discretas nas bordas esquerda/direita da viewport quando restam inimigos fora do enquadramento em um *Arena Lock*.

### Onboarding, Navegação & Conforto Visual (UX)
- **Onboarding Contextual na Fase 1 (`OnboardingPrompts`):** Dicas discretas na base da tela durante os primeiros encontros da Fase 1 (ex: Combo, Arremesso de Escudo, Parry no primeiro atirador, Shield Bash) que desaparecem automaticamente assim que o jogador executa a ação.
- **Detecção Automática de Input:** Todos os prompts e ícones de botão alternam automaticamente entre **Teclado** (`[J]`, `[L]`, `[U]`) e **Gamepad** (`[X]`, `[B]`, `[LB]`) conforme o último dispositivo usado.
- **Cartão de Movimentos (*Move List*):** Aba dedicada no menu de Pause listando todo o kit do Capitão América (Combo, Arremesso/Ricochete, Parry, Shield Bash, Agarrão, Juggle e Charging Star).
- **Navegação Universal & Conforto Visual:**
  - 100% dos menus (Título, Dificuldade, Pause, Boss Rush, Vitória, Game Over) navegáveis por **Teclado, Gamepad e Mouse**, com diálogo de confirmação antes de abandonar uma partida em andamento.
  - Opções de conforto no Menu/Pause (salvas em `localStorage`): **Screen Shake** (`Normal / Reduzido / Off`), **Flashes de Impacto** (`Normal / Reduzido`), **Qualidade Gráfica** (`Alto / Baixo`) e feedback redundante (visual + sonoro) para Parry e Especial pronto.

### Objetos Destrutíveis, Áudio & Rejogabilidade
- **Objetos Destrutíveis:** Caixas da Hydra e barris espalhados pelas fases soltam:
  - *Ração Militar / Kit Médico* (recupera HP)
  - *Bateria Azul* (carrega barra de Especial)
  - *Documentos Secretos / Insígnias* (pontos extras)
- **Direção Sonora (`SoundManager` + `MusicSequencer` em Web Audio API):**
  - **SFX Retro Sintetizados:** Impacto metálico característico do escudo (vibranium ring), socos, disparos de plasma do Tesseract, som cristalino de Parry perfeito, explosões e alarme do dirigível.
  - **Trilha Chiptune Dinâmica:** 1 tema curto em loop por fase (marcha militar na neve → synth industrial na fábrica → tema épico do Caveira Vermelha que **acelera o BPM e adiciona camada extra** na Fase 2 do Tesseract).
  - **Controles de Áudio:** Sliders independentes de volume e toggle de Mute para **BGM** e **SFX** acessíveis no Menu de Título e Pause.
- **Dificuldade, Continues & Rejogabilidade:**
  - **3 Níveis de Dificuldade** (parametrizados em `src/config/balance.ts`): *Recruta* (mais vida/parry generoso), *Vingador* (padrão arcade) e *Super-Soldado* (inimigos mais agressivos e maior dano).
  - 3 Vidas por crédito + 2 Continues.
  - Ao concluir cada fase (e ao derrotar o Caveira Vermelha), tela de **Resumo & Ranking (`S / A / B / C`)** calculado por: Tempo, Dano Recebido, Maior Combo e Parries Perfeitos.
  - **Desbloqueáveis Pós-Campanha:** Ao derrotar o Caveira Vermelha, libera **Seleção de Fase** e **Modo Boss Rush** (Sub-chefe da Hydra → Caveira Vermelha em sequência para disputa de tempo/ranking).
  - `localStorage` persiste **Top 5 High Scores**, melhores rankings por fase, preferências de áudio/qualidade/conforto visual e desbloqueios.

---

## 6. Arquitetura Técnica & Fluxo Prático (TypeScript + Three.js + Vite + Vitest)

A arquitetura separa estritamente a **Simulação Pura (`src/sim/`)** da **Camada de Renderização 3D (`src/render/`)**. Isso permite testar toda a física 2.5D, combate, ricochetes, janelas de Parry e máquinas de estado em milissegundos via **Vitest**, sem depender de WebGL ou navegador.

### Estrutura de Pastas Proposta
```text
CapGame/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── public/
│   └── assets/                    # Futuro destino de PNG sprite sheets (32x32 / 48x48) e áudios
├── tests/                         # Testes unitários (Vitest) sobre a simulação pura
│   ├── collision25d.test.ts       # Hitboxes, hurtboxes e Z_TOLERANCE
│   ├── shieldRicochet.test.ts     # Busca de alvos, limite de 3 ricochetes e retorno
│   ├── parryAndCombat.test.ts     # Janela de 150ms, reflexão de projéteis e attack tokens
│   └── redSkullBoss.test.ts       # Transição de fase 50% HP e stagger no Parry
└── src/
    ├── main.ts                    # Bootstrap, loop principal e gerenciamento de telas
    ├── config/
    │   └── balance.ts             # Fonte única de constantes (velocidades, dano, frame data, Z, HP)
    ├── sim/                       # SIMULAÇÃO PURA (Zero import de Three.js / DOM)
    │   ├── GameWorld.ts           # Estado completo da partida, ondas, Arena Locks e score
    │   ├── Collision25D.ts        # Interseção X/Y + tolerância de profundidade Z
    │   ├── CombatSystem.ts        # Dano, Hitstop, Knockback, Parry perfeito e reflexão
    │   ├── ShieldProjectile.ts    # Física do escudo, ricochete automático (até 3 alvos) e retorno
    │   ├── AttackData.ts          # Frame data (startup, active, recovery, dano, hitstun)
    │   └── entities/
    │       ├── Entity.ts          # Base (X/Y/Z, velocidade, facing, hurtbox, FSM)
    │       ├── CaptainAmerica.ts  # FSM do jogador e kit completo
    │       ├── EnemyBase.ts       # IA base + sistema de Attack Tokens
    │       ├── HydraEnemies.ts    # Soldado Raso, Atirador, Choque, Pesado, Sub-chefe
    │       ├── RedSkullBoss.ts    # FSM Multi-fase do Caveira Vermelha
    │       └── Destructible.ts    # Caixas, barris e pickups (cura/energia/pontos)
    ├── levels/                    # DATA-DRIVEN (TypeScript tipado)
    │   ├── LevelTypes.ts          # Interfaces LevelDefinition (props, luzes, ondas, locks, hazards)
    │   ├── Stage1Snow.ts          # Dados da Fase 1: Posto Avançado da Hydra na Neve
    │   ├── Stage2Factory.ts       # Dados da Fase 2: Fábrica de Armas do Tesseract
    │   └── Stage3Valkyrie.ts      # Dados da Fase 3: Hangar / Dirigível Valkyrie + Boss
    ├── render/                    # CAMADA THREE.JS (Lê estado de src/sim/)
    │   ├── RendererHD2D.ts        # Cena, Viewport 16:9, Luzes, Shadows, Bloom e Quality Toggle
    │   ├── StageBuilder.ts        # Construtor modular 3D que interpreta qualquer LevelDefinition
    │   ├── EntityView.ts          # Sprite3D, animação de frames, flash branco e sombra de contato
    │   ├── CameraController.ts    # Tracking suave, Arena Locks e Screen Shake
    │   ├── ParticleSystem.ts      # Neve, faíscas de impacto, raios do Tesseract e explosões
    │   └── DebugOverlay3D.ts      # Modo Debug (F1): wireframes Hitbox/Hurtbox/Z e labels FSM
    ├── engine/
    │   ├── GameLoop.ts            # Fixed timestep (60Hz lógica) + render
    │   └── InputManager.ts        # Teclado + Gamepad API com input buffer (parry/combo)
    ├── assets/
    │   ├── AssetLoader.ts         # Camada unificada: carrega PNG em public/assets ou fallback procedural
    │   ├── PixelSpriteGen.ts      # Gerador ASCII 32x32 / 48x48 + Paletas + Palette Swap
    │   └── TileTextureGen.ts      # Texturas pixel art para pisos, paredes e props 3D
    ├── audio/
    │   ├── SoundManager.ts        # SFX retro (Web Audio API) + controles independentes BGM/SFX
    │   └── MusicSequencer.ts      # Sequenciador chiptune dinâmico (temas das fases + Fase 2 Boss)
    └── ui/
        ├── HUD.ts                 # Vida, especial, status escudo/dash, combo, boss, setas off-screen
        ├── DialogueBox.ts         # Diálogos curtos estilo HQ/Arcade com retratos pixel art
        ├── OnboardingPrompts.ts   # Dicas contextuais na Fase 1 (auto-detect Teclado/Gamepad)
        ├── Menus.ts               # Título, Dificuldade, Pause (Move List/Áudio/Conforto), Boss Rush
        └── Storage.ts             # Persistência de High Scores, rankings, configs e desbloqueios
```

### Decisões Técnicas & Práticas Chave
- **Fixed Timestep (60Hz):** Toda a física 2.5D, janelas de *Parry* (9 frames = 150ms) e *Hitstop* rodam em passo fixo (`dt = 1/60`), garantindo comportamento idêntico em monitores de 60Hz, 120Hz ou 144Hz.
- **Colisão 2.5D:** Dois objetos só colidem se houver interseção em X e Y **e** `|a.z - b.z| <= Z_TOLERANCE` (configurável em `src/config/balance.ts`, ex: `0.65` unidades).
- **Sistema de *Attack Tokens*:** Apenas 1–2 inimigos podem iniciar ataques simultaneamente contra o jogador, evitando dano injusto e mantendo o combate legível.
- **Sprites Procedurais Estruturados (`PixelSpriteGen`):**
  - Cada sprite é definido em matrizes ASCII compactas (`32x32` ou `48x48`) mapeadas para paletas nomeadas.
  - Suporte nativo a **Palette Swap** (um template base da Hydra gera variantes de cor/equipamento) e espelhamento horizontal automático.
  - O `AssetLoader` verifica primeiro se existe um PNG correspondente em `public/assets/` no mesmo contrato de grade antes de usar o gerador procedural, permitindo upgrade visual gradual sem tocar na lógica.
- **Fases Data-Driven (`LevelDefinition` + `StageBuilder`):** As 3 fases compartilham o mesmo construtor modular de cenários 3D, iluminação, perigos ambientais e gatilhos de ondas, reduzindo duplicação e permitindo testar a progressão das fases em Vitest. Ao trocar de fase ou reiniciar no Boss Rush, o `StageBuilder` executa `dispose()` nas geometrias e materiais da fase anterior (mantendo texturas compartilhadas em cache no `AssetLoader`).
- **Modo Debug Leve (`F1`):**
  - `F1`: Liga/desliga wireframes 3D de Hitboxes (vermelho), Hurtboxes (verde), faixa caminhável Z (azul) e badge com estado atual da FSM sobre cada entidade.
  - Atalhos rápidos (ativos apenas com Debug ligado): `F2` limpar onda atual, `F3` pular para próxima fase / Arena do Boss, `F4` encher barra de Especial, `F5` alternar invencibilidade.

---

## 7. Roadmap de Desenvolvimento em Marcos (com Critérios de Aceite)

### Marco 1 — Fundação & Protótipo HD-2D Jogável
- Setup do projeto Vite + TypeScript + Three.js + Vitest + `src/config/balance.ts`.
- `RendererHD2D` (viewport 16:9, iluminação, sombras, Bloom e toggle de qualidade) + `StageBuilder` com cenário de teste 3D texturizado em pixel art.
- `CaptainAmerica` (simulação pura + `EntityView` 32×32 via `PixelSpriteGen`) com movimentação X/Y/Z, pulo, sombra de contato, combo básico e arremesso do escudo com retorno.
- `InputManager` (teclado) + Modo Debug `F1` exibindo hitboxes/faixa Z.
- **Critério de Aceite:** `npm test` (testes de movimentação e `Collision25D`) + `npm run build` passando; Capitão jogável no navegador a 60 FPS sem erros no console.

### Marco 2 — Vertical Slice Completo (Fase 1 + Combate Completo)
- Kit completo: ricochete do escudo (até 3 alvos), Defesa + **Parry Perfeito** com reflexão de projéteis, *Shield Bash*, **Agarrão/Arremesso em dominó**, **Juggle leve com escudo** e Especial *Charging Star*.
- *Game Feel*: Hitstop, Screen Shake, rastro tricolor do escudo, flash de dano, partículas 3D e áudio retro (`SoundManager` + `MusicSequencer` tema Fase 1).
- `Stage1Snow.ts` completo (3 *Arena Locks*, Soldado Raso + Atirador da Hydra, caixas destrutíveis e pickups) + `DialogueBox` inicial de rádio + `OnboardingPrompts` contextuais.
- HUD estilo HQ 1943 funcional (com telegrafia de Parry e setas off-screen) e telas de Título / Pause (Move List + volumes BGM/SFX + conforto visual) / Game Over navegáveis por teclado e mouse.
- **Critério de Aceite:** Testes Vitest de ricochete, Parry/reflexão, agarrão/dominó e *Attack Tokens* verdes; Fase 1 jogável do início ao fim com sensação arcade sólida.

### Marco 3 — Fase 2 (Fábrica do Tesseract) & Variedade de Inimigos
- Novos inimigos: Soldado de Choque (com escudo) e Pesado (Brute, 48×48).
- `Stage2Factory.ts` com luzes neon do Tesseract, barris explosivos e perigos ambientais telegrafados no chão.
- Sub-chefe da Fase 2 (Exoesqueleto/Pesado da Hydra) com barra de vida dedicada.
- **Critério de Aceite:** Transição fluida Fase 1 → Fase 2; quebra de guarda com *Shield Bash* testada em Vitest e validada no jogo; Sub-chefe derrotável.

### Marco 4 — Fase 3 (Dirigível *Valkyrie*) & Chefe Final Caveira Vermelha
- `Stage3Valkyrie.ts` com iluminação dramática de alerta e ondas finais da Hydra.
- `RedSkullBoss.ts` (48×48): Fase 1 tática, diálogo + transição cinematográfica aos 50% HP com o Tesseract (trilha musical acelera em `MusicSequencer`) e Fase 2 energizada (teleporte, feixes no chão, orbe devolvível por Parry gerando *stagger*).
- Slow-motion dramático nos KOs de Chefes.
- **Critério de Aceite:** Testes Vitest da máquina de estados do Boss (transição 50% HP + stagger por Parry) verdes; batalha final completa jogável via campanha ou atalho `F3`.

### Marco 5 — Polimento Arcade, Gamepad & Rejogabilidade
- Suporte completo à Gamepad API (incluindo navegação em 100% dos menus e troca automática de ícones nos prompts).
- Seleção de Dificuldade (*Recruta* / *Vingador* / *Super-Soldado*), tela de Ranking por fase (`S/A/B/C`), tela de Vitória e **Seleção de Fase + Modo Boss Rush** desbloqueáveis pós-campanha.
- Persistência em `localStorage` (High Scores, rankings, configurações de áudio/qualidade e desbloqueios).
- Balanceamento final em `src/config/balance.ts`, otimização de performance e revisão visual HD-2D (preparado para plugar sprite sheets PNG finais em `public/assets/`).
- **Critério de Aceite:** Campanha completa das 3 fases e Boss Rush jogáveis com teclado ou gamepad, progresso salvo após recarregar a página, `npm test` e `npm run build` 100% verdes.

---

## 8. Riscos Técnicos & Mitigações

| Risco | Impacto | Mitigação |
| :--- | :--- | :--- |
| **Leitura confusa da profundidade (eixo Z)** em câmera 3D | Jogador erra golpes por estar levemente desalinhado em Z | Sombra de contato bem visível no chão + `Z_TOLERANCE` generosa nos golpes + faixas visuais sutis no piso 3D. |
| **Bloom borrando a pixel art** | Perda da nitidez retro | Configurar `threshold` alto no `UnrealBloomPass` para ativar brilho apenas em cores emissivas/HDR (energia azul/vermelha). |
| **Performance de Shadow Maps + Bloom** no navegador | Queda de FPS em máquinas integradas | Resolução controlada do shadow map (`1024x1024`), geometria low-poly limpa nos cenários e opção de toggle de qualidade no menu. |
| **Escopo de arte (muitas animações)** | Atraso para chegar no jogo jogável | Pipeline Híbrido Progressivo com sprites procedurais bem desenhados desde o dia 1, mantendo o `AssetLoader` desacoplado. |
| **Autoplay bloqueado (Web Audio API)** | Jogo inicia mudo ou lança erro ao tocar BGM/SFX | Inicializar/resumir o `AudioContext` no `SoundManager` apenas após a primeira interação (clique/tecla) na Tela de Título. |
| **Vazamento de memória WebGL** | Queda de performance ao trocar de fase ou repetir Boss Rush | `StageBuilder.unload()` executa `dispose()` explícito em geometrias, materiais e luzes da fase anterior, preservando o cache de texturas do `AssetLoader`. |

---

## 9. Plano de Upgrade Artístico — Personagens, Vilões & Retratos (Marco 6)

### Abordagem Híbrida & Direção de Arte
- **Proporções & Silhueta:** **Heroico Arcade 16-bit** (*Streets of Rage* / Capcom CPS-2 *Marvel Super Heroes*) — ombros largos, postura de combate atlética, escudo grande bem legível e acessórios marcantes por classe de inimigo.
- **Retratos PNG (`public/assets/portraits/`):** 3 retratos pixel art 16-bit de alta qualidade em PNG para **Capitão América**, **Agente Peggy Carter** e **Caveira Vermelha**, carregados na `HUD.ts` (retrato do Capitão no card superior esquerdo) e na `DialogueBox.ts` (com fallback automático para o gerador procedural caso algum arquivo falte).
- **Sprites de Gameplay em Alta Definição (`PixelSpriteGen.ts`):**
  - **Resolução ampliada:** `48×48` para Capitão América e soldados comuns (`trooper`, `gunner`, `shock`); `64×64` para inimigos grandes (`heavy`, `subboss`) e **Caveira Vermelha**.
  - **Contorno Automático (*Auto-Outline*):** Pós-processamento `O(W×H)` diretamente na matriz ASCII (1px escuro nas bordas externas antes de pintar no Canvas2D), destacando fortemente os personagens sobre os cenários 3D com geração em `< 1ms` por frame.
  - **Sombreamento em 3 Tons:** Cada material (uniforme azul, armadura verde/cinza, pele, metal do escudo, crânio vermelho) utiliza *highlight*, *base* e *shadow*.
  - **Contrato de Animações (`EntityView.ts` / `AssetLoader.ts`):**
    - `idle1` / `idle2` (ciclo sutil de respiração e guarda).
    - `walk1` / `walk2` / `walk3` / `walk4` (ciclo completo de 4 frames de caminhada com balanço de braços e pernas).
    - Flag `guardBroken: boolean` para Soldado de Choque e Sub-chefe exibirem visualmente o escudo quebrado/ausente durante `STUNNED`.
    - **Smear Frames de Combate:** Arcos luminosos brancos/azuis/vermelhos desenhados diretamente nos frames de `attack1..4`, `bash` e `charging`.
    - **Feedback de Atordoamento (`stunned`):** Faíscas/estrelas girando sobre a cabeça em `STUNNED` / `STAGGER`.

### Ficha Visual por Personagem (Pacote Completo)
1. **Capitão América (`48×48`):** Capacete com "A" frontal e asinhas laterais bem recortadas, estrela de 5 pontas no peito, escamas sutis nos ombros, listras abdominais vermelho/branco, cinto tático com fivela dourada, luvas e botas vermelhas com dobra (cuff) e escudo de Vibranium com brilho metálico especular.
2. **Soldado Raso da Hydra (`48×48`):** Capacete clássico verde-oliva com viseira verde-limão brilhante, ombreiras amarelas, suspensórios/cinto tático e mochila militar.
3. **Atirador do Tesseract (`48×48`):** Uniforme azul-escuro tático, visor ciano luminoso, **mochila-reator do Tesseract** nas costas ligada por cabo brilhante ao rifle de energia.
4. **Soldado de Choque (`48×48`):** Armadura pesada grafite/preta, capacete fechado com visor amarelo e **escudo balístico alto da Hydra** com insígnia vermelha central (que some/racha quando sofre *Guard Break*).
5. **Brute Pesado (`64×64`):** Exoesqueleto largo com ombreiras gigantes, tubulações laranjas industriais, visor vermelho intimidador e manoplas metálicas massivas.
6. **Sub-Chefe — Exo-Flammenwerfer (`64×64`):** Armadura carmesim de comando com tanques de energia/combustível nas costas, elmo com crista metálica e escudo-canhão frontal energizado.
7. **Caveira Vermelha (`64×64`):** Crânio vermelho sombreado com cavidades oculares profundas e maxilar marcado, sobretudo longo preto/carmesim com gola alta, ombreiras douradas e braçadeira da Hydra; **Fase 1** com Pistola Luger do Tesseract e **Fase 2** com **olhos brilhando ciano, Cubo do Tesseract brilhante na mão e aura cósmica azul**.

### Critérios de Aceite do Marco 6
- Retratos PNG integrados na `HUD` e `DialogueBox` sem quebra de layout na viewport 16:9.
- Todos os 7 personagens renderizados em `48×48` / `64×64` com contorno automático, 3 tons, 4 frames de caminhada e smear frames.
- `npm test` (38+ testes) e `npm run build` 100% verdes.

---

## 10. Plano de Melhorias de Controles & Suporte Mobile (Marco 7)

### Controles Touch para Mobile/Tablet (`src/ui/TouchControls.ts`)
- **Joystick Virtual Flutuante (Lado Esquerdo):**
  - Surge sob o ponto de toque do polegar esquerdo (sem precisar acertar um centro fixo), traduzindo o deslocamento em movimento analógico suave nos eixos **X** e **Z** com *deadzone* configurável.
- **Cluster Ergonômico em Arco (Lado Direito):**
  - Botão principal **`ATK`** maior na base do polegar direito.
  - Botões **`JUMP`**, **`SHIELD`**, **`PARRY/GUARD`** e **`BASH`** dispostos em arco ergonômico ao redor de `ATK`.
  - Botão **`STAR` (Especial)** destacado que brilha e pulsa quando a barra de energia chega a 100%.
  - Botão discreto de **`PAUSE`** e **`FULLSCREEN`** no topo.
- **Multitouch Real & Safe Areas:** Implementado com **Pointer Events** (`pointerdown`, `pointermove`, `pointerup`, `pointercancel` com rastreamento de `pointerId`), permitindo segurar o joystick + segurar defesa + apertar dash simultaneamente sem conflito. Inclui `touch-action: none`, bloqueio de `contextmenu` (`preventDefault()` para evitar pop-up ao segurar `PARRY/GUARD`), bloqueio de zoom/scroll acidental e padding com `env(safe-area-inset-*)` para celulares com *notch* ou barra de gestos.

### Adaptação Híbrida de Orientação (Landscape + Portrait)
- **Modo Paisagem (Landscape):** O jogo ocupa a viewport panorâmica com os controles touch translúcidos sobrepostos nos cantos inferiores (e botão opcional para ativar Fullscreen API).
- **Modo Retrato (Portrait):** A viewport `16:9` do jogo fica ancorada na metade superior da tela e o painel de controles touch (joystick + arco de botões) ocupa a área escura inferior — **100% jogável em pé sem tampar a ação**, estilo portátil.

### Responsividade Universal, Haptics & Personalização (`InputBuffer.ts`, `InputManager.ts`, `Menus.ts`, `Storage.ts`)
- **Input Buffering Puro (`src/engine/InputBuffer.ts` — ~120ms / 7 frames):** Módulo TS puro (zero dependência de `window`/DOM, 100% testável em Vitest) que armazena comandos de ataque, pulo, *Shield Bash*, arremesso e especial por até 7 frames e os dispara automaticamente no primeiro frame livre, eliminando sensação de input perdido.
- **Detecção de 3 Dispositivos (`keyboard | gamepad | touch`):** `OnboardingPrompts` e dicas de diálogo adaptam os ícones automaticamente para Teclado, Gamepad ou Touch.
- **Vibração Haptica:** Suporte a **Gamepad Rumble** (`gamepad.vibrationActuator`) e **`navigator.vibrate`** em celulares Android durante Parries Perfeitos, *Guard Breaks*, Explosões e *Charging Star*, com toggle liga/desliga salvo em `localStorage`.
- **Remapeamento Livre de Teclas:** Aba dedicada no Menu de Pause permitindo clicar em qualquer ação e pressionar a nova tecla desejada, com detecção de conflitos e botão **Restaurar Padrão**.
- **Toggle de Controles Touch:** Opção `Auto` (exibe em telas touch / após 1º toque), `Sempre Ligado` (útil para testar no PC) ou `Desligado` (útil em tablets com gamepad/teclado externo).

### Critérios de Aceite do Marco 7
- Testes unitários Vitest em ambiente Node cobrindo `InputBuffer.ts` (buffer de 7 frames) e remapeamento/conflitos de teclas.
- Controles touch multitouch responsivos funcionando tanto em **Landscape** quanto em **Portrait**, sem scroll/zoom acidental.
- Remapeamento de teclas, toggle de vibração e toggle touch persistidos em `localStorage`.
- `npm test` e `npm run build` 100% verdes.

---

## 11. Plano de Upgrade Visual In-Game — Personagens 3D Low-Poly Articulados (Marco 8)

### Direção Visual & Acabamento PBR
- **Estética:** **Heroico Low-Poly Articulado com Texturas Pixel Art (`NearestFilter`) + Materiais PBR** (estilo *Minecraft Dungeons* / HD-2D 3D).
- **Materiais Diferenciados:**
  - *Uniformes / Tecido:* `MeshStandardMaterial` fosco (`roughness: 0.85, metalness: 0.05`) com texturas pixel art geradas em Canvas2D (estrela peitoral, listras abdominais, cinto, emblemas da Hydra).
  - *Escudo de Vibranium & Armaduras:* acabamento metálico (`metalness: 0.72, roughness: 0.25`) refletindo as luzes dinâmicas do cenário.
  - *Visores, Rifles & Cubo do Tesseract:* materiais emissivos de alta intensidade (`emissiveIntensity: 2.2+`) que acionam o `UnrealBloomPass` seletivamente.
- **Sombras 3D Reais:** Todas as peças do rig projetam sombras reais (`castShadow = true`) sobre o chão 3D, eliminando a necessidade de `customDepthMaterial` de recorte alpha, mantendo ainda a sombra de contato circular sob os pés para leitura perfeita da profundidade Z.

### Arquitetura do Rig Articulado (`src/render/CharacterRig3D.ts`)
- Hierarquia de juntas (`THREE.Group`) compartilhada entre herói e vilões, com proporções parametrizadas por classe (`scale`, largura de ombros, altura):
  - `root` → `body` (bobbing / inclinação / rotação `facing` suave em Y)
    - `torso` (tronco em V + cinto + textura frontal pixel art)
    - `head` (cabeça + capacete/asas 3D ou crânio 3D)
    - `leftArm` / `rightArm` (pivô no ombro → braço + luva + slot de escudo/arma)
    - `leftLeg` / `rightLeg` (pivô no quadril → perna + bota)
    - `stunRing` (estrelas 3D girando sobre a cabeça quando em `STUNNED` / `STAGGER`)
- **Animação Procedural Suave por Junta:**
  - *Idle:* respiração vertical suave no torso e leve balanço nos braços.
  - *Walk:* ciclo senoidal fluido de pernas e braços opostos com leve inclinação para frente.
  - *Combo 4 Hits:* rotação do tronco + extensão alternada de `rightArm` (Jab), `leftArm` (Cruzado), avanço do escudo (Golpe de Escudo) e gancho ascendente (Uppercut).
  - *Guard / Parry / Bash / Charging Star:* braço do escudo posicionado à frente do tronco; corpo inclinado em investida no Bash e *Charging Star*.
  - *Jump / Air Attack:* joelhos dobrados no pulo e perna estendida em voadora.
  - *Hurt / Downed:* inclinação para trás no impacto e rotação horizontal completa (`-Math.PI / 2`) quando derrubado no chão.

### Ficha 3D por Personagem
1. **Capitão América:** Capacete azul com asinhas 3D brancas laterais, peitoral texturizado com estrela + listras abdominais, luvas/botas vermelhas com dobra e **Escudo 3D de Vibranium** (cilindro fino chanfrado com textura circular) encaixado no braço esquerdo — que se oculta do braço e gira como disco 3D real no ar quando arremessado!
2. **Soldado Raso da Hydra:** Capacete verde-oliva 3D com visor limão emissivo, mochila militar nas costas e ombreiras amarelas.
3. **Atirador do Tesseract:** Mochila-reator ciano emissiva nas costas + rifle 3D de energia do Tesseract na mão direita com cano brilhante.
4. **Soldado de Choque:** Armadura grafite com visor amarelo emissivo e **escudo balístico 3D alto** no braço esquerdo (que desaparece visualmente ao sofrer *Guard Break*).
5. **Brute Pesado (`scale 1.35x`):** Ombreiras blindadas massivas, manoplas pesadas, visor vermelho emissivo e tubulações industriais laranjas nas costas.
6. **Sub-Chefe — Exo-Flammenwerfer (`scale 1.45x`):** Armadura carmesim com crista no elmo, tanques energizados nas costas e escudo-canhão frontal 3D.
7. **Caveira Vermelha (`scale 1.25x`):** Crânio vermelho 3D com cavidades oculares escuras (olhos brilhando ciano emissivo na Fase 2!), sobretudo militar longo preto/carmesim com gola alta e ombreiras douradas; **Fase 1** com Pistola Luger 3D e **Fase 2** com **Cubo do Tesseract 3D brilhante e girando** na mão!

### Critérios de Aceite do Marco 8
- Todos os 7 personagens + Escudo arremessado substituídos por rigs 3D articulados no `WorldView` (`EntityView.ts`), mantendo 100% da simulação pura (`src/sim/`) intacta.
- Geometrias e materiais compartilhados reutilizados com `dispose()` limpo ao trocar de fase/resetar.
- `npm test` (41+ testes) e `npm run build` 100% verdes, mantendo 60 FPS estáveis.
