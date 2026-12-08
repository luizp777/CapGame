import { BufferedAction } from '../engine/InputBuffer';
import { TouchInputState } from '../engine/InputManager';

export type TouchMode = 'auto' | 'on' | 'off';

/**
 * Controles Touch Mobile/Tablet com Joystick Virtual Flutuante e Arco Ergonômico de Botões.
 * Usa Pointer Events para multitouch real, bloqueio de contextmenu e safe areas.
 */
export class TouchControls {
  private readonly root: HTMLElement;
  private readonly joyZone: HTMLElement;
  private readonly joyBase: HTMLElement;
  private readonly joyKnob: HTMLElement;
  private readonly starBtn: HTMLElement;
  private joyPointerId: number | null = null;
  private joyOrigin = { x: 0, y: 0 };

  public mode: TouchMode = 'auto';
  private hasDetectedTouch = false;
  private activeInGameplay = false;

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
        <button class="hq-tbtn-mini" id="tbtn-pause">PAUSE</button>
        <button class="hq-tbtn-mini" id="tbtn-fs">⛶ TELA CHEIA</button>
      </div>
      <div class="hq-touch-play">
        <div class="hq-joy-zone" id="hq-joy-zone">
          <div class="hq-joy-base" id="hq-joy-base" style="display:none">
            <div class="hq-joy-knob" id="hq-joy-knob"></div>
          </div>
          <div class="hq-joy-hint">ARRASTE PARA MOVER</div>
        </div>
        <div class="hq-action-arc">
          <button class="hq-tbtn hq-tbtn-star" data-act="special" id="tbtn-star">STAR</button>
          <button class="hq-tbtn hq-tbtn-bash" data-act="bash">BASH</button>
          <button class="hq-tbtn hq-tbtn-parry" data-act="guard">PARRY</button>
          <button class="hq-tbtn hq-tbtn-shield" data-act="throw">SHIELD</button>
          <button class="hq-tbtn hq-tbtn-jump" data-act="jump">JUMP</button>
          <button class="hq-tbtn hq-tbtn-atk" data-act="attack">ATK</button>
        </div>
      </div>
    `;
    wrapper.appendChild(this.root);

    this.joyZone = this.root.querySelector('#hq-joy-zone')!;
    this.joyBase = this.root.querySelector('#hq-joy-base')!;
    this.joyKnob = this.root.querySelector('#hq-joy-knob')!;
    this.starBtn = this.root.querySelector('#tbtn-star')!;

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

    // Joystick flutuante
    this.joyZone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      callbacks.onTouchActivity();
      if (this.joyPointerId !== null) return;
      this.joyPointerId = e.pointerId;
      this.joyZone.setPointerCapture(e.pointerId);
      const rect = this.joyZone.getBoundingClientRect();
      this.joyOrigin = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      this.joyBase.style.display = 'flex';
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
      const maxR = 44;
      const dist = Math.hypot(dx, dy);
      const clampedDist = Math.min(maxR, dist);
      const angle = Math.atan2(dy, dx);
      const kx = Math.cos(angle) * clampedDist;
      const ky = Math.sin(angle) * clampedDist;
      this.joyKnob.style.transform = `translate(${kx}px, ${ky}px)`;

      const normX = dx / maxR;
      const normY = dy / maxR;
      this.state.moveX = Math.abs(normX) > 0.22 ? Math.sign(normX) : 0;
      this.state.moveZ = Math.abs(normY) > 0.22 ? Math.sign(normY) : 0;
    });

    const releaseJoy = (e: PointerEvent) => {
      if (e.pointerId !== this.joyPointerId) return;
      this.joyPointerId = null;
      this.joyBase.style.display = 'none';
      this.state.moveX = 0;
      this.state.moveZ = 0;
    };
    this.joyZone.addEventListener('pointerup', releaseJoy);
    this.joyZone.addEventListener('pointercancel', releaseJoy);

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

    this.root.querySelector('#tbtn-fs')?.addEventListener('click', (e) => {
      e.preventDefault();
      if (!document.fullscreenElement) {
        void document.documentElement.requestFullscreen?.();
      } else {
        void document.exitFullscreen?.();
      }
    });
  }

  public setMode(mode: TouchMode): void {
    this.mode = mode;
    this.refreshVisibility();
  }

  public setGameplayVisible(visible: boolean): void {
    this.activeInGameplay = visible;
    if (!visible) {
      this.resetState();
    }
    this.refreshVisibility();
  }

  public resetState(): void {
    this.joyPointerId = null;
    this.joyBase.style.display = 'none';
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

  public setSpecialReady(ready: boolean): void {
    this.starBtn.classList.toggle('ready', ready);
  }

  private refreshVisibility(): void {
    const shouldShow =
      this.activeInGameplay &&
      (this.mode === 'on' || (this.mode === 'auto' && this.hasDetectedTouch));
    this.root.style.display = shouldShow ? 'flex' : 'none';
  }
}
