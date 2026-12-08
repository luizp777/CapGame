# CapGame — Shield of Liberty (HD-2D Beat 'em Up)

> Beat 'em up 2.5D estilo arcade protagonizado pelo **Capitão América** contra a **Hydra** e o **Caveira Vermelha**, combinando sprites pixel art 2D (`32×32` e `48×48`) em cenários 3D com iluminação dinâmica, sombras e pós-processamento Bloom (**HD-2D**).

---

## Sumário

- [Visão Geral & Recursos](#visão-geral--recursos)
- [Como Rodar & Testar](#como-rodar--testar)
- [Controles (Teclado & Gamepad)](#controles-teclado--gamepad)
- [Campanha, Inimigos & Boss Rush](#campanha-inimigos--boss-rush)
- [Arquitetura do Projeto](#arquitetura-do-projeto)
- [Modo Debug](#modo-debug)
- [Documentação Adicional](#documentação-adicional)

---

## Visão Geral & Recursos

- **Combate Técnico & Dinâmico:**
  - Combo corpo a corpo de 4 golpes (4º golpe *Uppercut* lança inimigos para *Juggle*).
  - Arremesso de Escudo com **ricochete automático** (até 3 alvos) e retorno em arco.
  - **Defesa & Parry Perfeito** (janela de ~150ms) que anula dano, gera energia especial e **reflete projéteis de energia de volta ao atirador**.
  - **Shield Bash** (quebra escudos balísticos), **Agarrão & Arremesso em Dominó** e Especial **Charging Star**.
- **Estética HD-2D (Three.js):**
  - Viewport `16:9` responsiva no desktop e layout **híbrido mobile** (*edge-to-edge* em Paisagem e modo console portátil em Retrato), `NearestFilter` nos sprites, sombras projetadas + sombra de contato circular, `PointLight` dinâmicas e `UnrealBloomPass` seletivo.
  - Toggle de Qualidade Gráfica (*Alto* / *Baixo*, com perfil equilibrado automático no primeiro acesso mobile) e opções de conforto visual (*Screen Shake* e *Reduzir Flashes*).
- **Controles Mobile & Touch:**
  - Joystick flutuante com âncora visual (ou **D-Pad fixo de 8 direções** deslizável), arco ergonômico de botões com feedback de recarga/estado em tempo real (`ESCUDO`, `BASH`, `STAR`), ocultação automática durante diálogos e personalização de tamanho, opacidade e **Modo Canhoto** na aba *Controles & Mobile*.
- **Áudio Chiptune & SFX Retro (Web Audio API):**
  - Sintetizador de efeitos sonoros (anel de Vibranium, Parry, plasma, explosões) e sequenciador musical dinâmico por fase.
- **Rejogabilidade Arcade:**
  - 3 dificuldades (*Recruta*, *Vingador*, *Super-Soldado*), Ranking por fase (`S/A/B/C`), High Scores locais, **Seleção de Fase** e **Modo Boss Rush** desbloqueáveis ao vencer a campanha.

---

## Como Rodar & Testar

### Pré-requisitos
- Node.js `>= 20` e npm `>= 10`

### Instalação e Execução
```bash
# Instalar dependências
npm install

# Iniciar servidor de desenvolvimento (http://localhost:5173)
npm run dev

# Rodar suite de testes unitários (Vitest)
npm test

# Verificar tipagem TypeScript e gerar build de produção
npm run build
```

---

## Controles (Teclado & Gamepad)

| Ação | Teclado | Gamepad |
| :--- | :--- | :--- |
| **Mover (Eixo X e Profundidade Z)** | `WASD` ou `Setas` | Analógico Esquerdo / D-Pad |
| **Combo 4 Hits / Ataque Aéreo** | `J` ou `Z` | `X` / `Quadrado` |
| **Pular** | `K`, `X` ou `Espaço` | `A` / `Cruz` |
| **Arremessar Escudo (Ricochete)** | `L` ou `C` | `B` / `Círculo` |
| **Defesa / Parry Perfeito** | `U` ou `Shift` | `LB` / `L1` |
| **Shield Bash (Quebra-Guarda)** | `I` ou `V` | `RB` / `R1` |
| **Especial (*Charging Star*)** | `O` ou `Q` | `Y` / `Triângulo` |
| **Agarrão (Joelhada / Arremesso)** | Encostar → `J` / `Direção + J` | Encostar → `X` / `Direção + X` |
| **Pause / Move List / Opções** | `Esc` ou `P` | `Start` |

---

## Campanha, Inimigos & Boss Rush

1. **Fase 1 — Posto Avançado da Hydra na Neve (*Alpes, 1943*):** Soldados Rasos e Atiradores do Tesseract.
2. **Fase 2 — Fábrica de Armas do Tesseract:** Soldados de Choque (com escudo), Brutes Pesados (*Super Armor*), Barris Explosivos, Bobinas Elétricas e **Sub-Chefe Exo-Flammenwerfer**.
3. **Fase 3 — Hangar & Convés do Dirigível *Valkyrie*:** Ondas de elite e confronto multi-fase contra o **Caveira Vermelha** (Fase 1 tática + Fase 2 com Tesseract, teleporte, feixes no chão e Orbe Carregado devolvível por Parry).
4. **Modo Boss Rush (Desbloqueável):** Enfrente o Sub-chefe da Hydra e o Caveira Vermelha em sequência direta.

---

## Arquitetura do Projeto

A arquitetura separa estritamente a **simulação pura (`src/sim/`)** da **renderização Three.js (`src/render/`)**:

```text
src/
├── config/balance.ts      # Constantes de física, dano, frame data (60Hz) e dificuldades
├── sim/                   # Simulação 2.5D pura (zero dependência de Three.js/DOM)
│   ├── GameWorld.ts       # Estado da partida, Arena Locks, colisões e eventos
│   ├── Collision25D.ts    # Interseção X/Y com tolerância de profundidade Z
│   ├── ShieldProjectile.ts# Física do escudo, ricochete (até 3 alvos) e retorno
│   ├── EnergyProjectile.ts# Disparos de plasma e Orbe Carregado refletível
│   └── entities/          # CaptainAmerica, HydraEnemies, RedSkullBoss, Destructible
├── levels/                # Definições data-driven das 3 fases + Boss Rush
├── render/                # Cena Three.js, StageBuilder, EntityView, VFX e DebugOverlay3D
├── assets/                # AssetLoader unificado + PixelSpriteGen (32x32/48x48) + TileTextureGen
├── audio/                 # SoundManager e MusicSequencer (Web Audio API)
├── engine/                # GameLoop (60Hz fixed timestep) e InputManager (Teclado + Gamepad + Touch)
└── ui/                    # HUD, DialogueBox, OnboardingPrompts, Menus, TouchControls, TouchMath e Storage
tests/                     # Testes unitários Vitest cobrindo simulação e progressão
```

---

## Modo Debug

Pressione **`F1`** durante o jogo para ativar os wireframes 3D de Hurtboxes (verde), Hitboxes (vermelho/azul) e limites da faixa Z. Com o Debug ativo:
- `F2`: Limpa a onda atual de inimigos
- `F3`: Avança para a próxima fase da campanha
- `F4`: Enche a barra de Especial (*Charging Star*)
- `F5`: Alterna modo invencível

---

## Documentação Adicional

Consulte o plano completo de design, UX e marcos em [PLAN.md](./PLAN.md).
