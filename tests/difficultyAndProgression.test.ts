import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/config/balance';
import { BOSS_RUSH_STAGE } from '../src/levels/BossRushStage';
import { STAGE_1_SNOW } from '../src/levels/Stage1Snow';
import { GameWorld } from '../src/sim/GameWorld';
import { computeStageRank } from '../src/ui/Storage';
import { idleInput } from './captainAndShield.test';

describe('Marco 5: Dificuldades, Boss Rush & Ranking', () => {
  it('aplica multiplicadores corretos de HP e Parry para Recruta vs Super-Soldado', () => {
    const recruit = new GameWorld(STAGE_1_SNOW, 'recruit');
    const superSoldier = new GameWorld(STAGE_1_SNOW, 'super_soldier');

    expect(recruit.player.maxHp).toBeGreaterThan(superSoldier.player.maxHp);
    expect(recruit.player.parryBonusFrames).toBe(3);
    expect(superSoldier.player.parryBonusFrames).toBe(0);
  });

  it('Boss Rush inicia com Sub-chefe e depois chama o Caveira Vermelha', () => {
    const world = new GameWorld(BOSS_RUSH_STAGE, 'avenger');
    world.player.x = 0;
    world.step(BALANCE.FIXED_DT, idleInput());

    const firstBoss = world.getActiveBoss();
    expect(firstBoss?.kind).toBe('subboss');

    // Derrota o Sub-chefe
    world.debugClearWave();
    world.step(BALANCE.FIXED_DT, idleInput());
    // Próximo frame ativa a segunda onda do Boss Rush (Caveira Vermelha)
    world.step(BALANCE.FIXED_DT, idleInput());

    const finalBoss = world.getActiveBoss();
    expect(finalBoss?.kind).toBe('redskull');
  });

  it('calcula Ranking S/A/B/C corretamente baseado em desempenho', () => {
    expect(computeStageRank(60, 0, 10, 4)).toBe('S');
    expect(computeStageRank(90, 100, 3, 1)).toBe('A');
    expect(computeStageRank(150, 200, 1, 0)).toBe('C');
  });
});
