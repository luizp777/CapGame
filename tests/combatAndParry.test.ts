import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/config/balance';
import { STAGE_1_SNOW } from '../src/levels/Stage1Snow';
import { EnergyProjectile } from '../src/sim/EnergyProjectile';
import { GameWorld } from '../src/sim/GameWorld';
import { HydraEnemy } from '../src/sim/entities/HydraEnemies';
import { idleInput } from './captainAndShield.test';

describe('Combate Completo: Ricochete, Parry, Attack Tokens & Dominó', () => {
  it('ricocheteia o escudo automaticamente em até 3 inimigos próximos', () => {
    const world = new GameWorld({ ...STAGE_1_SNOW, arenas: [] });
    const e1 = new HydraEnemy('e1', 'trooper', 2.0, 0);
    const e2 = new HydraEnemy('e2', 'trooper', 3.5, 1.0);
    const e3 = new HydraEnemy('e3', 'trooper', 4.5, -0.8);
    world.enemies.push(e1, e2, e3);

    world.step(BALANCE.FIXED_DT, { ...idleInput(), throwPressed: true });

    for (let i = 0; i < 150; i++) {
      world.step(BALANCE.FIXED_DT, idleInput());
      if (world.player.hasShield) break;
    }

    expect(e1.hp).toBeLessThan(e1.maxHp);
    expect(e2.hp).toBeLessThan(e2.maxHp);
    expect(e3.hp).toBeLessThan(e3.maxHp);
    expect(world.player.hasShield).toBe(true);
  });

  it('executa Parry Perfeito na janela de 150ms e reflete projétil da Hydra', () => {
    const world = new GameWorld({ ...STAGE_1_SNOW, arenas: [] });
    const gunner = new HydraEnemy('g1', 'gunner', 4.0, 0);
    world.enemies.push(gunner);

    const shot = new EnergyProjectile('s1', 'g1', 0.65, 0.9, 0, -1);
    world.projectiles.push(shot);

    // Ativa guarda (inicia janela de Parry)
    world.step(BALANCE.FIXED_DT, {
      ...idleInput(),
      guardPressed: true,
      guardHeld: true,
    });
    // Avança 2 frames ainda dentro da janela de 9 frames
    world.step(BALANCE.FIXED_DT, { ...idleInput(), guardHeld: true });
    world.step(BALANCE.FIXED_DT, { ...idleInput(), guardHeld: true });

    expect(world.parryCount).toBe(1);
    expect(shot.reflected).toBe(true);
    expect(shot.vx).toBeGreaterThan(0);

    // Simula o projétil refletido atingindo o atirador
    for (let i = 0; i < 40; i++) {
      world.step(BALANCE.FIXED_DT, idleInput());
    }

    expect(gunner.hp).toBeLessThan(gunner.maxHp);
  });

  it('limita atacantes simultâneos usando Attack Tokens', () => {
    const world = new GameWorld({ ...STAGE_1_SNOW, arenas: [] });
    for (let i = 0; i < 5; i++) {
      world.enemies.push(new HydraEnemy(`t${i}`, 'trooper', 0.8, 0));
    }

    for (let i = 0; i < 10; i++) {
      world.step(BALANCE.FIXED_DT, idleInput());
    }

    const attackersWithToken = world.enemies.filter((e) => e.hasAttackToken).length;
    expect(attackersWithToken).toBeLessThanOrEqual(BALANCE.ENEMIES.MAX_ATTACK_TOKENS);
  });

  it('arremessa inimigo agarrado e derruba outro inimigo em efeito dominó', () => {
    const world = new GameWorld({ ...STAGE_1_SNOW, arenas: [] });
    const e1 = new HydraEnemy('e1', 'trooper', 0.5, 0);
    const e2 = new HydraEnemy('e2', 'trooper', 2.2, 0);
    world.enemies.push(e1, e2);

    // Anda para direita até encostar e iniciar agarrão
    world.step(BALANCE.FIXED_DT, { ...idleInput(), moveX: 1 });
    expect(world.player.fsmState).toBe('GRAB');

    // Direção + Ataque para arremessar e1 contra e2
    world.step(BALANCE.FIXED_DT, { ...idleInput(), moveX: 1, attackPressed: true });

    for (let i = 0; i < 30; i++) {
      world.step(BALANCE.FIXED_DT, idleInput());
    }

    expect(e2.hp).toBeLessThan(e2.maxHp);
    expect(e2.fsmState === 'AIRBORNE' || e2.fsmState === 'DOWNED').toBe(true);
  });

  it('ativa Charging Star quando barra de especial está cheia', () => {
    const world = new GameWorld({ ...STAGE_1_SNOW, arenas: [] });
    world.player.specialEnergy = BALANCE.CAP.MAX_SPECIAL;

    world.step(BALANCE.FIXED_DT, { ...idleInput(), specialPressed: true });
    expect(world.player.fsmState).toBe('CHARGING_STAR');
    expect(world.player.specialEnergy).toBe(0);
    expect(world.player.isInvulnerable()).toBe(true);
  });
});
