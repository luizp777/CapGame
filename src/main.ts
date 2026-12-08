import { AssetLoader } from './assets/AssetLoader';
import { MusicSequencer } from './audio/MusicSequencer';
import { SoundManager } from './audio/SoundManager';
import { BALANCE, DifficultyLevel } from './config/balance';
import { GameLoop } from './engine/GameLoop';
import { HapticsManager } from './engine/Haptics';
import { InputManager } from './engine/InputManager';
import { BOSS_RUSH_STAGE } from './levels/BossRushStage';
import { LevelDefinition } from './levels/LevelTypes';
import { STAGE_1_SNOW } from './levels/Stage1Snow';
import { STAGE_2_FACTORY } from './levels/Stage2Factory';
import { STAGE_3_VALKYRIE } from './levels/Stage3Valkyrie';
import { CameraController } from './render/CameraController';
import { DebugOverlay3D } from './render/DebugOverlay3D';
import { WorldView } from './render/EntityView';
import { ParticleSystem } from './render/ParticleSystem';
import { RendererHD2D } from './render/RendererHD2D';
import { StageBuilder } from './render/StageBuilder';
import { GameWorld } from './sim/GameWorld';
import { DialogueBox } from './ui/DialogueBox';
import { HUD } from './ui/HUD';
import { Menus, applySettingsToSystems } from './ui/Menus';
import { OnboardingPrompts } from './ui/OnboardingPrompts';
import { computeStageRank, isMobileViewport, loadSettings } from './ui/Storage';
import { TouchControls } from './ui/TouchControls';

const wrapper = document.getElementById('viewport-wrapper');
const container = document.getElementById('game-container');
if (!container || !wrapper) {
  throw new Error('Container #game-container ou #viewport-wrapper não encontrado.');
}

const CAMPAIGN: LevelDefinition[] = [
  STAGE_1_SNOW,
  STAGE_2_FACTORY,
  STAGE_3_VALKYRIE,
];

const settings = loadSettings();
const assets = new AssetLoader();
const sound = new SoundManager();
const music = new MusicSequencer(sound);
const haptics = new HapticsManager();
const rendererHD2D = new RendererHD2D(container);
const stageBuilder = new StageBuilder();
const cameraCtrl = new CameraController();
const particles = new ParticleSystem(rendererHD2D.scene);
const debugOverlay = new DebugOverlay3D(rendererHD2D.scene);

let stageIndex = 0;
let isBossRush = false;
let currentDifficulty: DifficultyLevel = settings.difficulty;
let world = new GameWorld(CAMPAIGN[0], currentDifficulty);
stageBuilder.buildStage(rendererHD2D.scene, assets, CAMPAIGN[0]);
const worldView = new WorldView(rendererHD2D.scene, assets);

const hud = new HUD(container);
hud.setVisible(false);

const onboarding = new OnboardingPrompts(wrapper);
onboarding.setVisible(false);

const dialogue = new DialogueBox(wrapper);

let gameActive = false;

const togglePauseAction = () => {
  if (dialogue.active) return;
  if (menus.mode === 'PLAYING' && gameActive) {
    gameActive = false;
    music.stop();
    touchControls.setGameplayVisible(false);
    menus.showPause();
  } else if (menus.mode === 'PAUSE') {
    menus.hide();
    gameActive = true;
    touchControls.setGameplayVisible(true);
    music.start(getCurrentBpm(), world.level.theme);
  }
};

const touchControls = new TouchControls(wrapper, {
  onPause: togglePauseAction,
  onTouchActivity: () => {
    sound.unlock();
    input.notifyTouchActive();
  },
});

worldView.reduceFlashes = settings.reduceFlashes;

const getCurrentBpm = (): number => {
  if (world.redSkull?.phase === 2) return 168;
  if (world.level.theme === 'valkyrie') return 148;
  if (world.level.theme === 'factory') return 142;
  return 136;
};

const loadLevel = (
  level: LevelDefinition,
  difficulty: DifficultyLevel,
  carryScore = 0,
  bossRushMode = false
) => {
  isBossRush = bossRushMode;
  currentDifficulty = difficulty;
  worldView.clearDynamicViews();
  world = new GameWorld(level, difficulty);
  world.score = carryScore;
  stageBuilder.buildStage(rendererHD2D.scene, assets, level);
  cameraCtrl.currentX = 0;

  if (!bossRushMode && stageIndex === 0) {
    onboarding.reset();
    onboarding.setVisible(true);
  } else {
    onboarding.setVisible(false);
  }

  hud.setVisible(true);
  touchControls.setGameplayVisible(true);
  gameActive = true;

  const theme = level.theme;
  const bpm = theme === 'factory' ? 142 : theme === 'valkyrie' ? 148 : 136;
  startDialogueWithTouchLock(level.introDialogue, () => {
    music.start(bpm, theme);
  });
};

const loadCampaignStage = (idx: number, difficulty: DifficultyLevel, carryScore = 0) => {
  stageIndex = idx;
  loadLevel(CAMPAIGN[idx], difficulty, carryScore, false);
};

function startDialogueWithTouchLock(
  lines: LevelDefinition['introDialogue'],
  onComplete: () => void
): void {
  if (lines.length === 0) {
    onComplete();
    return;
  }
  touchControls.setDialogueActive(true);
  dialogue.start(lines, () => {
    touchControls.setDialogueActive(false);
    onComplete();
  });
}

const menus = new Menus(wrapper, sound, settings, {
  onStartCampaign: (difficulty, startIdx = 0) => {
    loadCampaignStage(startIdx, difficulty, 0);
  },
  onStartBossRush: (difficulty) => {
    stageIndex = 0;
    loadLevel(BOSS_RUSH_STAGE, difficulty, 0, true);
  },
  onNextStage: () => {
    if (!isBossRush && stageIndex + 1 < CAMPAIGN.length) {
      loadCampaignStage(stageIndex + 1, currentDifficulty, world.score);
    } else {
      loadCampaignStage(0, currentDifficulty, 0);
    }
  },
  onResumeGame: () => {
    gameActive = true;
    touchControls.setGameplayVisible(true);
    music.start(getCurrentBpm(), world.level.theme);
  },
  onContinueGame: () => {
    world.player.alive = true;
    world.player.hp = world.player.maxHp;
    world.player.lives = BALANCE.CAP.STARTING_LIVES;
    world.player.continues -= 1;
    world.player.invincibleTimer = 2.0;
    gameActive = true;
    touchControls.setGameplayVisible(true);
    music.start(getCurrentBpm(), world.level.theme);
  },
  onQuitToTitle: () => {
    gameActive = false;
    music.stop();
    hud.setVisible(false);
    onboarding.setVisible(false);
    touchControls.setGameplayVisible(false);
    menus.showTitle();
  },
  onSettingsChanged: (newSettings) => {
    applySettingsToSystems(
      newSettings,
      sound,
      rendererHD2D,
      cameraCtrl,
      haptics,
      touchControls,
      input
    );
    worldView.reduceFlashes = newSettings.reduceFlashes;
  },
});

const input = new InputManager(
  {
    onToggleDebug: () => {
      debugOverlay.toggle();
    },
    onDebugClearWave: () => {
      if (debugOverlay.enabled && gameActive) world.debugClearWave();
    },
    onDebugNextStage: () => {
      if (debugOverlay.enabled && gameActive && !isBossRush) {
        const next = (stageIndex + 1) % CAMPAIGN.length;
        loadCampaignStage(next, currentDifficulty, world.score);
      }
    },
    onDebugFillSpecial: () => {
      if (debugOverlay.enabled && gameActive) {
        world.player.specialEnergy = BALANCE.CAP.MAX_SPECIAL;
      }
    },
    onDebugToggleInvincible: () => {
      if (debugOverlay.enabled && gameActive) {
        world.debugInvincible = !world.debugInvincible;
      }
    },
    onDialogueAdvance: () => {
      if (dialogue.active) {
        sound.unlock();
        dialogue.advance();
      }
    },
    onDialogueSkip: () => {
      if (dialogue.active) {
        dialogue.skip();
      }
    },
    onTogglePause: togglePauseAction,
  },
  settings.keyBindings
);

input.setTouchState(touchControls.state);
if (isMobileViewport() && settings.touchMode !== 'off') {
  input.notifyTouchActive();
}
applySettingsToSystems(
  settings,
  sound,
  rendererHD2D,
  cameraCtrl,
  haptics,
  touchControls,
  input
);

function processWorldEvents(): void {
  const events = world.consumeEvents();
  for (const ev of events) {
    switch (ev.kind) {
      case 'hit':
        sound.playSfx('hit');
        particles.spawnBurst(ev.x, ev.y, ev.z, 0xfde047, 7);
        if (ev.label) hud.spawnFloatingLabel(ev.label, 'gold');
        break;
      case 'guard_break':
        sound.playSfx('guard_break');
        haptics.trigger('medium');
        particles.spawnBurst(ev.x, ev.y, ev.z, 0xf97316, 14, 6);
        hud.spawnFloatingLabel(ev.label ?? 'GUARD BREAK!', 'gold');
        break;
      case 'explosion':
        sound.playSfx('explosion');
        haptics.trigger('heavy');
        particles.spawnBurst(ev.x, ev.y, ev.z, 0xf97316, 20, 8);
        particles.spawnBurst(ev.x, ev.y, ev.z, 0xfde047, 10, 6);
        hud.spawnFloatingLabel('BOOM!', 'red');
        break;
      case 'coil_zap':
      case 'beam_zap':
        sound.playSfx('shot');
        particles.spawnBurst(ev.x, ev.y, ev.z, 0x38bdf8, 12, 6);
        break;
      case 'boss_intro':
        if (world.level.bossIntroDialogue) {
          music.stop();
          startDialogueWithTouchLock(world.level.bossIntroDialogue, () => {
            music.start(150, 'valkyrie');
          });
        }
        break;
      case 'boss_phase2':
        sound.playSfx('charging_star');
        particles.spawnBurst(ev.x, ev.y, ev.z, 0x38bdf8, 22, 8);
        hud.spawnFloatingLabel(ev.label ?? 'TESSERACT!', 'cyan');
        if (world.level.bossPhase2Dialogue) {
          music.stop();
          startDialogueWithTouchLock(world.level.bossPhase2Dialogue, () => {
            music.start(168, 'valkyrie');
          });
        } else {
          music.start(168, 'valkyrie');
        }
        break;
      case 'boss_teleport':
        sound.playSfx('shield_throw');
        particles.spawnBurst(ev.x, ev.y, ev.z, 0x38bdf8, 12, 5);
        break;
      case 'boss_ko':
        sound.playSfx('explosion');
        particles.spawnBurst(ev.x, ev.y, ev.z, 0xfde047, 24, 9);
        hud.spawnFloatingLabel('K.O.!', 'gold');
        break;
      case 'shield_throw':
        sound.playSfx('shield_throw');
        break;
      case 'shield_ricochet':
        sound.playSfx('shield_clang');
        particles.spawnBurst(ev.x, ev.y, ev.z, 0x38bdf8, 10);
        hud.spawnFloatingLabel(ev.label ?? 'RICOCHET!', 'cyan');
        break;
      case 'shield_catch':
        sound.playSfx('shield_clang');
        break;
      case 'parry':
        sound.playSfx('parry');
        haptics.trigger('heavy');
        particles.spawnBurst(ev.x, ev.y, ev.z, 0xfde047, 14, 6);
        hud.spawnFloatingLabel('PARRY!', 'gold');
        break;
      case 'guard':
        sound.playSfx('guard');
        particles.spawnBurst(ev.x, ev.y, ev.z, 0x93c5fd, 6);
        if (ev.label) hud.spawnFloatingLabel(ev.label, 'cyan');
        break;
      case 'shot_fired':
        sound.playSfx('shot');
        break;
      case 'crate_break':
        sound.playSfx('crate');
        particles.spawnBurst(ev.x, ev.y, ev.z, 0x92400e, 12, 5);
        break;
      case 'pickup':
        sound.playSfx('pickup');
        if (ev.label) hud.spawnFloatingLabel(ev.label, 'green');
        break;
      case 'charging_star':
        sound.playSfx('charging_star');
        haptics.trigger('heavy');
        hud.spawnFloatingLabel('CHARGING STAR!', 'cyan');
        break;
      case 'domino':
      case 'juggle':
        sound.playSfx('hit');
        particles.spawnBurst(ev.x, ev.y, ev.z, 0xf97316, 10);
        if (ev.label) hud.spawnFloatingLabel(ev.label, 'gold');
        break;
      case 'arena_clear':
        hud.showGoBanner();
        break;
      case 'player_hurt':
        sound.playSfx('hurt');
        haptics.trigger('light');
        particles.spawnBurst(ev.x, ev.y, ev.z, 0xef4444, 8);
        break;
      case 'stage_clear': {
        gameActive = false;
        music.stop();
        touchControls.setGameplayVisible(false);
        const rank = computeStageRank(
          world.elapsedTime,
          world.damageTaken,
          world.maxCombo,
          world.parryCount
        );
        const hasNextStage = !isBossRush && stageIndex + 1 < CAMPAIGN.length;
        const isFinalVictory =
          (!isBossRush && stageIndex === CAMPAIGN.length - 1) || isBossRush;
        menus.showStageClear({
          stageId: world.level.id,
          stageName: world.level.name,
          hasNextStage,
          isFinalVictory,
          score: world.score,
          timeSec: world.elapsedTime,
          damageTaken: world.damageTaken,
          maxCombo: world.maxCombo,
          parries: world.parryCount,
          rank,
        });
        break;
      }
    }
  }
}

const loop = new GameLoop(
  (dt) => {
    if (!gameActive || dialogue.active) return;

    const snapshot = input.sampleAndConsume();
    world.step(dt, snapshot);
    processWorldEvents();

    if (!world.player.alive && menus.mode === 'PLAYING') {
      gameActive = false;
      music.stop();
      touchControls.setGameplayVisible(false);
      menus.showGameOver(world.player.continues, world.score);
    }
  },
  (frameDt) => {
    stageBuilder.update(frameDt);
    particles.update(frameDt);
    worldView.sync(world, particles);

    cameraCtrl.update(
      rendererHD2D.camera,
      world.player.x,
      world.bounds.xMin,
      world.bounds.xMax,
      world.screenShakeTimer,
      world.screenShakeIntensity,
      frameDt
    );
    rendererHD2D.updateLightTarget(cameraCtrl.currentX);
    debugOverlay.sync(world);
    rendererHD2D.render();

    if (gameActive && !dialogue.active) {
      hud.update(world, cameraCtrl.currentX, frameDt);
      touchControls.updateStatus({
        hasShield: world.player.hasShield,
        bashCooldownRatio: world.player.bashCooldownFrames / BALANCE.CAP.BASH_COOLDOWN_FRAMES,
        specialRatio: world.player.specialEnergy / BALANCE.CAP.MAX_SPECIAL,
        specialReady: world.player.specialEnergy >= BALANCE.CAP.MAX_SPECIAL,
      });
      if (!isBossRush && stageIndex === 0) {
        onboarding.update(world, input.activeDevice);
      }
    }
  }
);

loop.start();
