import { LevelDefinition } from './LevelTypes';

export const STAGE_1_SNOW: LevelDefinition = {
  id: 'stage1',
  theme: 'snow',
  name: 'STAGE 1 — HYDRA OUTPOST',
  subtitle: 'Alpes Austríacos, 1943',
  xMin: -8,
  xMax: 34,
  finishX: 32.5,
  introDialogue: [
    {
      speaker: 'PEGGY',
      name: 'AGENTE CARTER',
      text: 'Capitão, interceptamos transmissões da Hydra neste posto avançado nos Alpes. O Caveira Vermelha está extraindo energia do Tesseract.',
    },
    {
      speaker: 'CAP',
      name: 'CAPITÃO AMÉRICA',
      text: 'Entendido, Peggy. Vou abrir caminho pelas linhas da Hydra e cortar o suprimento deles antes que o dirigível decole!',
    },
  ],
  arenas: [
    {
      id: 'arena_1_gate',
      triggerX: 2.0,
      lockMinX: -4.5,
      lockMaxX: 8.5,
      enemies: [
        { kind: 'trooper', offsetX: 5.5, z: -0.9, slotSide: 1 },
        { kind: 'trooper', offsetX: 6.8, z: 1.0, slotSide: -1 },
        { kind: 'trooper', offsetX: -4.0, z: 0.1, slotSide: -1 },
      ],
    },
    {
      id: 'arena_2_trench',
      triggerX: 13.5,
      lockMinX: 7.0,
      lockMaxX: 20.0,
      enemies: [
        { kind: 'trooper', offsetX: 4.5, z: -1.2, slotSide: 1 },
        { kind: 'trooper', offsetX: 5.5, z: 1.2, slotSide: -1 },
        { kind: 'gunner', offsetX: 6.2, z: 0.0, slotSide: 1 },
      ],
    },
    {
      id: 'arena_3_fortress',
      triggerX: 25.0,
      lockMinX: 18.5,
      lockMaxX: 32.5,
      enemies: [
        { kind: 'trooper', offsetX: 5.0, z: -1.3, slotSide: 1 },
        { kind: 'trooper', offsetX: -5.2, z: 0.8, slotSide: -1 },
        { kind: 'gunner', offsetX: 6.5, z: -0.2, slotSide: 1 },
        { kind: 'gunner', offsetX: 6.5, z: 1.4, slotSide: 1 },
      ],
    },
  ],
  crates: [
    { id: 'c1', x: -2.5, z: -1.6, drop: 'intel' },
    { id: 'c2', x: 10.5, z: 1.6, drop: 'ration' },
    { id: 'c3', x: 21.5, z: -1.6, drop: 'battery' },
    { id: 'c4', x: 22.8, z: 1.5, drop: 'ration' },
  ],
};
