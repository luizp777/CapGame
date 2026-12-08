import { DifficultyLevel } from '../config/balance';
import { cloneKeyBindings, DEFAULT_KEY_BINDINGS, KeyBindings } from '../engine/InputBuffer';
import { ShakeMode } from '../render/CameraController';
import { GraphicsQuality } from '../render/RendererHD2D';
import { TouchControlStyle, TouchMode } from './TouchControls';

export type RankGrade = 'S' | 'A' | 'B' | 'C';

export interface UserSettings {
  sfxVolume: number;
  bgmVolume: number;
  sfxMuted: boolean;
  bgmMuted: boolean;
  quality: GraphicsQuality;
  shakeMode: ShakeMode;
  reduceFlashes: boolean;
  difficulty: DifficultyLevel;
  hapticsEnabled: boolean;
  touchMode: TouchMode;
  touchStyle: TouchControlStyle;
  touchScale: number;
  touchOpacity: number;
  touchLeftHanded: boolean;
  keyBindings: KeyBindings;
}

export interface ScoreRecord {
  score: number;
  rank: RankGrade;
  mode: string;
  date: string;
}

export interface ProgressionData {
  campaignCleared: boolean;
  stageRanks: Record<string, RankGrade>;
}

const SETTINGS_KEY = 'capgame_settings_v1';
const SCORES_KEY = 'capgame_scores_v1';
const PROGRESSION_KEY = 'capgame_progression_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  sfxVolume: 0.7,
  bgmVolume: 0.45,
  sfxMuted: false,
  bgmMuted: false,
  quality: 'high',
  shakeMode: 'normal',
  reduceFlashes: false,
  difficulty: 'avenger',
  hapticsEnabled: true,
  touchMode: 'auto',
  touchStyle: 'joystick',
  touchScale: 1.0,
  touchOpacity: 0.78,
  touchLeftHanded: false,
  keyBindings: cloneKeyBindings(DEFAULT_KEY_BINDINGS),
};

/** Detecta se o ambiente atual é um dispositivo mobile/touch de tela compacta. */
export function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const smallScreen = Math.min(window.innerWidth, window.innerHeight) <= 900;
  return coarse || (hasTouch && smallScreen);
}

/** Carrega as configurações de áudio, qualidade e conforto visual do `localStorage`. */
export function loadSettings(): UserSettings {
  const mobileDefaultQuality: GraphicsQuality = isMobileViewport() ? 'low' : 'high';
  const baseDefaults: UserSettings = {
    ...DEFAULT_SETTINGS,
    quality: mobileDefaultQuality,
  };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return baseDefaults;
    return { ...baseDefaults, ...JSON.parse(raw) };
  } catch {
    return baseDefaults;
  }
}

/** Persiste as configurações do usuário no `localStorage`. */
export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignora
  }
}

/** Carrega a lista dos 5 maiores recordes salvos localmente. */
export function loadHighScores(): ScoreRecord[] {
  try {
    const raw = localStorage.getItem(SCORES_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as ScoreRecord[];
  } catch {
    return [];
  }
}

/**
 * Registra uma nova pontuação no Top 5 High Scores local.
 *
 * @param score - Pontuação final obtida
 * @param rank - Classificação obtida (`S`, `A`, `B` ou `C`)
 * @param mode - Modo de jogo (`Campanha` ou `Boss Rush`)
 * @returns Lista atualizada com os 5 melhores placares
 */
export function saveHighScore(
  score: number,
  rank: RankGrade,
  mode = 'Campanha'
): ScoreRecord[] {
  const list = loadHighScores();
  list.push({
    score,
    rank,
    mode,
    date: new Date().toLocaleDateString('pt-BR'),
  });
  list.sort((a, b) => b.score - a.score);
  const top5 = list.slice(0, 5);
  try {
    localStorage.setItem(SCORES_KEY, JSON.stringify(top5));
  } catch {
    // Ignora
  }
  return top5;
}

export function loadProgression(): ProgressionData {
  try {
    const raw = localStorage.getItem(PROGRESSION_KEY);
    if (!raw) return { campaignCleared: false, stageRanks: {} };
    return JSON.parse(raw) as ProgressionData;
  } catch {
    return { campaignCleared: false, stageRanks: {} };
  }
}

const RANK_ORDER: Record<RankGrade, number> = { S: 4, A: 3, B: 2, C: 1 };

export function saveStageProgress(
  stageId: string,
  rank: RankGrade,
  clearedCampaign = false
): ProgressionData {
  const prog = loadProgression();
  const prev = prog.stageRanks[stageId];
  if (!prev || RANK_ORDER[rank] > RANK_ORDER[prev]) {
    prog.stageRanks[stageId] = rank;
  }
  if (clearedCampaign) {
    prog.campaignCleared = true;
  }
  try {
    localStorage.setItem(PROGRESSION_KEY, JSON.stringify(prog));
  } catch {
    // Ignora
  }
  return prog;
}

/**
 * Calcula o ranking de desempenho (`S/A/B/C`) ao concluir uma fase.
 *
 * @param elapsedSec - Tempo gasto na fase em segundos
 * @param damageTaken - Total de dano recebido pelo jogador
 * @param maxCombo - Maior sequência de hits alcançada
 * @param parries - Quantidade de Parries Perfeitos executados
 * @returns Grau de classificação (`S`, `A`, `B` ou `C`)
 */
export function computeStageRank(
  elapsedSec: number,
  damageTaken: number,
  maxCombo: number,
  parries: number
): RankGrade {
  let pts = 100;
  pts -= Math.min(45, Math.floor(damageTaken / 4));
  pts -= Math.max(0, Math.floor((elapsedSec - 75) / 4));
  pts += Math.min(20, maxCombo * 2);
  pts += Math.min(20, parries * 5);

  if (pts >= 95) return 'S';
  if (pts >= 75) return 'A';
  if (pts >= 55) return 'B';
  return 'C';
}
