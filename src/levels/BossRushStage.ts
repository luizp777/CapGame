import { LevelDefinition } from './LevelTypes';

export const BOSS_RUSH_STAGE: LevelDefinition = {
  id: 'boss_rush',
  theme: 'valkyrie',
  name: 'BOSS RUSH — HYDRA COMMAND',
  subtitle: 'Confronto Direto: Sub-Chefe & Caveira Vermelha',
  xMin: -6,
  xMax: 12,
  finishX: 10.5,
  introDialogue: [
    {
      speaker: 'CAP',
      name: 'CAPITÃO AMÉRICA',
      text: 'Sem distrações. Hora de enfrentar a liderança da Hydra frente a frente!',
    },
  ],
  arenas: [
    {
      id: 'br_subboss',
      triggerX: -1.0,
      lockMinX: -6,
      lockMaxX: 12,
      enemies: [{ kind: 'subboss', offsetX: 4.5, z: 0, slotSide: -1 }],
    },
    {
      id: 'br_redskull',
      triggerX: -1.0,
      lockMinX: -6,
      lockMaxX: 12,
      enemies: [{ kind: 'redskull', offsetX: 4.5, z: 0, slotSide: -1 }],
    },
  ],
  crates: [
    { id: 'br_c1', x: -4.5, z: -1.5, drop: 'ration' },
    { id: 'br_c2', x: 9.5, z: 1.5, drop: 'battery' },
  ],
};
