import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/config/balance';
import { STAGE_1_SNOW } from '../src/levels/Stage1Snow';
import { PlayerInputSnapshot } from '../src/sim/entities/CaptainAmerica';
import { GameWorld } from '../src/sim/GameWorld';

export const idleInput = (): PlayerInputSnapshot => ({
  moveX: 0,
  moveZ: 0,
  jumpPressed: false,
  attackPressed: false,
  throwPressed: false,
  guardHeld: false,
  guardPressed: false,
  bashPressed: false,
  specialPressed: false,
});

describe('CaptainAmerica & ShieldProjectile (Simulação Pura)', () => {
  it('move o Capitão em X e Z respeitando os limites da faixa caminhável', () => {
    const world = new GameWorld({ ...STAGE_1_SNOW, xMin: -5, xMax: 5, arenas: [] });

    for (let i = 0; i < 120; i++) {
      world.step(BALANCE.FIXED_DT, {
        ...idleInput(),
        moveX: 1,
        moveZ: 1,
      });
    }

    expect(world.player.x).toBe(5);
    expect(world.player.z).toBe(BALANCE.LANE_Z_MAX);
    expect(world.player.facing).toBe(1);
  });

  it('executa pulo e aterrissa corretamente em Y = 0', () => {
    const world = new GameWorld({ ...STAGE_1_SNOW, arenas: [] });

    world.step(BALANCE.FIXED_DT, { ...idleInput(), jumpPressed: true });
    expect(world.player.fsmState).toBe('JUMP');
    expect(world.player.y).toBeGreaterThan(0);

    for (let i = 0; i < 90; i++) {
      world.step(BALANCE.FIXED_DT, idleInput());
    }

    expect(world.player.y).toBe(0);
    expect(world.player.fsmState).toBe('IDLE');
  });

  it('encadeia combo de 4 golpes quando attackPressed é bufferizado', () => {
    const world = new GameWorld({ ...STAGE_1_SNOW, arenas: [] });

    world.step(BALANCE.FIXED_DT, { ...idleInput(), attackPressed: true });
    expect(world.player.fsmState).toBe('ATTACK_1');

    world.step(BALANCE.FIXED_DT, { ...idleInput(), attackPressed: true });
    const totalJab =
      BALANCE.ATTACKS.JAB.startupFrames +
      BALANCE.ATTACKS.JAB.activeFrames +
      BALANCE.ATTACKS.JAB.recoveryFrames;

    for (let i = 0; i < totalJab; i++) {
      world.step(BALANCE.FIXED_DT, idleInput());
    }
    expect(world.player.fsmState).toBe('ATTACK_2');

    world.step(BALANCE.FIXED_DT, { ...idleInput(), attackPressed: true });
    const totalCross =
      BALANCE.ATTACKS.CROSS.startupFrames +
      BALANCE.ATTACKS.CROSS.activeFrames +
      BALANCE.ATTACKS.CROSS.recoveryFrames;
    for (let i = 0; i < totalCross; i++) {
      world.step(BALANCE.FIXED_DT, idleInput());
    }
    expect(world.player.fsmState).toBe('ATTACK_3');

    world.step(BALANCE.FIXED_DT, { ...idleInput(), attackPressed: true });
    const totalStrike =
      BALANCE.ATTACKS.SHIELD_STRIKE.startupFrames +
      BALANCE.ATTACKS.SHIELD_STRIKE.activeFrames +
      BALANCE.ATTACKS.SHIELD_STRIKE.recoveryFrames;
    for (let i = 0; i < totalStrike; i++) {
      world.step(BALANCE.FIXED_DT, idleInput());
    }
    expect(world.player.fsmState).toBe('ATTACK_4');
  });

  it('arremessa o escudo, remove da mão e recupera automaticamente após alcance máximo', () => {
    const world = new GameWorld({ ...STAGE_1_SNOW, arenas: [] });

    world.step(BALANCE.FIXED_DT, { ...idleInput(), throwPressed: true });
    expect(world.player.hasShield).toBe(false);
    expect(world.shield.active).toBe(true);
    expect(world.shield.state).toBe('OUTBOUND');

    for (let i = 0; i < 120; i++) {
      world.step(BALANCE.FIXED_DT, idleInput());
      if (world.player.hasShield) break;
    }

    expect(world.player.hasShield).toBe(true);
    expect(world.shield.active).toBe(false);
    expect(world.shield.state).toBe('IDLE');
  });
});
