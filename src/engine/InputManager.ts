import { PlayerInputSnapshot } from '../sim/entities/CaptainAmerica';

export type InputDevice = 'keyboard' | 'gamepad';

export interface InputCallbacks {
  onToggleDebug?: () => void;
  onDebugClearWave?: () => void;
  onDebugNextStage?: () => void;
  onDebugFillSpecial?: () => void;
  onDebugToggleInvincible?: () => void;
  onTogglePause?: () => void;
  onDialogueAdvance?: () => void;
  onDialogueSkip?: () => void;
}

/**
 * Gerencia Teclado + Gamepad API nativa com edge-trigger e detecção automática de dispositivo.
 */
export class InputManager {
  private held = new Set<string>();
  private justPressed = new Set<string>();
  private prevGamepadButtons: boolean[] = [];
  private callbacks: InputCallbacks;
  public activeDevice: InputDevice = 'keyboard';

  constructor(callbacks: InputCallbacks = {}) {
    this.callbacks = callbacks;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.activeDevice = 'keyboard';
    const code = e.code;

    if (code === 'F1') {
      e.preventDefault();
      this.callbacks.onToggleDebug?.();
      return;
    }
    if (code === 'F2') {
      e.preventDefault();
      this.callbacks.onDebugClearWave?.();
      return;
    }
    if (code === 'F3') {
      e.preventDefault();
      this.callbacks.onDebugNextStage?.();
      return;
    }
    if (code === 'F4') {
      e.preventDefault();
      this.callbacks.onDebugFillSpecial?.();
      return;
    }
    if (code === 'F5') {
      e.preventDefault();
      this.callbacks.onDebugToggleInvincible?.();
      return;
    }
    if (code === 'Escape' || code === 'KeyP') {
      e.preventDefault();
      this.callbacks.onDialogueSkip?.();
      this.callbacks.onTogglePause?.();
      return;
    }
    if (code === 'Enter') {
      this.callbacks.onDialogueAdvance?.();
    }
    if (code === 'Space') {
      e.preventDefault();
      this.callbacks.onDialogueAdvance?.();
    }

    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if (!this.held.has(code)) {
      this.justPressed.add(code);
    }
    this.held.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.code);
  };

  private handleBlur = (): void => {
    this.held.clear();
    this.justPressed.clear();
  };

  private isAnyHeld(codes: string[]): boolean {
    return codes.some((c) => this.held.has(c));
  }

  private consumeAnyPressed(codes: string[]): boolean {
    let pressed = false;
    for (const c of codes) {
      if (this.justPressed.has(c)) {
        this.justPressed.delete(c);
        pressed = true;
      }
    }
    return pressed;
  }

  private pollGamepad() {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) {
      return null;
    }
    const pads = navigator.getGamepads();
    const gp = pads?.[0];
    if (!gp || !gp.connected) return null;

    const btnPressed = (idx: number) => Boolean(gp.buttons[idx]?.pressed);
    const btnJust = (idx: number) =>
      btnPressed(idx) && !this.prevGamepadButtons[idx];

    const axX = Math.abs(gp.axes[0] ?? 0) > 0.25 ? gp.axes[0] : 0;
    const axY = Math.abs(gp.axes[1] ?? 0) > 0.25 ? gp.axes[1] : 0;

    const dpadLeft = btnPressed(14);
    const dpadRight = btnPressed(15);
    const dpadUp = btnPressed(12);
    const dpadDown = btnPressed(13);

    const anyInput =
      axX !== 0 ||
      axY !== 0 ||
      gp.buttons.some((b) => b.pressed);
    if (anyInput) {
      this.activeDevice = 'gamepad';
    }

    // Start (9) -> Pause, A (0) -> Dialogue advance
    if (btnJust(9)) this.callbacks.onTogglePause?.();
    if (btnJust(0)) this.callbacks.onDialogueAdvance?.();

    const snap: PlayerInputSnapshot = {
      moveX: axX !== 0 ? Math.sign(axX) : (dpadRight ? 1 : 0) - (dpadLeft ? 1 : 0),
      moveZ: axY !== 0 ? Math.sign(axY) : (dpadDown ? 1 : 0) - (dpadUp ? 1 : 0),
      jumpPressed: btnJust(0),   // A / Cruz
      attackPressed: btnJust(2), // X / Quadrado
      throwPressed: btnJust(1),  // B / Círculo
      guardHeld: btnPressed(4),  // LB / L1
      guardPressed: btnJust(4),
      bashPressed: btnJust(5),   // RB / R1
      specialPressed: btnJust(3), // Y / Triângulo
    };

    this.prevGamepadButtons = gp.buttons.map((b) => b.pressed);
    return snap;
  }

  public sampleAndConsume(): PlayerInputSnapshot {
    const gp = this.pollGamepad();

    const left = this.isAnyHeld(['KeyA', 'ArrowLeft']);
    const right = this.isAnyHeld(['KeyD', 'ArrowRight']);
    const up = this.isAnyHeld(['KeyW', 'ArrowUp']);
    const down = this.isAnyHeld(['KeyS', 'ArrowDown']);

    const kb: PlayerInputSnapshot = {
      moveX: (right ? 1 : 0) - (left ? 1 : 0),
      moveZ: (down ? 1 : 0) - (up ? 1 : 0),
      jumpPressed: this.consumeAnyPressed(['KeyK', 'KeyX', 'Space']),
      attackPressed: this.consumeAnyPressed(['KeyJ', 'KeyZ']),
      throwPressed: this.consumeAnyPressed(['KeyL', 'KeyC']),
      guardHeld: this.isAnyHeld(['KeyU', 'ShiftLeft', 'ShiftRight']),
      guardPressed: this.consumeAnyPressed(['KeyU', 'ShiftLeft', 'ShiftRight']),
      bashPressed: this.consumeAnyPressed(['KeyI', 'KeyV']),
      specialPressed: this.consumeAnyPressed(['KeyO', 'KeyQ']),
    };

    if (!gp) return kb;

    return {
      moveX: kb.moveX !== 0 ? kb.moveX : gp.moveX,
      moveZ: kb.moveZ !== 0 ? kb.moveZ : gp.moveZ,
      jumpPressed: kb.jumpPressed || gp.jumpPressed,
      attackPressed: kb.attackPressed || gp.attackPressed,
      throwPressed: kb.throwPressed || gp.throwPressed,
      guardHeld: kb.guardHeld || gp.guardHeld,
      guardPressed: kb.guardPressed || gp.guardPressed,
      bashPressed: kb.bashPressed || gp.bashPressed,
      specialPressed: kb.specialPressed || gp.specialPressed,
    };
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }
}
