import { describe, expect, it } from 'vitest';
import {
  DEFAULT_KEY_BINDINGS,
  InputBuffer,
  rebindPrimaryKey,
} from '../src/engine/InputBuffer';

describe('Marco 7: InputBuffer (7 frames) & Remapeamento de Teclas', () => {
  it('mantém ação bufferizada por 7 frames e expira no 8º frame', () => {
    const buffer = new InputBuffer(7);
    buffer.push('attack');

    for (let i = 0; i < 6; i++) {
      expect(buffer.isBuffered('attack')).toBe(true);
      buffer.tick();
    }

    expect(buffer.isBuffered('attack')).toBe(true);
    buffer.tick();
    expect(buffer.isBuffered('attack')).toBe(false);
  });

  it('consome ação bufferizada imediatamente e limpa o buffer', () => {
    const buffer = new InputBuffer(7);
    buffer.push('bash');
    buffer.tick();
    buffer.tick();

    expect(buffer.consume('bash')).toBe(true);
    expect(buffer.consume('bash')).toBe(false);
  });

  it('remapeia tecla primária e troca automaticamente em caso de conflito', () => {
    const res = rebindPrimaryKey(DEFAULT_KEY_BINDINGS, 'attack', 'KeyK');

    expect(res.swappedWith).toBe('jump');
    expect(res.bindings.attack[0]).toBe('KeyK');
    expect(res.bindings.jump[0]).toBe('KeyJ');
  });
});
