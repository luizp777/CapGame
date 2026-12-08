import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/config/balance';
import { Box25D, intersects25D } from '../src/sim/Collision25D';

describe('Collision25D', () => {
  const baseBox: Box25D = {
    x: 0,
    y: 0,
    z: 0,
    width: 1,
    height: 1.5,
  };

  it('detecta colisão quando X, Y e Z estão dentro da tolerância', () => {
    const target: Box25D = {
      x: 0.8,
      y: 0.2,
      z: BALANCE.Z_TOLERANCE * 0.5,
      width: 1,
      height: 1.5,
    };
    expect(intersects25D(baseBox, target)).toBe(true);
  });

  it('não detecta colisão quando diferença em Z excede Z_TOLERANCE', () => {
    const target: Box25D = {
      x: 0.5,
      y: 0,
      z: BALANCE.Z_TOLERANCE + 0.1,
      width: 1,
      height: 1.5,
    };
    expect(intersects25D(baseBox, target)).toBe(false);
  });

  it('não detecta colisão quando Y não se sobrepõe (pulo acima do alvo)', () => {
    const airborne: Box25D = {
      x: 0,
      y: 2.0,
      z: 0,
      width: 1,
      height: 1.5,
    };
    expect(intersects25D(baseBox, airborne)).toBe(false);
  });
});
