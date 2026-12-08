import { BALANCE } from '../../config/balance';
import { Box25D } from '../Collision25D';

export type PickupKind = 'ration' | 'battery' | 'intel';

export class DestructibleCrate {
  public readonly id: string;
  public x: number;
  public z: number;
  public hp = 2;
  public intact = true;
  public readonly drop: PickupKind;
  public readonly explosive: boolean;

  constructor(
    id: string,
    x: number,
    z: number,
    drop: PickupKind,
    explosive = false
  ) {
    this.id = id;
    this.x = x;
    this.z = z;
    this.drop = drop;
    this.explosive = explosive;
    if (explosive) this.hp = 1;
  }

  public getHurtbox(): Box25D {
    return {
      x: this.x,
      y: 0,
      z: this.z,
      width: 1.0,
      height: 1.0,
    };
  }
}

export class PickupItem {
  public readonly id: string;
  public readonly kind: PickupKind;
  public x: number;
  public y: number;
  public z: number;
  public vy = 4.0;
  public collected = false;

  constructor(id: string, kind: PickupKind, x: number, z: number) {
    this.id = id;
    this.kind = kind;
    this.x = x;
    this.y = 0.3;
    this.z = z;
  }

  public getHurtbox(): Box25D {
    return {
      x: this.x,
      y: this.y,
      z: this.z,
      width: 0.7,
      height: 0.7,
    };
  }

  public step(dt: number): void {
    if (this.collected) return;
    if (this.y > 0 || this.vy > 0) {
      this.y += this.vy * dt;
      this.vy -= 18 * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
      }
    }
  }
}

export type HazardPhase = 'IDLE' | 'TELEGRAPH' | 'ACTIVE';

/**
 * Bobina do Tesseract na Fábrica (perigo ambiental telegrafado no chão).
 */
export class TeslaCoilHazard {
  public readonly id: string;
  public readonly x: number;
  public readonly z: number;
  public phase: HazardPhase = 'IDLE';
  public timer: number;
  private hitPlayerThisCycle = false;

  constructor(id: string, x: number, z: number, initialOffsetSec = 0) {
    this.id = id;
    this.x = x;
    this.z = z;
    this.timer = BALANCE.HAZARDS.COIL_COOLDOWN_SEC - initialOffsetSec;
  }

  /**
   * Avança o ciclo IDLE -> TELEGRAPH -> ACTIVE e retorna true no instante em que dispara.
   */
  public step(dt: number): { justActivated: boolean; canDamagePlayer: boolean } {
    this.timer -= dt;
    let justActivated = false;

    if (this.phase === 'IDLE' && this.timer <= 0) {
      this.phase = 'TELEGRAPH';
      this.timer = BALANCE.HAZARDS.COIL_TELEGRAPH_SEC;
      this.hitPlayerThisCycle = false;
    } else if (this.phase === 'TELEGRAPH' && this.timer <= 0) {
      this.phase = 'ACTIVE';
      this.timer = BALANCE.HAZARDS.COIL_ACTIVE_SEC;
      justActivated = true;
    } else if (this.phase === 'ACTIVE' && this.timer <= 0) {
      this.phase = 'IDLE';
      this.timer = BALANCE.HAZARDS.COIL_COOLDOWN_SEC;
    }

    const canDamagePlayer = this.phase === 'ACTIVE' && !this.hitPlayerThisCycle;
    return { justActivated, canDamagePlayer };
  }

  public markPlayerHit(): void {
    this.hitPlayerThisCycle = true;
  }
}
