import { BALANCE, DifficultyLevel } from '../config/balance';
import { ArenaLockSpec, LevelDefinition } from '../levels/LevelTypes';
import { STAGE_1_SNOW } from '../levels/Stage1Snow';
import { intersects25D } from './Collision25D';
import { EnergyProjectile } from './EnergyProjectile';
import { RicochetCandidate, ShieldProjectile } from './ShieldProjectile';
import { CaptainAmerica, PlayerInputSnapshot, WorldBounds } from './entities/CaptainAmerica';
import { DestructibleCrate, PickupItem, PickupKind, TeslaCoilHazard } from './entities/Destructible';
import { HydraEnemy } from './entities/HydraEnemies';
import { RedSkullBoss, TesseractBeam } from './entities/RedSkullBoss';

export type WorldEventKind =
  | 'hit'
  | 'guard_break'
  | 'explosion'
  | 'coil_zap'
  | 'beam_zap'
  | 'boss_intro'
  | 'boss_phase2'
  | 'boss_teleport'
  | 'boss_ko'
  | 'parry'
  | 'guard'
  | 'shield_throw'
  | 'shield_ricochet'
  | 'shield_catch'
  | 'crate_break'
  | 'pickup'
  | 'charging_star'
  | 'domino'
  | 'juggle'
  | 'arena_clear'
  | 'stage_clear'
  | 'player_hurt'
  | 'shot_fired';

export interface WorldEvent {
  kind: WorldEventKind;
  x: number;
  y: number;
  z: number;
  label?: string;
}

/**
 * Simulação 2.5D pura completa (Marco 2):
 * Combate, Ricochete, Parry + Reflexão, Agarrão/Dominó, Juggle, Arena Locks e Pickups.
 */
export class GameWorld {
  public readonly player: CaptainAmerica;
  public readonly shield: ShieldProjectile;
  public level: LevelDefinition;
  public bounds: WorldBounds;

  public enemies: HydraEnemy[] = [];
  public redSkull: RedSkullBoss | null = null;
  public beams: TesseractBeam[] = [];
  public projectiles: EnergyProjectile[] = [];
  public crates: DestructibleCrate[] = [];
  public pickups: PickupItem[] = [];
  public hazards: TeslaCoilHazard[] = [];

  public activeArena: ArenaLockSpec | null = null;
  private completedArenaIds = new Set<string>();
  public stageCleared = false;

  public elapsedTime = 0;
  public hitstopFrames = 0;
  public slowMoTimer = 0;
  public screenShakeTimer = 0;
  public screenShakeIntensity = 0;

  // Métricas Arcade
  public score = 0;
  public comboCount = 0;
  public comboTimer = 0;
  public maxCombo = 0;
  public parryCount = 0;
  public damageTaken = 0;
  public lastHitEnemyId: string | null = null;

  public readonly difficulty: DifficultyLevel;
  public debugInvincible = false;
  public events: WorldEvent[] = [];
  private nextId = 1;

  constructor(
    level: LevelDefinition = STAGE_1_SNOW,
    difficulty: DifficultyLevel = 'avenger'
  ) {
    this.level = level;
    this.difficulty = difficulty;
    const diff = BALANCE.DIFFICULTIES[difficulty];
    this.player = new CaptainAmerica(
      Math.round(BALANCE.CAP.MAX_HP * diff.playerMaxHpMult),
      diff.parryBonusFrames
    );
    this.shield = new ShieldProjectile();
    this.bounds = {
      xMin: level.xMin,
      xMax: level.xMax,
      zMin: BALANCE.LANE_Z_MIN,
      zMax: BALANCE.LANE_Z_MAX,
    };
    this.loadLevelObjects(level);
  }

  private loadLevelObjects(level: LevelDefinition): void {
    this.crates = level.crates.map(
      (c) => new DestructibleCrate(c.id, c.x, c.z, c.drop, Boolean(c.explosive))
    );
    this.hazards = (level.hazards ?? []).map(
      (h) => new TeslaCoilHazard(h.id, h.x, h.z, h.offsetSec ?? 0)
    );
  }

  public getActiveBoss(): HydraEnemy | RedSkullBoss | null {
    if (this.redSkull && this.redSkull.alive) return this.redSkull;
    return this.enemies.find((e) => e.alive && e.isBossOrSubboss) ?? null;
  }

  public consumeEvents(): WorldEvent[] {
    if (this.events.length === 0) return [];
    const copy = this.events;
    this.events = [];
    return copy;
  }

  private emit(kind: WorldEventKind, x: number, y: number, z: number, label?: string): void {
    this.events.push({ kind, x, y, z, label });
  }

  public getLastHitEnemy(): HydraEnemy | null {
    if (!this.lastHitEnemyId) return null;
    return this.enemies.find((e) => e.id === this.lastHitEnemyId && e.alive) ?? null;
  }

  public debugClearWave(): void {
    for (const e of this.enemies) {
      e.alive = false;
      e.hp = 0;
      e.fsmState = 'DOWNED';
    }
    if (this.redSkull) {
      this.redSkull.alive = false;
      this.redSkull.hp = 0;
      this.redSkull.fsmState = 'DOWNED';
    }
    this.projectiles = [];
    this.beams = [];
  }

  public step(dt: number, input: PlayerInputSnapshot): void {
    if (this.stageCleared || !this.player.alive) return;

    let simDt = dt;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
      simDt = dt * 0.25;
    }

    this.elapsedTime += simDt;

    if (this.screenShakeTimer > 0) {
      this.screenShakeTimer = Math.max(0, this.screenShakeTimer - dt);
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
      }
    }

    // Hitstop congela física por alguns frames para impacto arcade
    if (this.hitstopFrames > 0) {
      this.hitstopFrames -= 1;
      return;
    }

    const prevState = this.player.fsmState;
    this.player.step(simDt, input, this.bounds);

    if (prevState !== 'CHARGING_STAR' && this.player.fsmState === 'CHARGING_STAR') {
      this.emit('charging_star', this.player.x, this.player.y + 0.8, this.player.z, 'CHARGING STAR!');
      this.triggerShake(0.35, 0.25);
    }

    // Lançamento do escudo
    if (this.player.consumeThrowRequest()) {
      this.shield.launch(
        this.player.x,
        this.player.y,
        this.player.z,
        this.player.facing
      );
      this.emit('shield_throw', this.player.x, this.player.y + 0.9, this.player.z);
    }

    // Ações de agarrão (Joelhada ou Arremesso em Dominó)
    const grabAction = this.player.consumeGrabAction();
    if (grabAction) {
      this.resolveGrabAction(grabAction.type, grabAction.targetId, grabAction.direction);
    }

    // Inicia agarrão automático ao encostar em inimigo próximo enquanto anda/está parado
    if (
      (this.player.fsmState === 'WALK' || this.player.fsmState === 'IDLE') &&
      this.player.isGrounded &&
      Math.abs(input.moveX) > 0
    ) {
      this.tryStartGrab();
    }

    // Atualiza escudo e ricochetes
    if (this.shield.active) {
      const candidates: RicochetCandidate[] = this.enemies.map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        z: e.z,
        alive: e.alive && e.fsmState !== 'DOWNED',
      }));
      if (this.redSkull && this.redSkull.isVulnerableToMelee()) {
        candidates.push({
          id: this.redSkull.id,
          x: this.redSkull.x,
          y: this.redSkull.y,
          z: this.redSkull.z,
          alive: this.redSkull.alive,
        });
      }
      const caught = this.shield.step(
        simDt,
        this.player.x,
        this.player.y,
        this.player.z,
        candidates
      );
      if (caught) {
        this.player.hasShield = true;
        this.emit('shield_catch', this.player.x, this.player.y + 0.9, this.player.z);
      }
    }

    // Verifica Arena Locks e Spawns
    this.updateArenaLocks();

    // Atualiza inimigos, Caveira Vermelha e Attack Tokens
    for (const enemy of this.enemies) {
      if (enemy.fsmState === 'GRABBED' && this.player.grabbedEnemyId !== enemy.id) {
        enemy.fsmState = 'APPROACH';
        enemy.stateFrame = 0;
      }
    }
    this.stepEnemies(simDt);
    this.stepRedSkull(simDt);
    this.stepBeams(simDt);

    // Atualiza projéteis de energia
    this.stepProjectiles(simDt);

    // Atualiza pickups e perigos ambientais
    this.stepPickups(simDt);
    this.stepHazards(simDt);

    // Resolve colisões de combate
    this.resolvePlayerMeleeHits();
    this.resolveShieldHits();
    this.resolveThrownEnemyDomino();

    // Limpa inimigos derrotados que já caíram no chão
    this.enemies = this.enemies.filter(
      (e) => e.alive || e.fsmState === 'AIRBORNE' || e.fsmState === 'THROWN'
    );
    if (this.redSkull && !this.redSkull.alive && this.redSkull.fsmState === 'DOWNED') {
      this.redSkull = null;
    }

    // Verifica fim de fase (no Boss Rush conclui assim que todas as arenas terminam e o slow-mo acaba)
    const allArenasDone =
      !this.activeArena && this.completedArenaIds.size >= this.level.arenas.length;
    const bossRushDone =
      this.level.id === 'boss_rush' && allArenasDone && this.slowMoTimer <= 0;
    if (allArenasDone && (bossRushDone || this.player.x >= this.level.finishX)) {
      this.stageCleared = true;
      this.emit('stage_clear', this.player.x, 1, this.player.z, 'STAGE CLEAR!');
    }
  }

  private tryStartGrab(): void {
    for (const enemy of this.enemies) {
      if (!enemy.isGrabbable()) continue;
      const dx = Math.abs(enemy.x - this.player.x);
      const dz = Math.abs(enemy.z - this.player.z);
      if (dx <= BALANCE.CAP.GRAB_TRIGGER_DIST_X && dz <= BALANCE.CAP.GRAB_TRIGGER_DIST_Z) {
        const facing = enemy.x >= this.player.x ? 1 : -1;
        enemy.fsmState = 'GRABBED';
        enemy.stateFrame = 0;
        enemy.hasAttackToken = false;
        enemy.x = this.player.x + facing * 0.6;
        enemy.z = this.player.z;
        this.player.startGrab(enemy.id, facing);
        break;
      }
    }
  }

  private resolveGrabAction(type: 'KNEE' | 'THROW', targetId: string, dir: 1 | -1): void {
    const enemy = this.enemies.find((e) => e.id === targetId);
    if (!enemy) return;

    if (type === 'KNEE') {
      enemy.hp = Math.max(0, enemy.hp - BALANCE.ATTACKS.GRAB_KNEE.damage);
      enemy.flashTimer = 0.12;
      this.registerComboHit(enemy);
      this.hitstopFrames = Math.max(this.hitstopFrames, BALANCE.ATTACKS.GRAB_KNEE.hitstopFrames);
      this.emit('hit', enemy.x, 0.9, enemy.z);
      if (enemy.hp <= 0) {
        enemy.alive = false;
        enemy.fsmState = 'AIRBORNE';
        enemy.vy = 4.5;
        enemy.vx = dir * 3.5;
        this.score += enemy.scoreValue;
        this.player.releaseGrab();
      } else if (this.player.grabKneesUsed >= BALANCE.CAP.GRAB_MAX_KNEES) {
        enemy.applyHit(0, 3.0, this.player.x, 0, false);
      }
    } else {
      enemy.hp = Math.max(0, enemy.hp - BALANCE.ATTACKS.GRAB_THROW.damage);
      enemy.flashTimer = 0.14;
      this.registerComboHit(enemy);
      this.hitstopFrames = Math.max(this.hitstopFrames, BALANCE.ATTACKS.GRAB_THROW.hitstopFrames);
      this.triggerShake(0.2, 0.18);
      if (enemy.hp <= 0) {
        enemy.alive = false;
        this.score += enemy.scoreValue;
      }
      enemy.startThrown(dir);
      this.emit('domino', enemy.x, 0.9, enemy.z, 'THROW!');
    }
  }

  private resolveThrownEnemyDomino(): void {
    for (const thrown of this.enemies) {
      if (thrown.fsmState !== 'THROWN') continue;
      const tBox = thrown.getHurtbox();

      for (const other of this.enemies) {
        if (other.id === thrown.id || !other.isVulnerableToMelee()) continue;
        if (other.lastHitByAttackId === -999) continue;
        if (intersects25D(tBox, other.getHurtbox())) {
          other.lastHitByAttackId = -999;
          other.applyHit(
            BALANCE.ATTACKS.GRAB_THROW.dominoDamage,
            4.5,
            thrown.x,
            3.8,
            true
          );
          this.registerComboHit(other);
          if (!other.alive) this.score += other.scoreValue;
          this.emit('domino', other.x, 0.9, other.z, 'DOMINO!');
          this.triggerShake(0.15, 0.15);
        }
      }
    }
  }

  private updateArenaLocks(): void {
    if (this.activeArena) {
      const anyAlive =
        this.enemies.some((e) => e.alive) ||
        (this.redSkull !== null && this.redSkull.alive);
      if (!anyAlive) {
        this.completedArenaIds.add(this.activeArena.id);
        this.activeArena = null;
        this.bounds.xMin = this.level.xMin;
        this.bounds.xMax = this.level.xMax;
        this.emit('arena_clear', this.player.x, 1.5, this.player.z, 'GO! ->');
      }
      return;
    }

    for (const arena of this.level.arenas) {
      if (this.completedArenaIds.has(arena.id)) continue;
      if (this.player.x >= arena.triggerX) {
        this.activeArena = arena;
        this.bounds.xMin = arena.lockMinX;
        this.bounds.xMax = arena.lockMaxX;
        const center = (arena.lockMinX + arena.lockMaxX) * 0.5;
        const hpMult = BALANCE.DIFFICULTIES[this.difficulty].enemyHpMult;
        for (const sp of arena.enemies) {
          const id = `enemy_${this.nextId++}`;
          if (sp.kind === 'redskull') {
            this.redSkull = new RedSkullBoss(id, center + sp.offsetX, sp.z);
            this.redSkull.maxHp = Math.round(this.redSkull.maxHp * hpMult);
            this.redSkull.hp = this.redSkull.maxHp;
            this.emit('boss_intro', this.redSkull.x, 1.5, this.redSkull.z);
          } else {
            const enemy = new HydraEnemy(
              id,
              sp.kind,
              center + sp.offsetX,
              sp.z,
              sp.slotSide ?? 1
            );
            enemy.maxHp = Math.round(enemy.maxHp * hpMult);
            enemy.hp = enemy.maxHp;
            this.enemies.push(enemy);
          }
        }
        break;
      }
    }
  }

  private stepRedSkull(dt: number): void {
    if (!this.redSkull) return;
    const out = this.redSkull.step(dt, this.player.x, this.player.z, this.bounds);

    if (out.spawnReinforcements) {
      this.enemies.push(
        new HydraEnemy(`reinf_${this.nextId++}`, 'trooper', this.bounds.xMin + 1.0, -1.2, -1),
        new HydraEnemy(`reinf_${this.nextId++}`, 'trooper', this.bounds.xMax - 1.0, 1.2, 1)
      );
    }

    if (out.triggerPhase2) {
      this.triggerShake(0.45, 0.4);
      this.player.vx = this.player.x <= this.redSkull.x ? -6 : 6;
      this.emit('boss_phase2', this.redSkull.x, 1.5, this.redSkull.z, 'TESSERACT UNLEASHED!');
    }

    if (out.teleported) {
      this.emit('boss_teleport', this.redSkull.x, 1.0, this.redSkull.z);
    }

    if (out.spawnBeamZ !== undefined) {
      this.beams.push({
        id: `beam_${this.nextId++}`,
        z: out.spawnBeamZ,
        xMin: this.bounds.xMin,
        xMax: this.bounds.xMax,
        phase: 'TELEGRAPH',
        timer: BALANCE.ENEMIES.RED_SKULL.BEAM_TELEGRAPH_SEC,
        hitPlayer: false,
      });
    }

    if (out.spawnShots) {
      for (const s of out.spawnShots) {
        this.projectiles.push(
          new EnergyProjectile(
            `boss_shot_${this.nextId++}`,
            this.redSkull.id,
            s.x,
            s.y,
            s.z,
            s.facing,
            s.isChargedOrb
          )
        );
        this.emit('shot_fired', s.x, s.y, s.z);
      }
    }

    if (out.meleeHitbox && out.damage) {
      if (intersects25D(out.meleeHitbox, this.player.getHurtbox())) {
        this.handleIncomingAttackOnPlayer(out.damage, this.redSkull.x, Boolean(out.knockdown));
      }
    }
  }

  private stepBeams(dt: number): void {
    for (const b of this.beams) {
      b.timer -= dt;
      if (b.phase === 'TELEGRAPH' && b.timer <= 0) {
        b.phase = 'ACTIVE';
        b.timer = BALANCE.ENEMIES.RED_SKULL.BEAM_ACTIVE_SEC;
        this.triggerShake(0.25, 0.2);
        this.emit('beam_zap', (b.xMin + b.xMax) * 0.5, 0.4, b.z);
      }
      if (b.phase === 'ACTIVE' && !b.hitPlayer) {
        if (Math.abs(this.player.z - b.z) <= 0.65 && this.player.y < 0.85) {
          b.hitPlayer = true;
          this.handleIncomingAttackOnPlayer(BALANCE.ENEMIES.RED_SKULL.BEAM_DAMAGE, this.player.x, true);
        }
      }
    }
    this.beams = this.beams.filter((b) => !(b.phase === 'ACTIVE' && b.timer <= 0));
  }

  private stepEnemies(dt: number): void {
    const activeTokens = () =>
      this.enemies.filter((e) => e.alive && e.hasAttackToken).length;

    const canAcquireToken = () => activeTokens() < BALANCE.ENEMIES.MAX_ATTACK_TOKENS;

    for (const enemy of this.enemies) {
      const out = enemy.step(
        dt,
        this.player.x,
        this.player.z,
        this.bounds,
        canAcquireToken
      );

      if (out.spawnShot) {
        const projId = `shot_${this.nextId++}`;
        this.projectiles.push(
          new EnergyProjectile(
            projId,
            enemy.id,
            out.spawnShot.x,
            out.spawnShot.y,
            out.spawnShot.z,
            out.spawnShot.facing
          )
        );
        this.emit('shot_fired', out.spawnShot.x, out.spawnShot.y, out.spawnShot.z);
      }

      if (out.meleeHitbox && out.damage) {
        if (intersects25D(out.meleeHitbox, this.player.getHurtbox())) {
          this.handleIncomingAttackOnPlayer(out.damage, enemy.x, Boolean(out.knockdown));
        }
      }

      if (out.aoeHit) {
        const dist = Math.hypot(this.player.x - out.aoeHit.x, this.player.z - out.aoeHit.z);
        if (dist <= out.aoeHit.radius && this.player.y < 0.8) {
          this.handleIncomingAttackOnPlayer(out.aoeHit.damage, out.aoeHit.x, true);
        }
      }
    }
  }

  private stepProjectiles(dt: number): void {
    for (const proj of this.projectiles) {
      if (!proj.active) continue;
      proj.step(dt);

      if (!proj.reflected) {
        // Verifica colisão com o Capitão
        if (intersects25D(proj.getHitbox(), this.player.getHurtbox())) {
          if (this.player.isInParryWindow() && this.player.hasShield) {
            // PARRY PERFEITO! Reflete o disparo de volta!
            this.player.triggerParrySuccess();
            proj.reflect(this.player.facing);
            this.parryCount += 1;
            this.hitstopFrames = 5;
            this.triggerShake(0.18, 0.16);
            this.emit('parry', this.player.x, this.player.y + 1.0, this.player.z, 'PARRY!');
          } else {
            proj.active = false;
            this.handleIncomingAttackOnPlayer(proj.damage, proj.x, false);
          }
        }
      } else {
        if (
          this.redSkull &&
          this.redSkull.isVulnerableToMelee() &&
          intersects25D(proj.getHitbox(), this.redSkull.getHurtbox())
        ) {
          proj.active = false;
          this.redSkull.applyHit(proj.damage, 4.5, proj.x, 0, false);
          if (proj.isChargedOrb && this.redSkull.alive) {
            this.redSkull.triggerOrbStagger();
            this.emit('hit', this.redSkull.x, 1.2, this.redSkull.z, 'STAGGER!');
          } else {
            this.emit('hit', this.redSkull.x, 1.0, this.redSkull.z, 'COUNTER!');
          }
          if (!this.redSkull.alive) {
            this.score += this.redSkull.scoreValue;
            this.slowMoTimer = 0.8;
            this.emit('boss_ko', this.redSkull.x, 1.2, this.redSkull.z, 'K.O.!');
          }
          this.hitstopFrames = 5;
          continue;
        }

        // Projétil refletido acerta inimigos da Hydra!
        for (const enemy of this.enemies) {
          if (!enemy.isVulnerableToMelee()) continue;
          if (intersects25D(proj.getHitbox(), enemy.getHurtbox())) {
            proj.active = false;
            enemy.applyHit(proj.damage, 4.5, proj.x, 3.0, true);
            this.registerComboHit(enemy);
            if (!enemy.alive) {
              this.score += enemy.scoreValue;
              if (enemy.isBossOrSubboss) {
                this.slowMoTimer = 0.8;
                this.emit('boss_ko', enemy.x, 1.2, enemy.z, 'K.O.!');
              }
            }
            this.hitstopFrames = 4;
            this.emit('hit', enemy.x, 0.9, enemy.z, 'COUNTER!');
            break;
          }
        }
      }
    }

    this.projectiles = this.projectiles.filter((p) => p.active);
  }

  private handleIncomingAttackOnPlayer(
    damage: number,
    attackerX: number,
    knockdown: boolean
  ): void {
    if (this.debugInvincible) return;

    if (this.player.isInParryWindow() && this.player.hasShield) {
      this.player.triggerParrySuccess();
      this.parryCount += 1;
      this.hitstopFrames = 5;
      this.emit('parry', this.player.x, this.player.y + 1.0, this.player.z, 'PARRY!');
      return;
    }

    const scaledDamage = Math.max(
      1,
      Math.round(damage * BALANCE.DIFFICULTIES[this.difficulty].enemyDamageMult)
    );
    const res = this.player.takeDamage(scaledDamage, attackerX, knockdown);
    if (res.appliedDamage > 0) {
      this.damageTaken += res.appliedDamage;
      if (res.blocked) {
        this.emit('guard', this.player.x, this.player.y + 0.9, this.player.z, 'BLOCK');
      } else {
        this.comboCount = 0;
        this.triggerShake(0.22, 0.2);
        this.emit('player_hurt', this.player.x, this.player.y + 0.9, this.player.z);
      }
    }
  }

  private resolvePlayerMeleeHits(): void {
    const hitbox = this.player.getActiveAttackHitbox();
    const spec = this.player.getCurrentAttackSpec();
    if (!hitbox || !spec) return;

    const atkId = this.player.attackInstanceId;
    const isGuardBreak =
      this.player.fsmState === 'SHIELD_BASH' ||
      this.player.fsmState === 'CHARGING_STAR';

    // Acerta inimigos
    for (const enemy of this.enemies) {
      if (!enemy.isVulnerableToMelee() || enemy.lastHitByAttackId === atkId) continue;
      if (intersects25D(hitbox, enemy.getHurtbox())) {
        enemy.lastHitByAttackId = atkId;
        const wasAirborne = enemy.y > 0.05;
        if (wasAirborne && this.player.fsmState === 'AIR_ATTACK') {
          if (enemy.juggledOnce) continue;
          enemy.juggledOnce = true;
          this.emit('juggle', enemy.x, enemy.y + 1.0, enemy.z, 'JUGGLE!');
        }

        const res = enemy.applyHit(
          spec.damage,
          spec.knockbackX,
          this.player.x,
          spec.knockupY,
          spec.knockdown,
          { isGuardBreak, bypassShield: this.player.fsmState === 'CHARGING_STAR' }
        );

        if (res.blocked) {
          this.hitstopFrames = Math.max(this.hitstopFrames, 2);
          this.emit('guard', enemy.x, enemy.y + 0.9, enemy.z, 'BLOCKED!');
          continue;
        }

        if (res.guardBroken) {
          this.emit('guard_break', enemy.x, enemy.y + 1.0, enemy.z, 'GUARD BREAK!');
        }

        this.registerComboHit(enemy);
        this.player.addSpecial(6);
        if (!enemy.alive) {
          this.score += enemy.scoreValue;
          if (enemy.isBossOrSubboss) {
            this.slowMoTimer = 0.8;
            this.emit('boss_ko', enemy.x, 1.2, enemy.z, 'K.O.!');
          }
        }
        this.hitstopFrames = Math.max(this.hitstopFrames, spec.hitstopFrames);
        if (spec.knockdown) this.triggerShake(0.18, 0.16);
        this.emit('hit', enemy.x, enemy.y + 0.9, enemy.z);
      }
    }

    if (
      this.redSkull &&
      this.redSkull.isVulnerableToMelee() &&
      this.redSkull.lastHitByAttackId !== atkId &&
      intersects25D(hitbox, this.redSkull.getHurtbox())
    ) {
      this.redSkull.lastHitByAttackId = atkId;
      this.redSkull.applyHit(
        spec.damage,
        spec.knockbackX,
        this.player.x,
        spec.knockupY,
        spec.knockdown
      );
      this.comboCount += 1;
      this.comboTimer = 2.6;
      if (this.comboCount > this.maxCombo) this.maxCombo = this.comboCount;
      this.player.addSpecial(6);
      if (!this.redSkull.alive) {
        this.score += this.redSkull.scoreValue;
        this.slowMoTimer = 0.8;
        this.emit('boss_ko', this.redSkull.x, 1.2, this.redSkull.z, 'K.O.!');
      }
      this.hitstopFrames = Math.max(this.hitstopFrames, spec.hitstopFrames);
      this.emit('hit', this.redSkull.x, 1.0, this.redSkull.z);
    }

    // Acerta caixas destrutíveis
    for (const crate of this.crates) {
      if (!crate.intact) continue;
      if (intersects25D(hitbox, crate.getHurtbox())) {
        crate.hp -= 1;
        this.emit('hit', crate.x, 0.6, crate.z);
        if (crate.hp <= 0) {
          this.breakCrate(crate);
        }
      }
    }
  }

  private resolveShieldHits(): void {
    if (!this.shield.active) return;
    const sBox = this.shield.getHitbox();

    const candidates: RicochetCandidate[] = this.enemies.map((e) => ({
      id: e.id,
      x: e.x,
      y: e.y,
      z: e.z,
      alive: e.alive && e.fsmState !== 'DOWNED',
    }));

    for (const enemy of this.enemies) {
      if (!enemy.isVulnerableToMelee() || this.shield.hasHit(enemy.id)) continue;
      if (intersects25D(sBox, enemy.getHurtbox())) {
        const wasAirborne = enemy.y > 0.05;
        let dmg: number = BALANCE.SHIELD.DAMAGE;
        if (wasAirborne && !enemy.juggledOnce) {
          enemy.juggledOnce = true;
          dmg = BALANCE.SHIELD.JUGGLE_DAMAGE;
          this.emit('juggle', enemy.x, enemy.y + 1.0, enemy.z, 'SHIELD JUGGLE!');
        }

        const bypassShield = this.shield.state === 'RICOCHET';
        const res = enemy.applyHit(
          dmg,
          3.2,
          this.shield.x,
          wasAirborne ? 4.5 : 0,
          false,
          { bypassShield }
        );
        if (res.blocked) {
          this.emit('guard', enemy.x, enemy.y + 0.9, enemy.z, 'SHIELDED!');
        } else {
          this.registerComboHit(enemy);
          this.player.addSpecial(8);
          if (!enemy.alive) this.score += enemy.scoreValue;
        }

        const prevRic = this.shield.ricochetsRemaining;
        this.shield.onHitTarget(enemy.id, candidates);
        if (this.shield.ricochetsRemaining < prevRic) {
          this.emit('shield_ricochet', enemy.x, enemy.y + 0.9, enemy.z, 'RICOCHET!');
        } else {
          this.emit('hit', enemy.x, enemy.y + 0.9, enemy.z);
        }
        this.hitstopFrames = Math.max(this.hitstopFrames, BALANCE.SHIELD.HITSTOP_FRAMES);
        break;
      }
    }

    if (
      this.redSkull &&
      this.redSkull.isVulnerableToMelee() &&
      !this.shield.hasHit(this.redSkull.id) &&
      intersects25D(sBox, this.redSkull.getHurtbox())
    ) {
      this.redSkull.applyHit(BALANCE.SHIELD.DAMAGE, 3.0, this.shield.x, 0, false);
      this.comboCount += 1;
      this.comboTimer = 2.6;
      if (this.comboCount > this.maxCombo) this.maxCombo = this.comboCount;
      this.player.addSpecial(8);
      if (!this.redSkull.alive) {
        this.score += this.redSkull.scoreValue;
        this.slowMoTimer = 0.8;
        this.emit('boss_ko', this.redSkull.x, 1.2, this.redSkull.z, 'K.O.!');
      }
      this.shield.onHitTarget(this.redSkull.id, candidates);
      this.hitstopFrames = Math.max(this.hitstopFrames, BALANCE.SHIELD.HITSTOP_FRAMES);
      this.emit('hit', this.redSkull.x, 1.0, this.redSkull.z);
      return;
    }

    // Escudo também quebra caixas
    for (const crate of this.crates) {
      if (!crate.intact) continue;
      if (intersects25D(sBox, crate.getHurtbox())) {
        this.breakCrate(crate);
        this.shield.forceReturn();
        break;
      }
    }
  }

  private breakCrate(crate: DestructibleCrate): void {
    crate.intact = false;
    if (crate.explosive) {
      this.emit('explosion', crate.x, 0.7, crate.z, 'BOOM!');
      this.triggerShake(0.35, 0.3);
      for (const enemy of this.enemies) {
        if (!enemy.isVulnerableToMelee()) continue;
        const dist = Math.hypot(enemy.x - crate.x, enemy.z - crate.z);
        if (dist <= BALANCE.HAZARDS.BARREL_EXPLOSION_RADIUS) {
          enemy.applyHit(
            BALANCE.HAZARDS.BARREL_DAMAGE,
            5.5,
            crate.x,
            5.0,
            true,
            { bypassShield: true }
          );
          this.registerComboHit(enemy);
          if (!enemy.alive) this.score += enemy.scoreValue;
        }
      }
    } else {
      this.emit('crate_break', crate.x, 0.5, crate.z);
    }
    const id = `pickup_${this.nextId++}`;
    this.pickups.push(new PickupItem(id, crate.drop, crate.x, crate.z));
  }

  private stepHazards(dt: number): void {
    for (const h of this.hazards) {
      const res = h.step(dt);
      if (res.justActivated) {
        this.emit('coil_zap', h.x, 0.5, h.z);
      }
      if (res.canDamagePlayer) {
        const dist = Math.hypot(this.player.x - h.x, this.player.z - h.z);
        if (dist <= BALANCE.HAZARDS.COIL_RADIUS && this.player.y < 0.7) {
          h.markPlayerHit();
          this.handleIncomingAttackOnPlayer(BALANCE.HAZARDS.COIL_DAMAGE, h.x, false);
        }
      }
    }
  }

  private stepPickups(dt: number): void {
    for (const p of this.pickups) {
      if (p.collected) continue;
      p.step(dt);
      if (intersects25D(p.getHurtbox(), this.player.getHurtbox())) {
        p.collected = true;
        this.applyPickup(p.kind, p.x, p.z);
      }
    }
    this.pickups = this.pickups.filter((p) => !p.collected);
  }

  private applyPickup(kind: PickupKind, x: number, z: number): void {
    if (kind === 'ration') {
      this.player.heal(BALANCE.PICKUPS.RATION_HEAL);
      this.emit('pickup', x, 0.7, z, `+${BALANCE.PICKUPS.RATION_HEAL} HP`);
    } else if (kind === 'battery') {
      this.player.addSpecial(BALANCE.PICKUPS.BATTERY_SPECIAL);
      this.emit('pickup', x, 0.7, z, '+ENERGY');
    } else {
      this.score += BALANCE.PICKUPS.INTEL_SCORE;
      this.emit('pickup', x, 0.7, z, `+${BALANCE.PICKUPS.INTEL_SCORE} PTS`);
    }
  }

  private registerComboHit(enemy: HydraEnemy): void {
    this.lastHitEnemyId = enemy.id;
    this.comboCount += 1;
    this.comboTimer = 2.6;
    if (this.comboCount > this.maxCombo) {
      this.maxCombo = this.comboCount;
    }
    const mult = BALANCE.DIFFICULTIES[this.difficulty].scoreMult;
    this.score += Math.round(
      15 * Math.min(5, Math.max(1, Math.floor(this.comboCount / 3))) * mult
    );
  }

  private triggerShake(intensity: number, duration: number): void {
    this.screenShakeIntensity = Math.max(this.screenShakeIntensity, intensity);
    this.screenShakeTimer = Math.max(this.screenShakeTimer, duration);
  }
}
