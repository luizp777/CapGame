import { PlayerInputSnapshot } from '../sim/entities/CaptainAmerica';
import {
  BufferedAction,
  DEFAULT_KEY_BINDINGS,
  InputBuffer,
  KeyBindings,
} from './InputBuffer';

export type InputDevice = 'keyboard' | 'gamepad' | 'touch';

export interface TouchInputState {
  moveX: number;
  moveZ: number;
  guardHeld: boolean;
  justPressed: Record<BufferedAction, boolean>;
}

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
 * Gerencia Teclado (com remapeamento), Gamepad API e Controles Touch com InputBuffer de 7 frames.
 */
export class InputManager {
  private held = new Set<string>();
  private prevGamepadButtons: boolean[] = [];
  private callbacks: InputCallbacks;
  public readonly buffer = new InputBuffer(7);
  public bindings: KeyBindings;
  public activeDevice: InputDevice = 'keyboard';
  private touchState: TouchInputState | null = null;
  private isCapturingRebind = false;

  constructor(callbacks: InputCallbacks = {}, initialBindings?: KeyBindings) {
    this.callbacks = callbacks;
    this.bindings = initialBindings ?? { ...DEFAULT_KEY_BINDINGS };
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  public setCapturingRebind(capturing: boolean): void {
    this.isCapturingRebind = capturing;
  }

  public setTouchState(state: TouchInputState): void {
    this.touchState = state;
  }

  public notifyTouchActive(): void {
    this.activeDevice = 'touch';
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.isCapturingRebind) return;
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
      const actions: BufferedAction[] = [
        'jump',
        'attack',
        'throw',
        'guard',
        'bash',
        'special',
      ];
      for (const act of actions) {
        if (this.bindings[act].includes(code)) {
          this.buffer.push(act);
        }
      }
    }
    this.held.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.code);
  };

  private handleBlur = (): void => {
    this.held.clear();
    this.buffer.clear();
  };

  private isAnyHeld(codes: string[]): boolean {
    return codes.some((c) => this.held.has(c));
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

    const anyInput = axX !== 0 || axY !== 0 || gp.buttons.some((b) => b.pressed);
    if (anyInput) {
      this.activeDevice = 'gamepad';
    }

    if (btnJust(9)) this.callbacks.onTogglePause?.();
    if (btnJust(0)) this.callbacks.onDialogueAdvance?.();

    if (btnJust(0)) this.buffer.push('jump');
    if (btnJust(2)) this.buffer.push('attack');
    if (btnJust(1)) this.buffer.push('throw');
    if (btnJust(4)) this.buffer.push('guard');
    if (btnJust(5)) this.buffer.push('bash');
    if (btnJust(3)) this.buffer.push('special');

    const moveX = axX !== 0 ? Math.sign(axX) : (dpadRight ? 1 : 0) - (dpadLeft ? 1 : 0);
    const moveZ = axY !== 0 ? Math.sign(axY) : (dpadDown ? 1 : 0) - (dpadUp ? 1 : 0);
    const guardHeld = btnPressed(4);

    this.prevGamepadButtons = gp.buttons.map((b) => b.pressed);
    return { moveX, moveZ, guardHeld };
  }

  public sampleAndConsume(): PlayerInputSnapshot {
    const gp = this.pollGamepad();

    // Empurra comandos touch recém-pressionados para o mesmo InputBuffer
    if (this.touchState) {
      for (const act of [
        'jump',
        'attack',
        'throw',
        'guard',
        'bash',
        'special',
      ] as BufferedAction[]) {
        if (this.touchState.justPressed[act]) {
          this.buffer.push(act);
          this.touchState.justPressed[act] = false;
        }
      }
    }

    const left = this.isAnyHeld(this.bindings.moveLeft);
    const right = this.isAnyHeld(this.bindings.moveRight);
    const up = this.isAnyHeld(this.bindings.moveUp);
    const down = this.isAnyHeld(this.bindings.moveDown);

    const kbMoveX = (right ? 1 : 0) - (left ? 1 : 0);
    const kbMoveZ = (down ? 1 : 0) - (up ? 1 : 0);
    const kbGuard = this.isAnyHeld(this.bindings.guard);

    const tMoveX = this.touchState?.moveX ?? 0;
    const tMoveZ = this.touchState?.moveZ ?? 0;
    const tGuard = this.touchState?.guardHeld ?? false;

    const snap: PlayerInputSnapshot = {
      moveX: kbMoveX !== 0 ? kbMoveX : gp && gp.moveX !== 0 ? gp.moveX : tMoveX,
      moveZ: kbMoveZ !== 0 ? kbMoveZ : gp && gp.moveZ !== 0 ? gp.moveZ : tMoveZ,
      jumpPressed: this.buffer.consume('jump'),
      attackPressed: this.buffer.consume('attack'),
      throwPressed: this.buffer.consume('throw'),
      guardHeld: kbGuard || Boolean(gp?.guardHeld) || tGuard,
      guardPressed: this.buffer.consume('guard'),
      bashPressed: this.buffer.consume('bash'),
      specialPressed: this.buffer.consume('special'),
    };

    this.buffer.tick();
    return snap;
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }
}
