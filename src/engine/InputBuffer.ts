export type BufferedAction =
  | 'jump'
  | 'attack'
  | 'throw'
  | 'guard'
  | 'bash'
  | 'special';

export type BindableAction =
  | 'moveLeft'
  | 'moveRight'
  | 'moveUp'
  | 'moveDown'
  | BufferedAction;

export type KeyBindings = Record<BindableAction, string[]>;

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  moveLeft: ['KeyA', 'ArrowLeft'],
  moveRight: ['KeyD', 'ArrowRight'],
  moveUp: ['KeyW', 'ArrowUp'],
  moveDown: ['KeyS', 'ArrowDown'],
  attack: ['KeyJ', 'KeyZ'],
  jump: ['KeyK', 'KeyX', 'Space'],
  throw: ['KeyL', 'KeyC'],
  guard: ['KeyU', 'ShiftLeft', 'ShiftRight'],
  bash: ['KeyI', 'KeyV'],
  special: ['KeyO', 'KeyQ'],
};

/** Retorna uma cópia profunda de um mapa de teclas. */
export function cloneKeyBindings(src: KeyBindings = DEFAULT_KEY_BINDINGS): KeyBindings {
  return {
    moveLeft: [...src.moveLeft],
    moveRight: [...src.moveRight],
    moveUp: [...src.moveUp],
    moveDown: [...src.moveDown],
    attack: [...src.attack],
    jump: [...src.jump],
    throw: [...src.throw],
    guard: [...src.guard],
    bash: [...src.bash],
    special: [...src.special],
  };
}

/**
 * Remapeia a tecla primária de uma ação, resolvendo conflitos automaticamente
 * caso a tecla já esteja associada a outra ação.
 */
export function rebindPrimaryKey(
  bindings: KeyBindings,
  action: BindableAction,
  newCode: string
): { bindings: KeyBindings; swappedWith: BindableAction | null } {
  const next: KeyBindings = {
    moveLeft: [...bindings.moveLeft],
    moveRight: [...bindings.moveRight],
    moveUp: [...bindings.moveUp],
    moveDown: [...bindings.moveDown],
    attack: [...bindings.attack],
    jump: [...bindings.jump],
    throw: [...bindings.throw],
    guard: [...bindings.guard],
    bash: [...bindings.bash],
    special: [...bindings.special],
  };

  let swappedWith: BindableAction | null = null;
  const prevPrimary = next[action][0];

  for (const key of Object.keys(next) as BindableAction[]) {
    if (key === action) continue;
    const idx = next[key].indexOf(newCode);
    if (idx !== -1) {
      swappedWith = key;
      if (idx === 0 && prevPrimary) {
        next[key][0] = prevPrimary;
      } else {
        next[key].splice(idx, 1);
      }
    }
  }

  if (next[action].includes(newCode)) {
    next[action] = [newCode, ...next[action].filter((c) => c !== newCode)];
  } else if (next[action].length > 0) {
    next[action][0] = newCode;
  } else {
    next[action] = [newCode];
  }

  return { bindings: next, swappedWith };
}

/**
 * Buffer de inputs puro (~120ms = 7 frames a 60Hz) para combos, pulo e bash responsivos.
 */
export class InputBuffer {
  private readonly maxFrames: number;
  private framesLeft: Record<BufferedAction, number> = {
    jump: 0,
    attack: 0,
    throw: 0,
    guard: 0,
    bash: 0,
    special: 0,
  };

  constructor(maxFrames = 7) {
    this.maxFrames = maxFrames;
  }

  public push(action: BufferedAction): void {
    this.framesLeft[action] = this.maxFrames;
  }

  public isBuffered(action: BufferedAction): boolean {
    return this.framesLeft[action] > 0;
  }

  public consume(action: BufferedAction): boolean {
    if (this.framesLeft[action] > 0) {
      this.framesLeft[action] = 0;
      return true;
    }
    return false;
  }

  public tick(): void {
    for (const k of Object.keys(this.framesLeft) as BufferedAction[]) {
      if (this.framesLeft[k] > 0) {
        this.framesLeft[k] -= 1;
      }
    }
  }

  public clear(): void {
    for (const k of Object.keys(this.framesLeft) as BufferedAction[]) {
      this.framesLeft[k] = 0;
    }
  }
}
