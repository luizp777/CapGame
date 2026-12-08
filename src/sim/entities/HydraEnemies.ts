import { BALANCE } from '../../config/balance';
import { Box25D, clamp } from '../Collision25D';
import { WorldBounds } from './CaptainAmerica';
import { Entity, Facing } from './Entity';

export type EnemyKind = 'trooper' | 'gunner' | 'shock' | 'heavy' | 'subboss';

export type EnemyFSMState =
  | 'APPROACH'
  | 'WINDUP'
  | 'ATTACK'
  | 'RECOVER'
  | 'HURT'
  | 'STUNNED'
  | 'AIRBORNE'
  | 'GRABBED'
  | 'THROWN'
  | 'DOWNED';

export interface EnemyAttackOutput {
  meleeHitbox?: Box25D;
  damage?: number;
  knockdown?: boolean;
  aoeHit?: {
    x: number;
    z: number;
    radius: number;
    damage: number;
  };
  spawnShot?: {
    x: number;
    y: number;
    z: number;
    facing: Facing;
  };
}

function getEnemySpec(kind: EnemyKind) {
  switch (kind) {
    case 'trooper':
      return BALANCE.ENEMIES.TROOPER;
    case 'gunner':
      return BALANCE.ENEMIES.GUNNER;
    case 'shock':
      return BALANCE.ENEMIES.SHOCK;
    case 'heavy':
      return BALANCE.ENEMIES.HEAVY;
    case 'subboss':
      return BALANCE.ENEMIES.SUBBOSS;
  }
}

/**
 * Inimigos da Hydra (Trooper, Gunner, Shock com escudo, Heavy com Super Armor e Sub-chefe).
 */
export class HydraEnemy extends Entity {
  public readonly kind: EnemyKind;
  public readonly isBossOrSubboss: boolean;
  public fsmState: EnemyFSMState = 'APPROACH';
  public stateFrame = 0;
  public animTime = 0;
  public flashTimer = 0;
  public guardBrokenFrames = 0;
  public hasAttackToken = false;
  public juggledOnce = false;
  public lastHitByAttackId = -1;
  public readonly scoreValue: number;
  private slotSide: 1 | -1;
  private shotFiredThisAttack = false;
  private meleeHitThisAttack = false;

  constructor(id: string, kind: EnemyKind, x: number, z: number, slotSide: 1 | -1 = 1) {
    const spec = getEnemySpec(kind);
    super(id, spec.WIDTH, spec.HEIGHT, spec.MAX_HP);
    this.kind = kind;
    this.isBossOrSubboss = kind === 'subboss';
    this.x = x;
    this.z = z;
    this.slotSide = slotSide;
    this.scoreValue = spec.SCORE;
  }

  public isTelegraphing(): boolean {
    return this.fsmState === 'WINDUP';
  }

  public hasFrontShield(): boolean {
    return (
      (this.kind === 'shock' || this.kind === 'subboss') &&
      this.guardBrokenFrames <= 0 &&
      this.fsmState !== 'STUNNED' &&
      this.fsmState !== 'HURT' &&
      this.fsmState !== 'AIRBORNE' &&
      this.fsmState !== 'DOWNED'
    );
  }

  public isBlockingFrom(attackerX: number): boolean {
    if (!this.hasFrontShield()) return false;
    const fromFront =
      (attackerX >= this.x && this.facing === 1) ||
      (attackerX <= this.x && this.facing === -1);
    return fromFront;
  }

  public breakGuard(): void {
    const stun =
      this.kind === 'subboss'
        ? BALANCE.ENEMIES.SUBBOSS.GUARD_BREAK_STUN_FRAMES
        : BALANCE.ENEMIES.SHOCK.GUARD_BREAK_STUN_FRAMES;
    this.guardBrokenFrames = stun;
    this.hasAttackToken = false;
    this.fsmState = 'STUNNED';
    this.stateFrame = 0;
    this.flashTimer = 0.18;
  }

  public hasSuperArmor(): boolean {
    return (
      (this.kind === 'heavy' || this.kind === 'subboss') &&
      this.fsmState !== 'STUNNED'
    );
  }

  public isGrabbable(): boolean {
    if (this.kind === 'heavy' || this.kind === 'subboss') return false;
    if (this.hasFrontShield()) return false;
    return (
      this.alive &&
      (this.fsmState === 'APPROACH' ||
        this.fsmState === 'HURT' ||
        this.fsmState === 'STUNNED' ||
        this.fsmState === 'RECOVER') &&
      this.y <= 0.05
    );
  }

  public isVulnerableToMelee(): boolean {
    return this.alive && this.fsmState !== 'DOWNED' && this.fsmState !== 'GRABBED';
  }

  public applyHit(
    damage: number,
    knockbackX: number,
    attackerX: number,
    knockupY = 0,
    knockdown = false,
    options?: { bypassShield?: boolean; isGuardBreak?: boolean }
  ): { blocked: boolean; guardBroken: boolean } {
    if (!this.alive || this.fsmState === 'DOWNED') {
      return { blocked: false, guardBroken: false };
    }

    if (options?.isGuardBreak && this.hasFrontShield()) {
      this.breakGuard();
      this.hp = Math.max(0, this.hp - Math.round(damage * 0.75));
      if (this.hp <= 0) {
        this.alive = false;
        this.fsmState = 'AIRBORNE';
        this.vy = 4.5;
        this.vx = (attackerX <= this.x ? 1 : -1) * 4;
      }
      return { blocked: false, guardBroken: true };
    }

    if (!options?.bypassShield && this.isBlockingFrom(attackerX)) {
      this.flashTimer = 0.06;
      this.vx = (attackerX <= this.x ? 1 : -1) * 1.0;
      return { blocked: true, guardBroken: false };
    }

    this.hp = Math.max(0, this.hp - damage);
    this.flashTimer = 0.14;

    const dir = attackerX <= this.x ? 1 : -1;

    if (this.hp <= 0) {
      this.alive = false;
      this.hasAttackToken = false;
      this.vx = dir * Math.max(knockbackX, 3.0);
      this.vy = Math.max(knockupY, 4.5);
      this.y = Math.max(this.y, 0.02);
      this.fsmState = 'AIRBORNE';
      this.stateFrame = 0;
      return { blocked: false, guardBroken: false };
    }

    // Super armor absorve hitstun de golpes leves (sem knockdown)
    if (this.hasSuperArmor() && !knockdown && knockupY <= 0) {
      return { blocked: false, guardBroken: false };
    }

    this.hasAttackToken = false;
    this.vx = dir * knockbackX;
    this.facing = dir === 1 ? -1 : 1;

    if (knockupY > 0 || knockdown || this.y > 0.05) {
      if (this.y > 0.05) {
        this.vy = Math.max(this.vy, 4.8);
      } else {
        this.vy = knockupY > 0 ? knockupY : 4.2;
        this.y = 0.02;
      }
      this.fsmState = 'AIRBORNE';
      this.stateFrame = 0;
    } else {
      this.fsmState = 'HURT';
      this.stateFrame = 0;
    }
    return { blocked: false, guardBroken: false };
  }

  public startThrown(direction: Facing): void {
    this.hasAttackToken = false;
    this.facing = direction === 1 ? -1 : 1;
    this.vx = direction * BALANCE.CAP.THROW_VELOCITY_X;
    this.vy = 3.2;
    this.y = 0.05;
    this.fsmState = 'THROWN';
    this.stateFrame = 0;
  }

  public step(
    dt: number,
    playerX: number,
    playerZ: number,
    bounds: WorldBounds,
    canAcquireToken: () => boolean
  ): EnemyAttackOutput {
    this.animTime += dt;
    this.stateFrame += 1;
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
    if (this.guardBrokenFrames > 0) this.guardBrokenFrames -= 1;

    const out: EnemyAttackOutput = {};

    if (this.fsmState === 'GRABBED') {
      this.vx = 0;
      this.vz = 0;
      return out;
    }

    if (this.fsmState === 'STUNNED') {
      this.vx *= 0.85;
      this.vz = 0;
      if (this.guardBrokenFrames <= 0) {
        this.fsmState = 'APPROACH';
        this.stateFrame = 0;
      }
      return out;
    }

    if (this.fsmState === 'AIRBORNE' || this.fsmState === 'THROWN') {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.vy -= BALANCE.CAP.GRAVITY * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.vx = 0;
        this.juggledOnce = false;
        this.fsmState = 'DOWNED';
        this.stateFrame = 0;
      }
      this.x = clamp(this.x, bounds.xMin, bounds.xMax);
      return out;
    }

    if (this.fsmState === 'DOWNED') {
      if (this.stateFrame >= 28 && this.alive) {
        this.fsmState = 'APPROACH';
        this.stateFrame = 0;
      }
      return out;
    }

    if (this.fsmState === 'HURT') {
      this.vx *= 0.84;
      this.x = clamp(this.x + this.vx * dt, bounds.xMin, bounds.xMax);
      if (this.stateFrame >= 16) {
        this.vx = 0;
        this.fsmState = 'APPROACH';
        this.stateFrame = 0;
      }
      return out;
    }

    if (!this.alive) return out;

    if (this.kind === 'gunner') {
      this.stepGunner(dt, playerX, playerZ, canAcquireToken, out);
    } else if (this.kind === 'subboss') {
      this.stepSubboss(dt, playerX, playerZ, canAcquireToken, out);
    } else {
      this.stepMelee(dt, playerX, playerZ, canAcquireToken, out);
    }

    this.x = clamp(this.x, bounds.xMin, bounds.xMax);
    this.z = clamp(this.z, bounds.zMin, bounds.zMax);
    return out;
  }

  private stepMelee(
    dt: number,
    playerX: number,
    playerZ: number,
    canAcquireToken: () => boolean,
    out: EnemyAttackOutput
  ): void {
    const spec =
      this.kind === 'shock'
        ? BALANCE.ENEMIES.SHOCK
        : this.kind === 'heavy'
          ? BALANCE.ENEMIES.HEAVY
          : BALANCE.ENEMIES.TROOPER;

    if (this.fsmState === 'APPROACH') {
      const desiredX = playerX + this.slotSide * 1.0;
      const dx = desiredX - this.x;
      const dz = playerZ - this.z;
      this.facing = playerX >= this.x ? 1 : -1;

      const distToPlayerX = Math.abs(playerX - this.x);
      const distToPlayerZ = Math.abs(playerZ - this.z);

      if (distToPlayerX <= spec.ATTACK_RANGE_X && distToPlayerZ <= BALANCE.Z_TOLERANCE * 0.85) {
        this.vx = 0;
        this.vz = 0;
        if (canAcquireToken()) {
          this.hasAttackToken = true;
          this.fsmState = 'WINDUP';
          this.stateFrame = 0;
          this.meleeHitThisAttack = false;
        }
      } else {
        this.vx = Math.abs(dx) > 0.1 ? Math.sign(dx) * spec.SPEED_X : 0;
        this.vz = Math.abs(dz) > 0.1 ? Math.sign(dz) * spec.SPEED_Z : 0;
        this.x += this.vx * dt;
        this.z += this.vz * dt;
      }
    } else if (this.fsmState === 'WINDUP') {
      this.vx = 0;
      this.vz = 0;
      if (this.stateFrame >= spec.WINDUP_FRAMES) {
        this.fsmState = 'ATTACK';
        this.stateFrame = 0;
      }
    } else if (this.fsmState === 'ATTACK') {
      if (!this.meleeHitThisAttack && this.stateFrame >= 2) {
        this.meleeHitThisAttack = true;
        out.damage = spec.ATTACK_DAMAGE;
        out.knockdown = this.kind === 'heavy';
        out.meleeHitbox = {
          x: this.x + this.facing * 0.7,
          y: this.y + 0.25,
          z: this.z,
          width: spec.ATTACK_RANGE_X,
          height: 1.35,
        };
      }
      if (this.stateFrame >= spec.ACTIVE_FRAMES) {
        this.hasAttackToken = false;
        this.fsmState = 'RECOVER';
        this.stateFrame = 0;
      }
    } else if (this.fsmState === 'RECOVER') {
      if (this.stateFrame >= spec.RECOVERY_FRAMES) {
        this.fsmState = 'APPROACH';
        this.stateFrame = 0;
      }
    }
  }

  private stepSubboss(
    dt: number,
    playerX: number,
    playerZ: number,
    canAcquireToken: () => boolean,
    out: EnemyAttackOutput
  ): void {
    const spec = BALANCE.ENEMIES.SUBBOSS;

    if (this.fsmState === 'APPROACH') {
      this.facing = playerX >= this.x ? 1 : -1;
      const dx = playerX - this.x;
      const dz = playerZ - this.z;

      if (Math.hypot(dx, dz) <= spec.AOE_RADIUS * 0.8) {
        this.vx = 0;
        this.vz = 0;
        if (canAcquireToken()) {
          this.hasAttackToken = true;
          this.fsmState = 'WINDUP';
          this.stateFrame = 0;
          this.meleeHitThisAttack = false;
        }
      } else {
        this.vx = Math.abs(dx) > 0.15 ? Math.sign(dx) * spec.SPEED_X : 0;
        this.vz = Math.abs(dz) > 0.1 ? Math.sign(dz) * spec.SPEED_Z : 0;
        this.x += this.vx * dt;
        this.z += this.vz * dt;
      }
    } else if (this.fsmState === 'WINDUP') {
      this.vx = 0;
      this.vz = 0;
      if (this.stateFrame >= spec.WINDUP_FRAMES) {
        this.fsmState = 'ATTACK';
        this.stateFrame = 0;
      }
    } else if (this.fsmState === 'ATTACK') {
      if (!this.meleeHitThisAttack && this.stateFrame >= 3) {
        this.meleeHitThisAttack = true;
        out.aoeHit = {
          x: this.x,
          z: this.z,
          radius: spec.AOE_RADIUS,
          damage: spec.ATTACK_DAMAGE,
        };
      }
      if (this.stateFrame >= spec.ACTIVE_FRAMES) {
        this.hasAttackToken = false;
        this.fsmState = 'RECOVER';
        this.stateFrame = 0;
      }
    } else if (this.fsmState === 'RECOVER') {
      if (this.stateFrame >= spec.RECOVERY_FRAMES) {
        this.fsmState = 'APPROACH';
        this.stateFrame = 0;
      }
    }
  }

  private stepGunner(
    dt: number,
    playerX: number,
    playerZ: number,
    canAcquireToken: () => boolean,
    out: EnemyAttackOutput
  ): void {
    const spec = BALANCE.ENEMIES.GUNNER;

    if (this.fsmState === 'APPROACH') {
      this.facing = playerX >= this.x ? 1 : -1;
      const side = this.x >= playerX ? 1 : -1;
      const desiredX = playerX + side * spec.PREFERRED_DIST_X;
      const dx = desiredX - this.x;
      const dz = playerZ - this.z;

      const alignedZ = Math.abs(dz) <= 0.3;
      const goodRangeX = Math.abs(playerX - this.x) >= 3.2;

      if (alignedZ && goodRangeX && Math.abs(dx) < 1.2) {
        this.vx = 0;
        this.vz = 0;
        if (canAcquireToken()) {
          this.hasAttackToken = true;
          this.fsmState = 'WINDUP';
          this.stateFrame = 0;
          this.shotFiredThisAttack = false;
        }
      } else {
        this.vx = Math.abs(dx) > 0.15 ? Math.sign(dx) * spec.SPEED_X : 0;
        this.vz = Math.abs(dz) > 0.1 ? Math.sign(dz) * spec.SPEED_Z : 0;
        this.x += this.vx * dt;
        this.z += this.vz * dt;
      }
    } else if (this.fsmState === 'WINDUP') {
      this.vx = 0;
      this.vz = 0;
      this.facing = playerX >= this.x ? 1 : -1;
      if (this.stateFrame >= spec.TELEGRAPH_FRAMES) {
        this.fsmState = 'ATTACK';
        this.stateFrame = 0;
      }
    } else if (this.fsmState === 'ATTACK') {
      if (!this.shotFiredThisAttack) {
        this.shotFiredThisAttack = true;
        out.spawnShot = {
          x: this.x + this.facing * 0.6,
          y: this.y + 0.9,
          z: this.z,
          facing: this.facing,
        };
      }
      if (this.stateFrame >= 10) {
        this.hasAttackToken = false;
        this.fsmState = 'RECOVER';
        this.stateFrame = 0;
      }
    } else if (this.fsmState === 'RECOVER') {
      if (this.stateFrame >= spec.RECOVERY_FRAMES) {
        this.fsmState = 'APPROACH';
        this.stateFrame = 0;
      }
    }
  }
}
