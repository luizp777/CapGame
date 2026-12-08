import { SoundManager } from '../audio/SoundManager';
import { BALANCE, DifficultyLevel } from '../config/balance';
import { HapticsManager } from '../engine/Haptics';
import {
  BindableAction,
  cloneKeyBindings,
  DEFAULT_KEY_BINDINGS,
  rebindPrimaryKey,
} from '../engine/InputBuffer';
import { InputManager } from '../engine/InputManager';
import { CameraController, ShakeMode } from '../render/CameraController';
import { GraphicsQuality, RendererHD2D } from '../render/RendererHD2D';
import {
  RankGrade,
  UserSettings,
  loadHighScores,
  loadProgression,
  saveHighScore,
  saveSettings,
  saveStageProgress,
} from './Storage';
import { TouchControlStyle, TouchControls, TouchMode } from './TouchControls';

export type ScreenMode = 'TITLE' | 'PLAYING' | 'PAUSE' | 'GAMEOVER' | 'STAGE_CLEAR' | 'VICTORY';

export interface MenuCallbacks {
  onStartCampaign: (difficulty: DifficultyLevel, startStageIndex?: number) => void;
  onStartBossRush: (difficulty: DifficultyLevel) => void;
  onNextStage: () => void;
  onResumeGame: () => void;
  onContinueGame: () => void;
  onQuitToTitle: () => void;
  onSettingsChanged: (settings: UserSettings) => void;
}

/**
 * Gerencia Título (Dificuldade, Seleção de Fase, Boss Rush), Pause, Game Over e Vitória.
 */
export class Menus {
  private readonly root: HTMLElement;
  private readonly sound: SoundManager;
  private readonly callbacks: MenuCallbacks;
  public settings: UserSettings;
  public mode: ScreenMode = 'TITLE';

  constructor(
    container: HTMLElement,
    sound: SoundManager,
    initialSettings: UserSettings,
    callbacks: MenuCallbacks
  ) {
    this.sound = sound;
    this.settings = initialSettings;
    this.callbacks = callbacks;

    this.root = document.createElement('div');
    this.root.className = 'hq-menu-backdrop';
    container.appendChild(this.root);

    window.addEventListener('keydown', this.handleMenuNav);
    this.showTitle();
  }

  private handleMenuNav = (e: KeyboardEvent): void => {
    if (this.mode === 'PLAYING') return;
    if (e.code !== 'ArrowDown' && e.code !== 'ArrowUp' && e.code !== 'ArrowRight' && e.code !== 'ArrowLeft') {
      return;
    }
    const focusables = Array.from(
      this.root.querySelectorAll<HTMLElement>('button, select, input')
    ).filter((el) => el.offsetParent !== null);
    if (focusables.length === 0) return;

    const currentIdx = focusables.indexOf(document.activeElement as HTMLElement);
    const forward = e.code === 'ArrowDown' || e.code === 'ArrowRight';
    if (document.activeElement?.tagName === 'SELECT' || document.activeElement?.tagName === 'INPUT') {
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') return;
    }
    e.preventDefault();
    const nextIdx =
      currentIdx === -1
        ? 0
        : (currentIdx + (forward ? 1 : -1) + focusables.length) % focusables.length;
    focusables[nextIdx].focus();
    this.sound.playSfx('menu_move');
  };

  public showTitle(): void {
    this.mode = 'TITLE';
    const scores = loadHighScores();
    const prog = loadProgression();

    const scoreRows =
      scores.length > 0
        ? scores
            .map(
              (s, i) =>
                `<div class="hq-score-row">#${i + 1} — ${String(s.score).padStart(6, '0')} [${s.rank}] (${s.mode})</div>`
            )
            .join('')
        : '<div class="hq-score-row">Nenhum recorde registrado ainda</div>';

    const stageOptions = prog.campaignCleared
      ? `
        <div class="hq-btn-row" style="flex-wrap:wrap">
          <button class="hq-btn" id="btn-s1">FASE 1 (${prog.stageRanks['stage1'] ?? '-'})</button>
          <button class="hq-btn" id="btn-s2">FASE 2 (${prog.stageRanks['stage2'] ?? '-'})</button>
          <button class="hq-btn" id="btn-s3">FASE 3 (${prog.stageRanks['stage3'] ?? '-'})</button>
          <button class="hq-btn hq-btn-danger" id="btn-bossrush">BOSS RUSH</button>
        </div>
      `
      : '<div style="font-size:11px;color:#94a3b8">Derrote o Caveira Vermelha para liberar Seleção de Fase & Boss Rush!</div>';

    this.root.style.display = 'flex';
    this.root.innerHTML = `
      <div class="hq-panel hq-title-panel">
        <div class="hq-subtitle">EDIÇÃO ARCADE COMPLETA — HD-2D</div>
        <h1 class="hq-logo">CAPTAIN AMERICA<br/><span>SHIELD OF LIBERTY</span></h1>
        <div class="hq-diff-row">
          <label for="sel-diff"><b>Dificuldade:</b></label>
          <select id="sel-diff" class="hq-select">
            <option value="recruit" ${this.settings.difficulty === 'recruit' ? 'selected' : ''}>Recruta (Fácil)</option>
            <option value="avenger" ${this.settings.difficulty === 'avenger' ? 'selected' : ''}>Vingador (Arcade)</option>
            <option value="super_soldier" ${this.settings.difficulty === 'super_soldier' ? 'selected' : ''}>Super-Soldado (Difícil)</option>
          </select>
        </div>
        <div class="hq-btn-group">
          <button class="hq-btn hq-btn-primary" id="btn-start">INICIAR CAMPANHA</button>
        </div>
        ${stageOptions}
        <div class="hq-highscores">
          <div class="hq-hs-title">TOP HIGH SCORES</div>
          ${scoreRows}
        </div>
      </div>
    `;

    const diffSelect = this.root.querySelector('#sel-diff') as HTMLSelectElement | null;
    diffSelect?.addEventListener('change', () => {
      this.settings.difficulty = diffSelect.value as DifficultyLevel;
      this.applyAndSave();
    });

    const startBtn = this.root.querySelector('#btn-start') as HTMLButtonElement | null;
    startBtn?.focus();
    startBtn?.addEventListener('click', () => {
      this.sound.unlock();
      this.sound.playSfx('menu_select');
      this.hide();
      this.callbacks.onStartCampaign(this.settings.difficulty, 0);
    });

    this.root.querySelector('#btn-s1')?.addEventListener('click', () => {
      this.sound.unlock();
      this.hide();
      this.callbacks.onStartCampaign(this.settings.difficulty, 0);
    });
    this.root.querySelector('#btn-s2')?.addEventListener('click', () => {
      this.sound.unlock();
      this.hide();
      this.callbacks.onStartCampaign(this.settings.difficulty, 1);
    });
    this.root.querySelector('#btn-s3')?.addEventListener('click', () => {
      this.sound.unlock();
      this.hide();
      this.callbacks.onStartCampaign(this.settings.difficulty, 2);
    });
    this.root.querySelector('#btn-bossrush')?.addEventListener('click', () => {
      this.sound.unlock();
      this.hide();
      this.callbacks.onStartBossRush(this.settings.difficulty);
    });
  }

  public showPause(): void {
    this.mode = 'PAUSE';
    this.root.style.display = 'flex';
    this.root.innerHTML = `
      <div class="hq-panel hq-pause-panel">
        <h2>JOGO PAUSADO (${BALANCE.DIFFICULTIES[this.settings.difficulty].label})</h2>
        <div class="hq-tabs">
          <button class="hq-tab active" id="tab-controls">MOVE LIST</button>
          <button class="hq-tab" id="tab-options">ÁUDIO & CONFORTO</button>
          <button class="hq-tab" id="tab-rebind">CONTROLES & MOBILE</button>
        </div>
        <div id="pause-body"></div>
        <div class="hq-btn-row">
          <button class="hq-btn hq-btn-primary" id="btn-resume">CONTINUAR [ESC]</button>
          <button class="hq-btn hq-btn-danger" id="btn-quit">SAIR AO TÍTULO</button>
        </div>
      </div>
    `;

    const body = this.root.querySelector('#pause-body')!;
    const tabControls = this.root.querySelector('#tab-controls')!;
    const tabOptions = this.root.querySelector('#tab-options')!;
    const tabRebind = this.root.querySelector('#tab-rebind')!;

    let activeRebindCleanup: (() => void) | null = null;
    const cancelPendingRebind = () => {
      activeRebindCleanup?.();
      activeRebindCleanup = null;
    };

    const setActiveTab = (el: Element) => {
      cancelPendingRebind();
      tabControls.classList.remove('active');
      tabOptions.classList.remove('active');
      tabRebind.classList.remove('active');
      el.classList.add('active');
    };

    const renderControls = () => {
      setActiveTab(tabControls);
      body.innerHTML = `
        <div class="hq-movelist">
          <div><b>Mover (X / Z):</b> WASD / Setas | Analógico / D-Pad</div>
          <div><b>Combo 4 Hits:</b> J / Z | X / Quadrado</div>
          <div><b>Pular / Voadora:</b> K / X / Espaço | A / Cruz</div>
          <div><b>Arremessar Escudo:</b> L / C | B / Círculo</div>
          <div><b>Defesa / Parry:</b> U / Shift | LB / L1 (reflete tiros!)</div>
          <div><b>Shield Bash:</b> I / V | RB / R1 (quebra escudos!)</div>
          <div><b>Agarrão:</b> Encoste → J (Joelhada) / Direção+J (Arremesso)</div>
          <div><b>Charging Star:</b> O / Q | Y / Triângulo (barra azul cheia)</div>
          <div><b>Debug 3D:</b> F1</div>
        </div>
      `;
    };

    const renderOptions = () => {
      setActiveTab(tabOptions);
      body.innerHTML = `
        <div class="hq-options-grid">
          <label>Volume SFX: <input type="range" id="opt-sfx" min="0" max="1" step="0.05" value="${this.settings.sfxVolume}"/></label>
          <label>Volume BGM: <input type="range" id="opt-bgm" min="0" max="1" step="0.05" value="${this.settings.bgmVolume}"/></label>
          <label>Qualidade HD-2D:
            <select id="opt-qual">
              <option value="high" ${this.settings.quality === 'high' ? 'selected' : ''}>Alto (Shadows + Bloom)</option>
              <option value="low" ${this.settings.quality === 'low' ? 'selected' : ''}>Baixo (Performance)</option>
            </select>
          </label>
          <label>Screen Shake:
            <select id="opt-shake">
              <option value="normal" ${this.settings.shakeMode === 'normal' ? 'selected' : ''}>Normal</option>
              <option value="reduced" ${this.settings.shakeMode === 'reduced' ? 'selected' : ''}>Reduzido</option>
              <option value="off" ${this.settings.shakeMode === 'off' ? 'selected' : ''}>Desligado</option>
            </select>
          </label>
          <label class="hq-check">
            <input type="checkbox" id="opt-flash" ${this.settings.reduceFlashes ? 'checked' : ''}/>
            Reduzir Flashes de Impacto
          </label>
        </div>
      `;

      body.querySelector('#opt-sfx')?.addEventListener('input', (e) => {
        this.settings.sfxVolume = Number((e.target as HTMLInputElement).value);
        this.applyAndSave();
      });
      body.querySelector('#opt-bgm')?.addEventListener('input', (e) => {
        this.settings.bgmVolume = Number((e.target as HTMLInputElement).value);
        this.applyAndSave();
      });
      body.querySelector('#opt-qual')?.addEventListener('change', (e) => {
        this.settings.quality = (e.target as HTMLSelectElement).value as GraphicsQuality;
        this.applyAndSave();
      });
      body.querySelector('#opt-shake')?.addEventListener('change', (e) => {
        this.settings.shakeMode = (e.target as HTMLSelectElement).value as ShakeMode;
        this.applyAndSave();
      });
      body.querySelector('#opt-flash')?.addEventListener('change', (e) => {
        this.settings.reduceFlashes = (e.target as HTMLInputElement).checked;
        this.applyAndSave();
      });
    };

    const actionLabels: Record<BindableAction, string> = {
      moveLeft: 'Mover Esquerda',
      moveRight: 'Mover Direita',
      moveUp: 'Mover Cima (Z)',
      moveDown: 'Mover Baixo (Z)',
      attack: 'Ataque / Combo',
      jump: 'Pular',
      throw: 'Arremessar Escudo',
      guard: 'Defesa / Parry',
      bash: 'Shield Bash',
      special: 'Charging Star',
    };

    const renderRebind = () => {
      setActiveTab(tabRebind);
      const rows = (Object.keys(actionLabels) as BindableAction[])
        .map(
          (act) => `
          <div class="hq-rebind-row">
            <span>${actionLabels[act]}</span>
            <button class="hq-rebind-btn" data-rebind="${act}">${this.settings.keyBindings[act][0] ?? '-'}</button>
          </div>`
        )
        .join('');

      body.innerHTML = `
        <div class="hq-options-grid">
          <label>Controles Touch:
            <select id="opt-touch">
              <option value="auto" ${this.settings.touchMode === 'auto' ? 'selected' : ''}>Automático</option>
              <option value="on" ${this.settings.touchMode === 'on' ? 'selected' : ''}>Sempre Ligado</option>
              <option value="off" ${this.settings.touchMode === 'off' ? 'selected' : ''}>Desligado</option>
            </select>
          </label>
          <label>Movimento Touch:
            <select id="opt-touch-style">
              <option value="joystick" ${this.settings.touchStyle === 'joystick' ? 'selected' : ''}>Joystick Flutuante</option>
              <option value="dpad" ${this.settings.touchStyle === 'dpad' ? 'selected' : ''}>D-Pad Fixo (8 dir.)</option>
            </select>
          </label>
          <label>Tamanho Botões (<span id="lbl-tscale">${Math.round(this.settings.touchScale * 100)}%</span>):
            <input type="range" id="opt-touch-scale" min="0.8" max="1.25" step="0.05" value="${this.settings.touchScale}"/>
          </label>
          <label>Opacidade Paisagem (<span id="lbl-topac">${Math.round(this.settings.touchOpacity * 100)}%</span>):
            <input type="range" id="opt-touch-opacity" min="0.35" max="1" step="0.05" value="${this.settings.touchOpacity}"/>
          </label>
          <label class="hq-check">
            <input type="checkbox" id="opt-touch-left" ${this.settings.touchLeftHanded ? 'checked' : ''}/>
            Modo Canhoto (Inverter Lados)
          </label>
          <label class="hq-check">
            <input type="checkbox" id="opt-haptics" ${this.settings.hapticsEnabled ? 'checked' : ''}/>
            Vibração Haptica (Gamepad / Mobile)
          </label>
          <hr style="border-color:#1e3a8a"/>
          ${rows}
          <button class="hq-btn" id="btn-reset-keys" style="padding:5px;font-size:11px">RESTAURAR PADRÃO</button>
        </div>
      `;

      body.querySelector('#opt-touch')?.addEventListener('change', (e) => {
        this.settings.touchMode = (e.target as HTMLSelectElement).value as TouchMode;
        this.applyAndSave();
      });
      body.querySelector('#opt-touch-style')?.addEventListener('change', (e) => {
        this.settings.touchStyle = (e.target as HTMLSelectElement).value as TouchControlStyle;
        this.applyAndSave();
      });
      body.querySelector('#opt-touch-scale')?.addEventListener('input', (e) => {
        const val = Number((e.target as HTMLInputElement).value);
        this.settings.touchScale = val;
        const lbl = body.querySelector('#lbl-tscale');
        if (lbl) lbl.textContent = `${Math.round(val * 100)}%`;
        this.applyAndSave();
      });
      body.querySelector('#opt-touch-opacity')?.addEventListener('input', (e) => {
        const val = Number((e.target as HTMLInputElement).value);
        this.settings.touchOpacity = val;
        const lbl = body.querySelector('#lbl-topac');
        if (lbl) lbl.textContent = `${Math.round(val * 100)}%`;
        this.applyAndSave();
      });
      body.querySelector('#opt-touch-left')?.addEventListener('change', (e) => {
        this.settings.touchLeftHanded = (e.target as HTMLInputElement).checked;
        this.applyAndSave();
      });
      body.querySelector('#opt-haptics')?.addEventListener('change', (e) => {
        this.settings.hapticsEnabled = (e.target as HTMLInputElement).checked;
        this.applyAndSave();
      });
      body.querySelector('#btn-reset-keys')?.addEventListener('click', () => {
        cancelPendingRebind();
        this.settings.keyBindings = cloneKeyBindings(DEFAULT_KEY_BINDINGS);
        this.applyAndSave();
        renderRebind();
      });

      body.querySelectorAll<HTMLButtonElement>('[data-rebind]').forEach((btn) => {
        btn.addEventListener('click', () => {
          cancelPendingRebind();
          const act = btn.dataset.rebind as BindableAction;
          btn.textContent = 'Pressione...';
          const onKey = (ev: KeyboardEvent) => {
            ev.preventDefault();
            ev.stopPropagation();
            cancelPendingRebind();
            if (ev.code !== 'Escape') {
              const res = rebindPrimaryKey(this.settings.keyBindings, act, ev.code);
              this.settings.keyBindings = res.bindings;
              this.applyAndSave();
            }
            renderRebind();
          };
          activeRebindCleanup = () => {
            window.removeEventListener('keydown', onKey, true);
          };
          window.addEventListener('keydown', onKey, true);
        });
      });
    };

    renderControls();
    tabControls.addEventListener('click', renderControls);
    tabOptions.addEventListener('click', renderOptions);
    tabRebind.addEventListener('click', renderRebind);

    const resumeBtn = this.root.querySelector('#btn-resume') as HTMLButtonElement | null;
    resumeBtn?.focus();
    resumeBtn?.addEventListener('click', () => {
      cancelPendingRebind();
      this.sound.playSfx('menu_select');
      this.hide();
      this.callbacks.onResumeGame();
    });

    this.root.querySelector('#btn-quit')?.addEventListener('click', () => {
      cancelPendingRebind();
      if (window.confirm('Deseja abandonar a missão atual e voltar ao Título?')) {
        this.callbacks.onQuitToTitle();
      }
    });
  }

  public showGameOver(continuesLeft: number, score: number): void {
    this.mode = 'GAMEOVER';
    this.root.style.display = 'flex';
    this.root.innerHTML = `
      <div class="hq-panel">
        <h2 style="color:#ef4444">MISSÃO FRACASSADA</h2>
        <p>SCORE FINAL: <b>${score}</b></p>
        <p>Continues restantes: <b>${continuesLeft}</b></p>
        <div class="hq-btn-row">
          ${
            continuesLeft > 0
              ? '<button class="hq-btn hq-btn-primary" id="btn-cont">USAR CONTINUE</button>'
              : ''
          }
          <button class="hq-btn" id="btn-title">VOLTAR AO TÍTULO</button>
        </div>
      </div>
    `;

    const primaryBtn = (this.root.querySelector('#btn-cont') ??
      this.root.querySelector('#btn-title')) as HTMLButtonElement | null;
    primaryBtn?.focus();

    this.root.querySelector('#btn-cont')?.addEventListener('click', () => {
      this.sound.playSfx('menu_select');
      this.hide();
      this.callbacks.onContinueGame();
    });

    this.root.querySelector('#btn-title')?.addEventListener('click', () => {
      this.callbacks.onQuitToTitle();
    });
  }

  public showStageClear(stats: {
    stageId: string;
    stageName: string;
    hasNextStage: boolean;
    isFinalVictory: boolean;
    score: number;
    timeSec: number;
    damageTaken: number;
    maxCombo: number;
    parries: number;
    rank: RankGrade;
  }): void {
    this.mode = stats.isFinalVictory ? 'VICTORY' : 'STAGE_CLEAR';
    const modeLabel = stats.stageId === 'boss_rush' ? 'Boss Rush' : 'Campanha';
    saveHighScore(stats.score, stats.rank, modeLabel);
    saveStageProgress(stats.stageId, stats.rank, stats.isFinalVictory);

    this.root.style.display = 'flex';
    this.root.innerHTML = `
      <div class="hq-panel">
        <div class="hq-subtitle">${stats.isFinalVictory ? 'VITÓRIA TOTAL!' : `${stats.stageName} CONCLUÍDA!`}</div>
        <h2>${stats.isFinalVictory ? 'O TESSERACT ESTÁ SEGURO!' : 'MISSÃO CUMPRIDA'}</h2>
        <div class="hq-rank-badge">RANK ${stats.rank}</div>
        <div class="hq-movelist">
          <div><b>Score Total:</b> ${stats.score}</div>
          <div><b>Tempo:</b> ${stats.timeSec.toFixed(1)}s</div>
          <div><b>Dano Recebido:</b> ${stats.damageTaken}</div>
          <div><b>Maior Combo:</b> ${stats.maxCombo} HITS</div>
          <div><b>Parries Perfeitos:</b> ${stats.parries}</div>
        </div>
        ${
          stats.isFinalVictory
            ? '<div style="font-size:12px;color:#38bdf8">Seleção de Fase e Modo Boss Rush desbloqueados no Menu Principal!</div>'
            : ''
        }
        <div class="hq-btn-row">
          ${
            stats.hasNextStage
              ? '<button class="hq-btn hq-btn-primary" id="btn-next">PRÓXIMA FASE ➔</button>'
              : '<button class="hq-btn hq-btn-primary" id="btn-title">MENU PRINCIPAL</button>'
          }
          ${
            stats.hasNextStage
              ? '<button class="hq-btn" id="btn-title">MENU PRINCIPAL</button>'
              : ''
          }
        </div>
      </div>
    `;

    const primaryBtn = (this.root.querySelector('#btn-next') ??
      this.root.querySelector('#btn-title')) as HTMLButtonElement | null;
    primaryBtn?.focus();

    this.root.querySelector('#btn-next')?.addEventListener('click', () => {
      this.sound.playSfx('menu_select');
      this.hide();
      this.callbacks.onNextStage();
    });
    this.root.querySelector('#btn-title')?.addEventListener('click', () => {
      this.callbacks.onQuitToTitle();
    });
  }

  public hide(): void {
    this.mode = 'PLAYING';
    this.root.style.display = 'none';
  }

  private applyAndSave(): void {
    saveSettings(this.settings);
    this.callbacks.onSettingsChanged(this.settings);
  }
}

export function applySettingsToSystems(
  settings: UserSettings,
  sound: SoundManager,
  renderer: RendererHD2D,
  cam: CameraController,
  haptics?: HapticsManager,
  touch?: TouchControls,
  input?: InputManager
): void {
  sound.sfxVolume = settings.sfxVolume;
  sound.bgmVolume = settings.bgmVolume;
  sound.sfxMuted = settings.sfxMuted;
  sound.bgmMuted = settings.bgmMuted;
  sound.applyVolumes();

  renderer.setQuality(settings.quality);
  cam.shakeMode = settings.shakeMode;
  if (haptics) haptics.enabled = settings.hapticsEnabled;
  if (touch) {
    touch.setMode(settings.touchMode);
    touch.applyConfig({
      style: settings.touchStyle,
      scale: settings.touchScale,
      opacity: settings.touchOpacity,
      leftHanded: settings.touchLeftHanded,
    });
  }
  if (input) input.bindings = settings.keyBindings;
}
