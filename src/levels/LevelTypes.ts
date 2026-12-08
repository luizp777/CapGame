import { EnemyKind } from '../sim/entities/HydraEnemies';
import { PickupKind } from '../sim/entities/Destructible';

/** Tema visual do cenário 3D utilizado pelo `StageBuilder`. */
export type StageTheme = 'snow' | 'factory' | 'valkyrie';

/** Especificação de spawn de um inimigo ou chefe dentro de uma arena. */
export interface EnemySpawnSpec {
  kind: EnemyKind | 'redskull';
  offsetX: number;
  z: number;
  slotSide?: 1 | -1;
}

export interface ArenaLockSpec {
  id: string;
  triggerX: number;
  lockMinX: number;
  lockMaxX: number;
  enemies: EnemySpawnSpec[];
}

export interface CrateSpawnSpec {
  id: string;
  x: number;
  z: number;
  drop: PickupKind;
  explosive?: boolean;
}

export interface HazardSpawnSpec {
  id: string;
  x: number;
  z: number;
  offsetSec?: number;
}

export interface DialogueLine {
  speaker: 'CAP' | 'PEGGY' | 'RED_SKULL';
  name: string;
  text: string;
}

/** Definição declarativa (data-driven) de uma fase completa da campanha ou Boss Rush. */
export interface LevelDefinition {
  id: string;
  theme: StageTheme;
  name: string;
  subtitle: string;
  xMin: number;
  xMax: number;
  finishX: number;
  introDialogue: DialogueLine[];
  bossIntroDialogue?: DialogueLine[];
  bossPhase2Dialogue?: DialogueLine[];
  arenas: ArenaLockSpec[];
  crates: CrateSpawnSpec[];
  hazards?: HazardSpawnSpec[];
}
