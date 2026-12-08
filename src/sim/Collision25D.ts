import { BALANCE } from '../config/balance';

export interface Box25D {
  x: number; // centro X
  y: number; // base (pés) Y
  z: number; // centro Z
  width: number;
  height: number;
}

/**
 * Verifica interseção entre duas caixas 2.5D (X, Y e tolerância de profundidade Z).
 * Padrão Beat 'em Up: Y representa a base (chão = 0) até Y + height.
 *
 * @param a - Primeira caixa 2.5D (ex: hitbox de ataque)
 * @param b - Segunda caixa 2.5D (ex: hurtbox do alvo)
 * @param zTolerance - Tolerância máxima de diferença no eixo Z
 * @returns `true` se houver interseção nos eixos X, Y e Z
 */
export function intersects25D(
  a: Box25D,
  b: Box25D,
  zTolerance: number = BALANCE.Z_TOLERANCE
): boolean {
  const zDiff = Math.abs(a.z - b.z);
  if (zDiff > zTolerance) {
    return false;
  }

  const aHalfW = a.width * 0.5;
  const bHalfW = b.width * 0.5;

  const overlapX =
    a.x - aHalfW <= b.x + bHalfW && a.x + aHalfW >= b.x - bHalfW;
  if (!overlapX) {
    return false;
  }

  const overlapY = a.y <= b.y + b.height && a.y + a.height >= b.y;
  return overlapY;
}

/**
 * Restringe um valor numérico ao intervalo `[min, max]`.
 *
 * @param value - Valor de entrada
 * @param min - Limite inferior
 * @param max - Limite superior
 * @returns Valor limitado entre `min` e `max`
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
