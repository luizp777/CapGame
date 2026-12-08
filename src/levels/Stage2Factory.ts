import { LevelDefinition } from './LevelTypes';

export const STAGE_2_FACTORY: LevelDefinition = {
  id: 'stage2',
  theme: 'factory',
  name: 'STAGE 2 — TESSERACT FOUNDRY',
  subtitle: 'Fábrica Subterrânea da Hydra',
  xMin: -8,
  xMax: 36,
  finishX: 34.5,
  introDialogue: [
    {
      speaker: 'PEGGY',
      name: 'AGENTE CARTER',
      text: 'Você entrou na linha de montagem de armas do Tesseract! Cuidado com os Soldados de Choque — use o Shield Bash para quebrar a guarda deles.',
    },
    {
      speaker: 'CAP',
      name: 'CAPITÃO AMÉRICA',
      text: 'Eles têm armaduras pesadas e bobinas de alta tensão... mas nada segura um golpe bem dado de Vibranium!',
    },
  ],
  arenas: [
    {
      id: 's2_arena_1',
      triggerX: 2.0,
      lockMinX: -4.5,
      lockMaxX: 9.0,
      enemies: [
        { kind: 'trooper', offsetX: 5.0, z: -1.1, slotSide: 1 },
        { kind: 'shock', offsetX: 6.2, z: 0.4, slotSide: 1 },
        { kind: 'gunner', offsetX: -4.8, z: -0.2, slotSide: -1 },
      ],
    },
    {
      id: 's2_arena_2',
      triggerX: 14.5,
      lockMinX: 8.0,
      lockMaxX: 21.5,
      enemies: [
        { kind: 'shock', offsetX: 5.0, z: -1.0, slotSide: 1 },
        { kind: 'heavy', offsetX: 6.0, z: 0.8, slotSide: -1 },
        { kind: 'gunner', offsetX: 6.5, z: -1.5, slotSide: 1 },
      ],
    },
    {
      id: 's2_arena_3_subboss',
      triggerX: 26.5,
      lockMinX: 20.0,
      lockMaxX: 34.5,
      enemies: [
        { kind: 'subboss', offsetX: 5.5, z: 0.0, slotSide: 1 },
        { kind: 'trooper', offsetX: -5.0, z: -1.2, slotSide: -1 },
        { kind: 'trooper', offsetX: -5.0, z: 1.2, slotSide: -1 },
      ],
    },
  ],
  crates: [
    { id: 's2_b1', x: 3.5, z: 0.2, drop: 'intel', explosive: true },
    { id: 's2_c1', x: 9.5, z: -1.6, drop: 'ration' },
    { id: 's2_b2', x: 16.0, z: 0.3, drop: 'battery', explosive: true },
    { id: 's2_c2', x: 22.0, z: 1.6, drop: 'ration' },
    { id: 's2_b3', x: 28.5, z: -1.1, drop: 'battery', explosive: true },
  ],
  hazards: [
    { id: 'coil_1', x: 5.5, z: -0.8, offsetSec: 1.0 },
    { id: 'coil_2', x: 15.0, z: 0.9, offsetSec: 2.2 },
    { id: 'coil_3', x: 26.0, z: 0.0, offsetSec: 0.5 },
  ],
};
