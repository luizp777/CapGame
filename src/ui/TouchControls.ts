import { BufferedAction } from '../engine/InputBuffer';
import { TouchInputState } from '../engine/InputManager';
import { computeDpadDirection, computeJoystickDirection } from './TouchMath';

export type TouchMode = 'auto' | 'on' | 'off';
export type TouchControlStyle = 'joystick' | 'dpad';

export interface TouchVisualConfig {
  style: TouchControlStyle;
  scale: number;
  opacity: number;
  leftHanded: boolean;
}

export interface TouchActionStatus {
  hasShield: boolean;
  bashCooldownRatio: number;
  specialRatio: number;
  specialReady: boolean;
}

/**
 * Controles Touch Mobile/Tablet com Joystick Virtual Flutuante (com âncora),
 * D-Pad fixo de 8 direções e Arco Ergonômico de Botões com feedback de recarga.
 */
export class TouchControls {
  private readonly root: HTMLElement;
  private readonly joyZone: HTMLElement;
  private readonly joyBase: HTMLElement;
  private readonly joyKnob: HTMLElement;
  private readonly dpadZone: HTMLElement;
  private readonly dpadPad: HTMLElement;
  private readonly dpadDirs: Record<'up' | 'down' | 'left' | 'right', HTMLElement>;
  private readonly starBtn: HTMLElement;
  private readonly shieldBtn: HTMLElement;
  private readonly bashBtn: HTMLElement;
  private readonly fsBtn: HTMLElement | null;

  private joyPointerId: number | null = null;
  private dpadPointerId: number | null = null;
  private joyOrigin = { x: 0, y: 0 };

  public mode: TouchMode = 'auto';
  public style: TouchControlStyle = 'joystick';
  private hasDetectedTouch = false;
  private activeInGameplay = false;
  private dialogueActive = false;

  public readonly state: TouchInputState = {
    moveX: 0,
    moveZ: 0,
    guardHeld: false,
    justPressed: {
      jump: false,
      attack: false,
      throw: false,
      guard: false,
      bash: false,
      special: false,
    },
  };

  constructor(
    wrapper: HTMLElement,
    callbacks: {
      onPause: () => void;
      onTouchActivity: () => void;
    }
  ) {
    this.hasDetectedTouch =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0);

    this.root = document.createElement('div');
    this.root.className = 'hq-touch-layer';
    this.root.style.display = 'none';
    this.root.innerHTML = `
      <div class="hq-touch-top-bar">
        <button class="hq-tbtn-mini" id="tbtn-pause" type="button">❚❚ PAUSE</button>
        <button class="hq-tbtn-mini" id="tbtn-fs" type="button">⛶ TELA CHEIA</button>
      </div>
      <div class="hq-touch-play">
        <div class="hq-move-wrap">
          <div class="hq-joy-zone" id="hq-joy-zone">
            <div class="hq-joy-base resting" id="hq-joy-base">
              <div class="hq-joy-knob" id="hq-joy-knob"></div>
            </div>
            <div class="hq-joy-hint">MOVER</div>
          </div>
          <div class="hq-dpad-zone" id="hq-dpad-zone" style="display:none">
            <div class="hq-dpad-pad" id="hq-dpad-pad">
              <span class="hq-dpad-arm up" data-dir="up">▲</span>
              <span class="hq-dpad-arm down" data-dir="down">▼</span>
              <span class="hq-dpad-arm left" data-dir="left">◀</span>
              <span class="hq-dpad-arm right" data-dir="right">▶</span>
              <span class="hq-dpad-center"></span>
            </div>
          </div>
        </div>
        <div class="hq-action-arc">
          <button class="hq-tbtn hq-tbtn-star" data-act="special" id="tbtn-star" type="button">
            <span class="hq-tbtn-ico"><svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.3 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z"/></svg></span>
            <span class="hq-tbtn-lbl">STAR</span>
          </button>
          <button class="hq-tbtn hq-tbtn-bash" data-act="bash" id="tbtn-bash" type="button">
            <span class="hq-tbtn-ico"><svg viewBox="0 0 24 24"><path d="M13 2L4 14h6l-1 8 9-12h-6z"/></svg></span>
            <span class="hq-tbtn-lbl">BASH</span>
          </button>
          <button class="hq-tbtn hq-tbtn-parry" data-act="guard" id="tbtn-parry" type="button">
            <span class="hq-tbtn-ico"><svg viewBox="0 0 24 24"><path d="M12 2L4 5v6.1c0 5.1 3.4 9.7 8 10.9 4.6-1.2 8-5.8 8-10.9V5l-8-3zm0 3.2l5 1.9v4c0 3.6-2.2 6.9-5 7.9V5.2z"/></svg></span>
            <span class="hq-tbtn-lbl">PARRY</span>
          </button>
          <button class="hq-tbtn hq-tbtn-shield" data-act="throw" id="tbtn-shield" type="button">
            <span class="hq-tbtn-ico"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/></svg></span>
            <span class="hq-tbtn-lbl">ESCUDO</span>
          </button>
          <button class="hq-tbtn hq-tbtn-jump" data-act="jump" type="button">
            <span class="hq-tbtn-ico"><svg viewBox="0 0 24 24"><path d="M12 4l-7 8h4.5v8h5v-8H19z"/></svg></span>
            <span class="hq-tbtn-lbl">PULO</span>
          </button>
          <button class="hq-tbtn hq-tbtn-atk" data-act="attack" type="button">
            <span class="hq-tbtn-ico"><svg viewBox="0 0 24 24"><path d="M18 8h-1V6a2 2 0 0 0-2-2 2 2 0 0 0-1.4.6A2 2 0 0 0 12 3a2 2 0 0 0-2 2v1H9a2 2 0 0 0-2 2v4l-1.3-1.3a1.5 1.5 0 0 0-2.1 2.1L7.8 18a4 4 0 0 0 2.8 1.2H16a4 4 0 0 0 4-4V10a2 2 0 0 0-2-2z"/></svg></span>
            <span class="hq-tbtn-lbl">ATK</span>
          </button>
        </div>
      </div>
    `;
    wrapper.appendChild(this.root);

    this.joyZone = this.root.querySelector('#hq-joy-zone')!;
    this.joyBase = this.root.querySelector('#hq-joy-base')!;
    this.joyKnob = this.root.querySelector('#hq-joy-knob')!;
    this.dpadZone = this.root.querySelector('#hq-dpad-zone')!;
    this.dpadPad = this.root.querySelector('#hq-dpad-pad')!;
    this.dpadDirs = {
      up: this.root.querySelector('[data-dir="up"]')!,
      down: this.root.querySelector('[data-dir="down"]')!,
      left: this.root.querySelector('[data-dir="left"]')!,
      right: this.root.querySelector('[data-dir="right"]')!,
    };
    this.starBtn = this.root.querySelector('#tbtn-star')!;
    this.shieldBtn = this.root.querySelector('#tbtn-shield')!;
    this.bashBtn = this.root.querySelector('#tbtn-bash')!;
    this.fsBtn = this.root.querySelector('#tbtn-fs');

    // Oculta o botão de Tela Cheia em navegadores sem Fullscreen API (ex.: iOS Safari)
    const canFullscreen =
      typeof document !== 'undefined' &&
      Boolean(document.documentElement.requestFullscreen);
    if (this.fsBtn && !canFullscreen) {
      this.fsBtn.style.display = 'none';
    }

    // Bloqueia menu de contexto ao segurar botões (como PARRY/GUARD)
    this.root.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener(
      'pointerdown',
      (e) => {
        if (e.pointerType === 'touch') {
          this.hasDetectedTouch = true;
          this.refreshVisibility();
        }
      },
      { passive: true }
    );

    // Joystick flutuante com âncora visual em repouso e deadzone circular
    this.joyZone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      callbacks.onTouchActivity();
      if (this.joyPointerId !== null) return;
      this.joyPointerId = e.pointerId;
      this.joyZone.setPointerCapture(e.pointerId);
      const rect = this.joyZone.getBoundingClientRect();
      this.joyOrigin = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      this.joyBase.classList.remove('resting');
      this.joyBase.style.left = `${this.joyOrigin.x - 48}px`;
      this.joyBase.style.top = `${this.joyOrigin.y - 48}px`;
      this.joyKnob.style.transform = 'translate(0px, 0px)';
    });

    this.joyZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.joyPointerId) return;
      e.preventDefault();
      const rect = this.joyZone.getBoundingClientRect();
      const dx = e.clientX - rect.left - this.joyOrigin.x;
      const dy = e.clientY - rect.top - this.joyOrigin.y;
      const res = computeJoystickDirection(dx, dy, 44, 0.22);
      this.joyKnob.style.transform = `translate(${res.knobX}px, ${res.knobY}px)`;
      this.state.moveX = res.moveX;
      this.state.moveZ = res.moveZ;
    });

    const releaseJoy = (e: PointerEvent) => {
      if (e.pointerId !== this.joyPointerId) return;
      this.joyPointerId = null;
      this.resetJoystickVisual();
      this.state.moveX = 0;
      this.state.moveZ = 0;
    };
    this.joyZone.addEventListener('pointerup', releaseJoy);
    this.joyZone.addEventListener('pointercancel', releaseJoy);

    // D-Pad fixo de 8 direções (suporta toque e deslize contínuo)
    const updateDpadFromEvent = (e: PointerEvent) => {
      const rect = this.dpadPad.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const normX = (e.clientX - cx) / (rect.width / 2);
      const normY = (e.clientY - cy) / (rect.height / 2);
      const res = computeDpadDirection(normX, normY, 0.2);
      this.state.moveX = res.moveX;
      this.state.moveZ = res.moveZ;
      this.syncDpadVisuals(res.moveX, res.moveZ);
    };

    this.dpadZone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      callbacks.onTouchActivity();
      if (this.dpadPointerId !== null) return;
      this.dpadPointerId = e.pointerId;
      this.dpadZone.setPointerCapture(e.pointerId);
      updateDpadFromEvent(e);
    });

    this.dpadZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.dpadPointerId) return;
      e.preventDefault();
      updateDpadFromEvent(e);
    });

    const releaseDpad = (e: PointerEvent) => {
      if (e.pointerId !== this.dpadPointerId) return;
      this.dpadPointerId = null;
      this.state.moveX = 0;
      this.state.moveZ = 0;
      this.syncDpadVisuals(0, 0);
    };
    this.dpadZone.addEventListener('pointerup', releaseDpad);
    this.dpadZone.addEventListener('pointercancel', releaseDpad);

    // Botões de ação multitouch
    const actionBtns = this.root.querySelectorAll<HTMLButtonElement>('[data-act]');
    actionBtns.forEach((btn) => {
      const act = btn.dataset.act as BufferedAction;
      const activePointers = new Set<number>();

      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        callbacks.onTouchActivity();
        activePointers.add(e.pointerId);
        btn.setPointerCapture(e.pointerId);
        btn.classList.add('pressed');
        this.state.justPressed[act] = true;
        if (act === 'guard') {
          this.state.guardHeld = true;
        }
      });

      const releaseBtn = (e: PointerEvent) => {
        activePointers.delete(e.pointerId);
        if (activePointers.size === 0) {
          btn.classList.remove('pressed');
          if (act === 'guard') {
            this.state.guardHeld = false;
          }
        }
      };
      btn.addEventListener('pointerup', releaseBtn);
      btn.addEventListener('pointercancel', releaseBtn);
    });

    this.root.querySelector('#tbtn-pause')?.addEventListener('click', (e) => {
      e.preventDefault();
      callbacks.onPause();
    });

    this.fsBtn?.addEventListener('click', async (e) => {
      e.preventDefault();
      try {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen?.();
          const orient = screen.orientation as { lock?: (o: string) => Promise<void> } | undefined;
          await orient?.lock?.('landscape').catch(() => {});
        } else {
          await document.exitFullscreen?.();
        }
      } catch {
        // Ignora bloqueios de orientação/fullscreen do navegador
      }
    });
  }

  public setMode(mode: TouchMode): void {
    this.mode = mode;
    this.refreshVisibility();
  }

  public applyConfig(cfg: TouchVisualConfig): void {
    this.style = cfg.style;
    this.root.style.setProperty('--touch-scale', String(cfg.scale));
    this.root.style.setProperty('--touch-opacity', String(cfg.opacity));
    this.root.classList.toggle('left-handed', cfg.leftHanded);

    const isDpad = cfg.style === 'dpad';
    this.joyZone.style.display = isDpad ? 'none' : 'flex';
    this.dpadZone.style.display = isDpad ? 'flex' : 'none';
    this.resetState();
  }

  public setGameplayVisible(visible: boolean): void {
    this.activeInGameplay = visible;
    if (!visible) {
      this.resetState();
    }
    this.refreshVisibility();
  }

  public setDialogueActive(active: boolean): void {
    this.dialogueActive = active;
    if (active) {
      this.resetState();
    }
    this.refreshVisibility();
  }

  public resetState(): void {
    this.joyPointerId = null;
    this.dpadPointerId = null;
    this.resetJoystickVisual();
    this.syncDpadVisuals(0, 0);
    this.state.moveX = 0;
    this.state.moveZ = 0;
    this.state.guardHeld = false;
    for (const k of Object.keys(this.state.justPressed) as BufferedAction[]) {
      this.state.justPressed[k] = false;
    }
    this.root.querySelectorAll('.hq-tbtn.pressed').forEach((el) => {
      el.classList.remove('pressed');
    });
  }

  public updateStatus(status: TouchActionStatus): void {
    this.shieldBtn.classList.toggle('unavailable', !status.hasShield);

    const cdPct = Math.max(0, Math.min(100, Math.round(status.bashCooldownRatio * 100)));
    this.bashBtn.classList.toggle('cooldown', cdPct > 0);
    this.bashBtn.style.setProperty('--cd-pct', `${cdPct}%`);

    const spPct = Math.max(0, Math.min(100, Math.round(status.specialRatio * 100)));
    this.starBtn.style.setProperty('--sp-pct', `${spPct}%`);
    this.starBtn.classList.toggle('ready', status.specialReady);
  }

  private resetJoystickVisual(): void {
    this.joyBase.classList.add('resting');
    this.joyBase.style.left = '';
    this.joyBase.style.top = '';
    this.joyKnob.style.transform = 'translate(0px, 0px)';
  }

  private syncDpadVisuals(moveX: number, moveZ: number): void {
    this.dpadDirs.left.classList.toggle('active', moveX < 0);
    this.dpadDirs.right.classList.toggle('active', moveX > 0);
    this.dpadDirs.up.classList.toggle('active', moveZ < 0);
    this.dpadDirs.down.classList.toggle('active', moveZ > 0);
  }

  private refreshVisibility(): void {
    const shouldShow =
      this.activeInGameplay &&
      !this.dialogueActive &&
      (this.mode === 'on' || (this.mode === 'auto' && this.hasDetectedTouch));
    this.root.style.display = shouldShow ? 'flex' : 'none';
  }
}
