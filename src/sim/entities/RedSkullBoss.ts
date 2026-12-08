import { BALANCE } from '../../config/balance';
import { Box25D, clamp } from '../Collision25D';
import { WorldBounds } from './CaptainAmerica';
import { Entity, Facing } from './Entity';

export type RedSkullFSMState =
  | 'APPROACH'
  | 'MELEE_WINDUP'
  | 'MELEE_ATTACK'
  | 'LUGER_WINDUP'
  | 'LUGER_FIRE'
  | 'PHASE_TRANSITION'
  | 'TELEPORT_OUT'
  | 'TELEPORT_IN'
  | 'BEAM_CAST'
  | 'ORB_CHARGE'
  | 'STAGGER'
  | 'HURT'
  | 'AIRBORNE'
  | 'DOWNED';

export interface TesseractBeam {
  id: string;
  z: number;
  xMin: number;
  xMax: number;
  phase: 'TELEGRAPH' | 'ACTIVE';
  timer: number;
  hitPlayer: boolean;
}

export interface RedSkullStepOutput {
  meleeHitbox?: Box25D;
  damage?: number;
  knockdown?: boolean;
  spawnShots?: Array<{
    x: number;
    y: number;
    z: number;
    facing: Facing;
    isChargedOrb: boolean;
  }>;
  spawnReinforcements?: boolean;
  triggerPhase2?: boolean;
  spawnBeamZ?: number;
  teleported?: boolean;
}

/**
 * Chefe Final: Caveira Vermelha (Multi-Fase com Poder do Tesseract).
 */
export class RedSkullBoss extends Entity {
  public readonly kind = 'redskull' as const;
  public readonly isBossOrSubboss = true;
  public phase: 1 | 2 = 1;
  public fsmState: RedSkullFSMState = 'APPROACH';
  public stateFrame = 0;
  public animTime = 0;
  public flashTimer = 0;
  public lastHitByAttackId = -1;
  public juggledOnce = false;
  public readonly scoreValue = BALANCE.ENEMIES.RED_SKULL.SCORE;

  private reinforcementsCalled = false;
  private phase2Triggered = false;
  private actionCooldown = 30;
  private patternCycle = 0;
  private shotsRemaining = 0;
  private meleeHitDone = false;

  constructor(id: string, x: number, z: number) {
    const spec = BALANCE.ENEMIES.RED_SKULL;
    super(id, spec.WIDTH, spec.HEIGHT, spec.MAX_HP);
    this.x = x;
    this.z = z;
    this.facing = -1;
  }

  public isTelegraphing(): boolean {
    return (
      this.fsmState === 'MELEE_WINDUP' ||
      this.fsmState === 'LUGER_WINDUP' ||
      this.fsmState === 'ORB_CHARGE'
    );
  }

  public isVulnerableToMelee(): boolean {
    return (
      this.alive &&
      this.fsmState !== 'PHASE_TRANSITION' &&
      this.fsmState !== 'TELEPORT_OUT' &&
      this.fsmState !== 'DOWNED'
    );
  }

  public triggerOrbStagger(): void {
    this.fsmState = 'STAGGER';
    this.stateFrame = 0;
    this.flashTimer = 0.25;
  }

  public applyHit(
    damage: number,
    knockbackX: number,
    attackerX: number,
    knockupY = 0,
    knockdown = false
  ): { blocked: boolean; guardBroken: boolean } {
    if (!this.isVulnerableToMelee()) {
      return { blocked: false, guardBroken: false };
    }

    const mult = this.fsmState === 'STAGGER' ? 1.5 : 1.0;
    this.hp = Math.max(0, this.hp - Math.round(damage * mult));
    this.flashTimer = 0.14;

    const dir = attackerX <= this.x ? 1 : -1;

    if (this.hp <= 0) {
      this.alive = false;
      this.vx = dir * 4.5;
      this.vy = 5.5;
      this.y = Math.max(this.y, 0.05);
      this.fsmState = 'AIRBORNE';
      this.stateFrame = 0;
      return { blocked: false, guardBroken: false };
    }

    // Verifica transição para Fase 2 aos 50% HP
    if (this.phase === 1 && !this.phase2Triggered && this.hp <= this.maxHp * 0.5) {
      this.phase = 2;
      this.phase2Triggered = true;
      this.fsmState = 'PHASE_TRANSITION';
      this.stateFrame = 0;
      this.vx = 0;
      return { blocked: false, guardBroken: false };
    }

    // Durante STAGGER ou golpes pesados, sofre pequeno recuo sem interromper o stagger
    if (this.fsmState === 'STAGGER') {
      this.vx = dir * knockbackX * 0.3;
      return { blocked: false, guardBroken: false };
    }

    // Super armor parcial: só entra em HURT em knockdown/knockup ou se estiver em APPROACH
    if (knockdown || knockupY > 0) {
      this.vx = dir * knockbackX * 0.5;
      this.fsmState = 'HURT';
      this.stateFrame = 0;
    }

    return { blocked: false, guardBroken: false };
  }

  public step(
    dt: number,
    playerX: number,
    playerZ: number,
    bounds: WorldBounds
  ): RedSkullStepOutput {
    this.animTime += dt;
    this.stateFrame += 1;
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
    if (this.actionCooldown > 0) this.actionCooldown -= 1;

    const out: RedSkullStepOutput = {};

    if (this.fsmState === 'AIRBORNE') {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.vy -= BALANCE.CAP.GRAVITY * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.vx = 0;
        this.fsmState = 'DOWNED';
        this.stateFrame = 0;
      }
      this.x = clamp(this.x, bounds.xMin, bounds.xMax);
      return out;
    }

    if (!this.alive) return out;

    // Convoca reforços aos 75% HP na Fase 1
    if (this.phase === 1 && !this.reinforcementsCalled && this.hp <= this.maxHp * 0.75) {
      this.reinforcementsCalled = true;
      out.spawnReinforcements = true;
    }

    if (this.fsmState === 'PHASE_TRANSITION') {
      if (this.stateFrame === 1) {
        out.triggerPhase2 = true;
      }
      if (this.stateFrame >= 55) {
        this.fsmState = 'APPROACH';
        this.stateFrame = 0;
        this.actionCooldown = 20;
      }
      return out;
    }

    if (this.fsmState === 'STAGGER') {
      this.vx *= 0.85;
      this.x = clamp(this.x + this.vx * dt, bounds.xMin, bounds.xMax);
      if (this.stateFrame >= BALANCE.ENEMIES.RED_SKULL.STAGGER_FRAMES) {
        this.fsmState = 'APPROACH';
        this.stateFrame = 0;
        this.actionCooldown = 25;
      }
      return out;
    }

    if (this.fsmState === 'HURT') {
      this.vx *= 0.85;
      this.x = clamp(this.x + this.vx * dt, bounds.xMin, bounds.xMax);
      if (this.stateFrame >= 14) {
        this.vx = 0;
        this.fsmState = 'APPROACH';
        this.stateFrame = 0;
      }
      return out;
    }

    if (this.fsmState === 'APPROACH') {
      this.facing = playerX >= this.x ? 1 : -1;
      const dx = playerX - this.x;
      const dz = playerZ - this.z;
      const spec = BALANCE.ENEMIES.RED_SKULL;

      if (Math.abs(dx) <= 1.35 && Math.abs(dz) <= BALANCE.Z_TOLERANCE * 0.85 && this.actionCooldown <= 0) {
        this.fsmState = 'MELEE_WINDUP';
        this.stateFrame = 0;
        this.meleeHitDone = false;
        return out;
      }

      if (this.actionCooldown <= 0) {
        if (this.phase === 1) {
          this.fsmState = 'LUGER_WINDUP';
          this.stateFrame = 0;
          this.shotsRemaining = this.patternCycle % 2 === 0 ? 1 : 3;
          this.patternCycle += 1;
          return out;
        } else {
          // Fase 2: alterna entre Teleporte, Feixe no chão e Orbe Carregado
          const mod = this.patternCycle % 3;
          this.patternCycle += 1;
          if (mod === 0) {
            this.fsmState = 'TELEPORT_OUT';
            this.stateFrame = 0;
          } else if (mod === 1) {
            this.fsmState = 'BEAM_CAST';
            this.stateFrame = 0;
          } else {
            this.fsmState = 'ORB_CHARGE';
            this.stateFrame = 0;
          }
          return out;
        }
      }

      // Movimentação tática
      const desiredDist = this.phase === 1 ? 4.5 : 5.5;
      const targetX = playerX + (this.x >= playerX ? desiredDist : -desiredDist);
      const moveDx = targetX - this.x;
      this.vx = Math.abs(moveDx) > 0.2 ? Math.sign(moveDx) * spec.SPEED_X : 0;
      this.vz = Math.abs(dz) > 0.15 ? Math.sign(dz) * spec.SPEED_Z : 0;
      this.x = clamp(this.x + this.vx * dt, bounds.xMin, bounds.xMax);
      this.z = clamp(this.z + this.vz * dt, bounds.zMin, bounds.zMax);
      return out;
    }

    if (this.fsmState === 'MELEE_WINDUP') {
      if (this.stateFrame >= 16) {
        this.fsmState = 'MELEE_ATTACK';
        this.stateFrame = 0;
      }
    } else if (this.fsmState === 'MELEE_ATTACK') {
      if (!this.meleeHitDone && this.stateFrame >= 2) {
        this.meleeHitDone = true;
        out.damage = BALANCE.ENEMIES.RED_SKULL.MELEE_DAMAGE;
        out.knockdown = false;
        out.meleeHitbox = {
          x: this.x + this.facing * 0.75,
          y: this.y + 0.2,
          z: this.z,
          width: 1.4,
          height: 1.4,
        };
      }
      if (this.stateFrame >= 10) {
        this.actionCooldown = 36;
        this.fsmState = 'APPROACH';
        this.stateFrame = 0;
      }
    } else if (this.fsmState === 'LUGER_WINDUP') {
      this.facing = playerX >= this.x ? 1 : -1;
      if (this.stateFrame >= 24) {
        this.fsmState = 'LUGER_FIRE';
        this.stateFrame = 0;
      }
    } else if (this.fsmState === 'LUGER_FIRE') {
      if (this.stateFrame % 10 === 1 && this.shotsRemaining > 0) {
        this.shotsRemaining -= 1;
        out.spawnShots = [
          {
            x: this.x + this.facing * 0.7,
            y: this.y + 0.95,
            z: this.z,
            facing: this.facing,
            isChargedOrb: false,
          },
        ];
      }
      if (this.shotsRemaining <= 0 && this.stateFrame >= 14) {
        this.actionCooldown = 50;
        this.fsmState = 'APPROACH';
        this.stateFrame = 0;
      }
    } else if (this.fsmState === 'TELEPORT_OUT') {
      if (this.stateFrame >= 14) {
        // Teleporta para o lado oposto da arena
        const center = (bounds.xMin + bounds.xMax) * 0.5;
        this.x = playerX >= center ? bounds.xMin + 1.5 : bounds.xMax - 1.5;
        this.z = clamp(playerZ, bounds.zMin, bounds.zMax);
        this.facing = playerX >= this.x ? 1 : -1;
        out.teleported = true;
        this.fsmState = 'TELEPORT_IN';
        this.stateFrame = 0;
      }
    } else if (this.fsmState === 'TELEPORT_IN') {
      if (this.stateFrame >= 12) {
        this.actionCooldown = 28;
        this.fsmState = 'APPROACH';
        this.stateFrame = 0;
      }
    } else if (this.fsmState === 'BEAM_CAST') {
      if (this.stateFrame === 10) {
        out.spawnBeamZ = playerZ;
      }
      if (this.stateFrame >= 24) {
        this.actionCooldown = 45;
        this.fsmState = 'APPROACH';
        this.stateFrame = 0;
      }
    } else if (this.fsmState === 'ORB_CHARGE') {
      this.facing = playerX >= this.x ? 1 : -1;
      if (this.stateFrame === 38) {
        out.spawnShots = [
          {
            x: this.x + this.facing * 0.8,
            y: this.y + 0.95,
            z: this.z,
            facing: this.facing,
            isChargedOrb: true,
          },
        ];
      }
      if (this.stateFrame >= 52) {
        this.actionCooldown = 55;
        this.fsmState = 'APPROACH';
        this.stateFrame = 0;
      }
    }

    return out;
  }
}
