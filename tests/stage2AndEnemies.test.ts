import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/config/balance';
import { STAGE_2_FACTORY } from '../src/levels/Stage2Factory';
import { GameWorld } from '../src/sim/GameWorld';
import { DestructibleCrate } from '../src/sim/entities/Destructible';
import { HydraEnemy } from '../src/sim/entities/HydraEnemies';
import { idleInput } from './captainAndShield.test';

describe('Marco 3: Soldado de Choque, Pesado, Sub-chefe & Barris Explosivos', () => {
  it('Soldado de Choque bloqueia jab frontal e tem a guarda quebrada por Shield Bash', () => {
    const world = new GameWorld({ ...STAGE_2_FACTORY, arenas: [], crates: [], hazards: [] });
    const shock = new HydraEnemy('s1', 'shock', 1.25, 0);
    shock.facing = -1;
    world.enemies.push(shock);

    // Jab frontal comum deve ser bloqueado (sem perder HP)
    world.step(BALANCE.FIXED_DT, { ...idleInput(), attackPressed: true });
    for (let i = 0; i < 10; i++) {
      world.step(BALANCE.FIXED_DT, idleInput());
    }
    expect(shock.hp).toBe(shock.maxHp);
    expect(shock.fsmState).not.toBe('STUNNED');

    // Espera terminar a recuperação do Jab (total 18 frames) e usa Shield Bash
    for (let i = 0; i < 8; i++) {
      world.step(BALANCE.FIXED_DT, idleInput());
    }
    world.step(BALANCE.FIXED_DT, { ...idleInput(), bashPressed: true });
    for (let i = 0; i < 8; i++) {
      world.step(BALANCE.FIXED_DT, idleInput());
    }

    expect(shock.hp).toBeLessThan(shock.maxHp);
    expect(shock.fsmState).toBe('STUNNED');
  });

  it('Brute Pesado tem Super Armor contra golpes leves (não entra em HURT)', () => {
    const world = new GameWorld({ ...STAGE_2_FACTORY, arenas: [], crates: [], hazards: [] });
    const heavy = new HydraEnemy('h1', 'heavy', 1.0, 0);
    world.enemies.push(heavy);

    world.step(BALANCE.FIXED_DT, { ...idleInput(), attackPressed: true });
    for (let i = 0; i < 10; i++) {
      world.step(BALANCE.FIXED_DT, idleInput());
    }

    expect(heavy.hp).toBeLessThan(heavy.maxHp);
    expect(heavy.fsmState).not.toBe('HURT');
  });

  it('Barril explosivo causa dano em área nos inimigos próximos', () => {
    const world = new GameWorld({ ...STAGE_2_FACTORY, arenas: [], crates: [], hazards: [] });
    const barrel = new DestructibleCrate('b1', 1.0, 0, 'intel', true);
    const e1 = new HydraEnemy('e1', 'trooper', 2.2, 0.4);
    world.crates.push(barrel);
    world.enemies.push(e1);

    world.step(BALANCE.FIXED_DT, { ...idleInput(), attackPressed: true });
    for (let i = 0; i < 10; i++) {
      world.step(BALANCE.FIXED_DT, idleInput());
    }

    expect(barrel.intact).toBe(false);
    expect(e1.hp).toBeLessThan(e1.maxHp);
  });

  it('Sub-chefe da Fase 2 aparece na Arena 3 e é reconhecido por getActiveBoss()', () => {
    const world = new GameWorld({
      ...STAGE_2_FACTORY,
      arenas: [STAGE_2_FACTORY.arenas[2]],
    });
    expect(world.getActiveBoss()).toBeNull();

    // Avança até triggerX da arena 3 (26.5)
    world.player.x = 27.0;
    world.step(BALANCE.FIXED_DT, idleInput());

    const boss = world.getActiveBoss();
    expect(boss).not.toBeNull();
    expect(boss?.kind).toBe('subboss');
  });
});
