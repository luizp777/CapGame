import { BALANCE } from '../../config/balance';
import { Box25D, clamp } from '../Collision25D';
import { Entity, Facing } from './Entity';

export type CapFSMState =
  | 'IDLE'
  | 'WALK'
  | 'JUMP'
  | 'ATTACK_1'
  | 'ATTACK_2'
  | 'ATTACK_3'
  | 'ATTACK_4'
  | 'AIR_ATTACK'
  | 'THROW_SHIELD'
  | 'GUARD'
  | 'PARRY_FLASH'
  | 'SHIELD_BASH'
  | 'CHARGING_STAR'
  | 'GRAB'
  | 'HURT';

export interface PlayerInputSnapshot {
  moveX: number; // -1, 0, 1
  moveZ: number; // -1, 0, 1
  jumpPressed: boolean;
  attackPressed: boolean;
  throwPressed: boolean;
  guardHeld: boolean;
  guardPressed: boolean;
  bashPressed: boolean;
  specialPressed: boolean;
}

export interface WorldBounds {
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
}

export interface AttackSpec {
  startupFrames: number;
  activeFrames: number;
  recoveryFrames: number;
  damage: number;
  reachX: number;
  heightY: number;
  knockbackX: number;
  knockupY: number;
  knockdown: boolean;
  hitstopFrames: number;
}

export interface GrabActionEvent {
  type: 'KNEE' | 'THROW';
  targetId: string;
  direction: Facing;
}

/**
 * FSM e física 2.5D pura completa do Capitão América (Marco 2).
 */
export class CaptainAmerica extends Entity {
  public fsmState: CapFSMState = 'IDLE';
  public hasShield = true;
  public specialEnergy = 40;
  public lives: number = BALANCE.CAP.STARTING_LIVES;
  public continues: number = BALANCE.CAP.STARTING_CONTINUES;
  public stateFrame = 0;
  public animTime = 0;

  // Cooldowns & Timers
  public bashCooldownFrames = 0;
  public invincibleTimer = 0;
  public parryWindowFrames = 0;
  public flashTimer = 0;

  // Agarrão
  public grabbedEnemyId: string | null = null;
  public grabKneesUsed = 0;
  private pendingGrabAction: GrabActionEvent | null = null;

  // Combo & Arremesso
  private comboBuffered = false;
  private comboWindowTimer = 0;
  private throwRequested = false;
  public attackInstanceId = 0;

  public parryBonusFrames = 0;

  constructor(maxHp: number = BALANCE.CAP.MAX_HP, parryBonusFrames = 0) {
    super('captain_america', BALANCE.CAP.WIDTH, BALANCE.CAP.HEIGHT, maxHp);
    this.parryBonusFrames = parryBonusFrames;
  }

  public isInvulnerable(): boolean {
    return (
      this.invincibleTimer > 0 ||
      this.fsmState === 'CHARGING_STAR' ||
      this.fsmState === 'PARRY_FLASH'
    );
  }

  public isInParryWindow(): boolean {
    return this.fsmState === 'GUARD' && this.parryWindowFrames > 0;
  }

  public isGuarding(): boolean {
    return this.fsmState === 'GUARD' && this.hasShield;
  }

  public consumeThrowRequest(): boolean {
    if (this.throwRequested) {
      this.throwRequested = false;
      return true;
    }
    return false;
  }

  public consumeGrabAction(): GrabActionEvent | null {
    const ev = this.pendingGrabAction;
    this.pendingGrabAction = null;
    return ev;
  }

  public startGrab(enemyId: string, facing: Facing): void {
    this.grabbedEnemyId = enemyId;
    this.grabKneesUsed = 0;
    this.facing = facing;
    this.vx = 0;
    this.vz = 0;
    this.enterState('GRAB');
  }

  public releaseGrab(): void {
    this.grabbedEnemyId = null;
    this.grabKneesUsed = 0;
    if (this.fsmState === 'GRAB') {
      this.enterState('IDLE');
    }
  }

  public triggerParrySuccess(): void {
    this.parryWindowFrames = 0;
    this.invincibleTimer = Math.max(this.invincibleTimer, 0.35);
    this.addSpecial(BALANCE.CAP.PARRY_SPECIAL_GAIN);
    this.enterState('PARRY_FLASH');
  }

  public addSpecial(amount: number): void {
    this.specialEnergy = clamp(this.specialEnergy + amount, 0, BALANCE.CAP.MAX_SPECIAL);
  }

  public heal(amount: number): void {
    this.hp = clamp(this.hp + amount, 0, this.maxHp);
  }

  public takeDamage(rawDamage: number, attackerX: number, knockdown = false): {
    appliedDamage: number;
    blocked: boolean;
  } {
    if (this.isInvulnerable() || !this.alive) {
      return { appliedDamage: 0, blocked: false };
    }

    const fromFront =
      (attackerX >= this.x && this.facing === 1) ||
      (attackerX <= this.x && this.facing === -1);

    if (this.isGuarding() && fromFront && !knockdown) {
      const reduced = Math.max(1, Math.round(rawDamage * BALANCE.CAP.GUARD_DAMAGE_MULT));
      this.hp = Math.max(0, this.hp - reduced);
      this.flashTimer = 0.08;
      if (this.hp <= 0) this.onDefeated();
      return { appliedDamage: reduced, blocked: true };
    }

    this.releaseGrab();
    this.hp = Math.max(0, this.hp - rawDamage);
    this.flashTimer = 0.12;
    this.invincibleTimer = knockdown
      ? BALANCE.CAP.INVINCIBLE_WAKEUP_SEC
      : BALANCE.CAP.INVINCIBLE_LIGHT_SEC;
    this.vx = attackerX <= this.x ? 3.5 : -3.5;
    this.enterState('HURT');

    if (this.hp <= 0) {
      this.onDefeated();
    }
    return { appliedDamage: rawDamage, blocked: false };
  }

  private onDefeated(): void {
    if (this.lives > 1) {
      this.lives -= 1;
      this.hp = this.maxHp;
      this.invincibleTimer = 1.6;
    } else {
      this.lives = 0;
      this.alive = false;
    }
  }

  public getCurrentAttackSpec(): AttackSpec | null {
    switch (this.fsmState) {
      case 'ATTACK_1':
        return BALANCE.ATTACKS.JAB;
      case 'ATTACK_2':
        return BALANCE.ATTACKS.CROSS;
      case 'ATTACK_3':
        return BALANCE.ATTACKS.SHIELD_STRIKE;
      case 'ATTACK_4':
        return BALANCE.ATTACKS.UPPERCUT;
      case 'AIR_ATTACK':
        return BALANCE.ATTACKS.AIR_KICK;
      case 'SHIELD_BASH':
        return BALANCE.ATTACKS.SHIELD_BASH;
      case 'CHARGING_STAR':
        return BALANCE.ATTACKS.CHARGING_STAR;
      default:
        return null;
    }
  }

  public getActiveAttackHitbox(): Box25D | null {
    const atk = this.getCurrentAttackSpec();
    if (!atk) return null;

    const inActiveWindow =
      this.stateFrame >= atk.startupFrames &&
      this.stateFrame < atk.startupFrames + atk.activeFrames;

    if (!inActiveWindow) return null;

    return {
      x: this.x + this.facing * (this.width * 0.4 + atk.reachX * 0.5),
      y: this.y + 0.2,
      z: this.z,
      width: atk.reachX,
      height: atk.heightY,
    };
  }

  public step(dt: number, input: PlayerInputSnapshot, bounds: WorldBounds): void {
    if (!this.alive) return;

    this.animTime += dt;
    this.stateFrame += 1;

    if (this.comboWindowTimer > 0) this.comboWindowTimer -= 1;
    if (this.bashCooldownFrames > 0) this.bashCooldownFrames -= 1;
    if (this.parryWindowFrames > 0) this.parryWindowFrames -= 1;
    if (this.invincibleTimer > 0) this.invincibleTimer = Math.max(0, this.invincibleTimer - dt);
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);

    // Especial Charging Star (pode cancelar quase qualquer estado terrestre)
    if (
      input.specialPressed &&
      this.specialEnergy >= BALANCE.CAP.MAX_SPECIAL &&
      this.fsmState !== 'CHARGING_STAR' &&
      this.fsmState !== 'HURT'
    ) {
      this.releaseGrab();
      if (input.moveX !== 0) this.facing = input.moveX > 0 ? 1 : -1;
      this.specialEnergy = 0;
      this.enterState('CHARGING_STAR');
    } else if (this.fsmState === 'GRAB') {
      this.handleGrabState(input);
    } else if (this.fsmState === 'HURT') {
      this.vx *= 0.86;
      this.vz = 0;
      if (this.stateFrame >= BALANCE.CAP.HURT_STUN_FRAMES) {
        this.enterState('IDLE');
      }
    } else if (this.fsmState === 'PARRY_FLASH') {
      this.vx = 0;
      this.vz = 0;
      if (this.stateFrame >= 10) {
        this.enterState(input.guardHeld ? 'GUARD' : 'IDLE');
      }
    } else if (this.fsmState === 'GUARD') {
      this.vx = 0;
      this.vz = 0;
      if (input.moveX !== 0 && this.stateFrame <= 2) {
        this.facing = input.moveX > 0 ? 1 : -1;
      }
      if (!input.guardHeld || !this.hasShield) {
        this.enterState('IDLE');
      } else if (input.bashPressed && this.bashCooldownFrames === 0 && this.hasShield) {
        this.bashCooldownFrames = BALANCE.CAP.BASH_COOLDOWN_FRAMES;
        this.enterState('SHIELD_BASH');
      }
    } else {
      const isBusy =
        this.fsmState === 'ATTACK_1' ||
        this.fsmState === 'ATTACK_2' ||
        this.fsmState === 'ATTACK_3' ||
        this.fsmState === 'ATTACK_4' ||
        this.fsmState === 'AIR_ATTACK' ||
        this.fsmState === 'THROW_SHIELD' ||
        this.fsmState === 'SHIELD_BASH' ||
        this.fsmState === 'CHARGING_STAR';

      // Buffer de combo durante ataques no chão (4 hits)
      if (
        (this.fsmState === 'ATTACK_1' ||
          this.fsmState === 'ATTACK_2' ||
          this.fsmState === 'ATTACK_3') &&
        input.attackPressed
      ) {
        this.comboBuffered = true;
      }

      // Cancelamento rápido de ataque para Defesa/Parry ou Shield Bash
      if (
        (this.fsmState === 'ATTACK_1' ||
          this.fsmState === 'ATTACK_2' ||
          this.fsmState === 'ATTACK_3') &&
        this.hasShield
      ) {
        if (input.guardPressed) {
          this.comboBuffered = false;
          this.parryWindowFrames = BALANCE.CAP.PARRY_WINDOW_FRAMES + this.parryBonusFrames;
          this.enterState('GUARD');
          return;
        }
        if (input.bashPressed && this.bashCooldownFrames === 0) {
          this.comboBuffered = false;
          this.bashCooldownFrames = BALANCE.CAP.BASH_COOLDOWN_FRAMES;
          this.enterState('SHIELD_BASH');
          return;
        }
      }

      if (!isBusy) {
        this.handleMovementAndActions(input);
      } else {
        this.handleAttackProgression(input);
      }
    }

    // Integração de física 2.5D
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    this.y += this.vy * dt;

    if (this.y > 0) {
      this.vy -= BALANCE.CAP.GRAVITY * dt;
    }

    if (this.y <= 0) {
      this.y = 0;
      this.vy = 0;
      if (this.fsmState === 'JUMP' || this.fsmState === 'AIR_ATTACK') {
        this.enterState(
          Math.abs(input.moveX) > 0 || Math.abs(input.moveZ) > 0 ? 'WALK' : 'IDLE'
        );
      }
    }

    this.x = clamp(this.x, bounds.xMin, bounds.xMax);
    this.z = clamp(this.z, bounds.zMin, bounds.zMax);
  }

  private handleGrabState(input: PlayerInputSnapshot): void {
    this.vx = 0;
    this.vz = 0;
    if (!this.grabbedEnemyId) {
      this.enterState('IDLE');
      return;
    }

    if (input.jumpPressed) {
      this.releaseGrab();
      return;
    }

    if (input.attackPressed) {
      if (input.moveX !== 0) {
        const dir: Facing = input.moveX > 0 ? 1 : -1;
        this.facing = dir;
        this.pendingGrabAction = {
          type: 'THROW',
          targetId: this.grabbedEnemyId,
          direction: dir,
        };
        this.grabbedEnemyId = null;
        this.enterState('ATTACK_3');
      } else {
        this.pendingGrabAction = {
          type: 'KNEE',
          targetId: this.grabbedEnemyId,
          direction: this.facing,
        };
        this.grabKneesUsed += 1;
        if (this.grabKneesUsed >= BALANCE.CAP.GRAB_MAX_KNEES) {
          this.grabbedEnemyId = null;
          this.enterState('IDLE');
        }
      }
    }
  }

  private handleMovementAndActions(input: PlayerInputSnapshot): void {
    this.vx = input.moveX * BALANCE.CAP.SPEED_X;
    this.vz = input.moveZ * BALANCE.CAP.SPEED_Z;

    if (input.moveX !== 0) {
      this.facing = input.moveX > 0 ? 1 : -1;
    }

    if (this.isGrounded) {
      if ((input.guardPressed || input.guardHeld) && this.hasShield) {
        this.vx = 0;
        this.vz = 0;
        this.parryWindowFrames = input.guardPressed
          ? BALANCE.CAP.PARRY_WINDOW_FRAMES + this.parryBonusFrames
          : 0;
        this.enterState('GUARD');
        return;
      }

      if (input.bashPressed && this.bashCooldownFrames === 0 && this.hasShield) {
        this.bashCooldownFrames = BALANCE.CAP.BASH_COOLDOWN_FRAMES;
        this.enterState('SHIELD_BASH');
        return;
      }

      if (input.throwPressed && this.hasShield) {
        this.hasShield = false;
        this.throwRequested = true;
        this.enterState('THROW_SHIELD');
        return;
      }

      if (input.attackPressed) {
        this.vx = 0;
        this.vz = 0;
        const nextHit = this.comboWindowTimer > 0 ? 'ATTACK_2' : 'ATTACK_1';
        this.enterState(nextHit);
        return;
      }

      if (input.jumpPressed) {
        this.vy = BALANCE.CAP.JUMP_VELOCITY;
        this.y = 0.001;
        this.enterState('JUMP');
        return;
      }

      const moving = input.moveX !== 0 || input.moveZ !== 0;
      const targetState: CapFSMState = moving ? 'WALK' : 'IDLE';
      if (this.fsmState !== targetState) {
        this.enterState(targetState);
      }
    } else {
      if (input.throwPressed && this.hasShield) {
        this.hasShield = false;
        this.throwRequested = true;
        this.enterState('THROW_SHIELD');
        return;
      }
      if (input.attackPressed && this.fsmState === 'JUMP') {
        this.enterState('AIR_ATTACK');
      }
    }
  }

  private handleAttackProgression(input: PlayerInputSnapshot): void {
    if (this.fsmState === 'THROW_SHIELD') {
      if (this.isGrounded) {
        this.vx = 0;
        this.vz = 0;
      }
      if (this.stateFrame >= 12) {
        this.enterState(this.isGrounded ? 'IDLE' : 'JUMP');
      }
      return;
    }

    if (this.fsmState === 'SHIELD_BASH') {
      this.vx = this.facing * BALANCE.CAP.BASH_SPEED;
      this.vz = 0;
      if (this.stateFrame >= BALANCE.CAP.BASH_DURATION_FRAMES) {
        this.vx = 0;
        this.enterState('IDLE');
      }
      return;
    }

    if (this.fsmState === 'CHARGING_STAR') {
      this.vx = this.facing * BALANCE.CAP.CHARGING_STAR_SPEED;
      this.vz = input.moveZ * BALANCE.CAP.SPEED_Z * 0.4;
      if (this.stateFrame >= BALANCE.CAP.CHARGING_STAR_DURATION_FRAMES) {
        this.vx = 0;
        this.vz = 0;
        this.enterState('IDLE');
      }
      return;
    }

    if (this.fsmState === 'AIR_ATTACK') {
      this.vx = input.moveX * BALANCE.CAP.SPEED_X * 0.85;
      this.vz = input.moveZ * BALANCE.CAP.SPEED_Z * 0.85;
      return;
    }

    this.vx = 0;
    this.vz = 0;

    const spec = this.getCurrentAttackSpec();
    if (!spec) return;

    const totalFrames = spec.startupFrames + spec.activeFrames + spec.recoveryFrames;
    if (this.stateFrame >= totalFrames) {
      if (this.comboBuffered && this.fsmState === 'ATTACK_1') {
        this.comboBuffered = false;
        this.enterState('ATTACK_2');
      } else if (this.comboBuffered && this.fsmState === 'ATTACK_2') {
        this.comboBuffered = false;
        this.enterState('ATTACK_3');
      } else if (this.comboBuffered && this.fsmState === 'ATTACK_3') {
        this.comboBuffered = false;
        this.enterState('ATTACK_4');
      } else {
        this.comboBuffered = false;
        this.comboWindowTimer =
          this.fsmState === 'ATTACK_4' ? 0 : BALANCE.CAP.COMBO_WINDOW_FRAMES;
        this.enterState('IDLE');
      }
    }
  }

  private enterState(next: CapFSMState): void {
    this.fsmState = next;
    this.stateFrame = 0;
    if (
      next === 'ATTACK_1' ||
      next === 'ATTACK_2' ||
      next === 'ATTACK_3' ||
      next === 'ATTACK_4' ||
      next === 'AIR_ATTACK' ||
      next === 'SHIELD_BASH' ||
      next === 'CHARGING_STAR'
    ) {
      this.attackInstanceId += 1;
    }
  }
}
