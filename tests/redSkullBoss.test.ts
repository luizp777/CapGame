import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/config/balance';
import { STAGE_3_VALKYRIE } from '../src/levels/Stage3Valkyrie';
import { EnergyProjectile } from '../src/sim/EnergyProjectile';
import { GameWorld } from '../src/sim/GameWorld';
import { RedSkullBoss } from '../src/sim/entities/RedSkullBoss';
import { idleInput } from './captainAndShield.test';

describe('Marco 4: RedSkullBoss (Multi-Fase, Tesseract & Parry Stagger)', () => {
  it('convoca reforços aos 75% HP e transita para Fase 2 aos 50% HP', () => {
    const world = new GameWorld({ ...STAGE_3_VALKYRIE, arenas: [], crates: [] });
    const boss = new RedSkullBoss('boss', 5.0, 0);
    world.redSkull = boss;

    // Reduz para 74% HP
    boss.applyHit(Math.ceil(boss.maxHp * 0.27), 0, 0);
    world.step(BALANCE.FIXED_DT, idleInput());
    expect(world.enemies.length).toBe(2); // 2 troopers convocados

    // Reduz para <= 50% HP
    boss.applyHit(Math.ceil(boss.maxHp * 0.3), 0, 0);
    expect(boss.phase).toBe(2);
    expect(boss.fsmState).toBe('PHASE_TRANSITION');

    world.step(BALANCE.FIXED_DT, idleInput());
    const events = world.consumeEvents();
    expect(events.some((e) => e.kind === 'boss_phase2')).toBe(true);
  });

  it('Orbe Carregado do Tesseract devolvido por Parry Perfeito causa STAGGER no Caveira Vermelha', () => {
    const world = new GameWorld({ ...STAGE_3_VALKYRIE, arenas: [], crates: [] });
    const boss = new RedSkullBoss('boss', 4.5, 0);
    boss.phase = 2;
    world.redSkull = boss;

    const orb = new EnergyProjectile('orb1', boss.id, 0.65, 0.95, 0, -1, true);
    world.projectiles.push(orb);

    // Parry Perfeito
    world.step(BALANCE.FIXED_DT, {
      ...idleInput(),
      guardPressed: true,
      guardHeld: true,
    });
    world.step(BALANCE.FIXED_DT, { ...idleInput(), guardHeld: true });
    world.step(BALANCE.FIXED_DT, { ...idleInput(), guardHeld: true });

    expect(orb.reflected).toBe(true);

    // Avança até o orbe atingir o Caveira Vermelha
    for (let i = 0; i < 40; i++) {
      world.step(BALANCE.FIXED_DT, idleInput());
      if (boss.fsmState === 'STAGGER') break;
    }

    expect(boss.fsmState).toBe('STAGGER');
    expect(boss.hp).toBeLessThan(boss.maxHp);
  });

  it('ativa slow-motion dramático ao derrotar o Caveira Vermelha', () => {
    const world = new GameWorld({ ...STAGE_3_VALKYRIE, arenas: [], crates: [] });
    const boss = new RedSkullBoss('boss', 1.0, 0);
    boss.hp = 5;
    world.redSkull = boss;

    world.step(BALANCE.FIXED_DT, { ...idleInput(), attackPressed: true });
    for (let i = 0; i < 10; i++) {
      world.step(BALANCE.FIXED_DT, idleInput());
    }

    expect(boss.alive).toBe(false);
    expect(world.slowMoTimer).toBeGreaterThan(0);
  });
});
