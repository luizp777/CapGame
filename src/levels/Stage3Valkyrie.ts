import { LevelDefinition } from './LevelTypes';

export const STAGE_3_VALKYRIE: LevelDefinition = {
  id: 'stage3',
  theme: 'valkyrie',
  name: 'STAGE 3 — VALKYRIE AIRSHIP',
  subtitle: 'Convés Principal do Dirigível Valkyrie',
  xMin: -8,
  xMax: 34,
  finishX: 32.5,
  introDialogue: [
    {
      speaker: 'CAP',
      name: 'CAPITÃO AMÉRICA',
      text: 'Estou a bordo da Valkyrie! Se o Caveira Vermelha alcançar a cabine de comando, cidades inteiras serão destruídas.',
    },
  ],
  bossIntroDialogue: [
    {
      speaker: 'RED_SKULL',
      name: 'CAVEIRA VERMELHA',
      text: 'Capitão América! Admirável sua persistência... mas diante do poder do Tesseract, você não passa de uma relíquia!',
    },
    {
      speaker: 'CAP',
      name: 'CAPITÃO AMÉRICA',
      text: 'Eu posso fazer isso o dia todo, Schmidt. Entregue o Tesseract agora!',
    },
  ],
  bossPhase2Dialogue: [
    {
      speaker: 'RED_SKULL',
      name: 'CAVEIRA VERMELHA',
      text: 'CHEGA! Sinta a fúria cósmica do TESSERACT! Ninguém pode deter o futuro da HYDRA!',
    },
  ],
  arenas: [
    {
      id: 's3_arena_1_hangar',
      triggerX: 2.0,
      lockMinX: -4.5,
      lockMaxX: 9.0,
      enemies: [
        { kind: 'shock', offsetX: 5.0, z: -1.0, slotSide: 1 },
        { kind: 'gunner', offsetX: 6.2, z: 0.8, slotSide: 1 },
        { kind: 'trooper', offsetX: -4.8, z: 0.0, slotSide: -1 },
      ],
    },
    {
      id: 's3_arena_2_deck',
      triggerX: 14.0,
      lockMinX: 7.5,
      lockMaxX: 20.5,
      enemies: [
        { kind: 'heavy', offsetX: 5.2, z: 0.0, slotSide: 1 },
        { kind: 'shock', offsetX: -4.8, z: -1.0, slotSide: -1 },
        { kind: 'gunner', offsetX: 6.2, z: 1.2, slotSide: 1 },
      ],
    },
    {
      id: 's3_arena_3_redskull',
      triggerX: 25.0,
      lockMinX: 19.0,
      lockMaxX: 33.0,
      enemies: [{ kind: 'redskull', offsetX: 5.0, z: 0.0, slotSide: -1 }],
    },
  ],
  crates: [
    { id: 's3_c1', x: 10.2, z: -1.5, drop: 'ration' },
    { id: 's3_c2', x: 21.5, z: 1.5, drop: 'battery' },
    { id: 's3_c3', x: 22.8, z: -1.5, drop: 'ration' },
  ],
};
