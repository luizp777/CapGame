import { generatePortraitDataUrl } from '../assets/PixelSpriteGen';
import { BALANCE } from '../config/balance';
import { GameWorld } from '../sim/GameWorld';

interface FloatingText {
  el: HTMLDivElement;
  life: number;
}

/**
 * HUD estilo HQ Clássica 1943 + Arcade 16-bit (Capcom CPS-2).
 */
export class HUD {
  private readonly root: HTMLElement;
  private readonly hpFill: HTMLElement;
  private readonly hpTrail: HTMLElement;
  private readonly spFill: HTMLElement;
  private readonly livesEl: HTMLElement;
  private readonly shieldStatusEl: HTMLElement;
  private readonly dashStatusEl: HTMLElement;
  private readonly scoreEl: HTMLElement;
  private readonly comboBox: HTMLElement;
  private readonly comboCountEl: HTMLElement;
  private readonly targetPanel: HTMLElement;
  private readonly targetNameEl: HTMLElement;
  private readonly targetHpFill: HTMLElement;
  private readonly goBanner: HTMLElement;
  private readonly leftArrow: HTMLElement;
  private readonly rightArrow: HTMLElement;
  private readonly floatLayer: HTMLElement;

  private trailHpRatio = 1;
  private goTimer = 0;
  private floatingTexts: FloatingText[] = [];

  constructor(container: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'hq-hud';
    this.root.innerHTML = `
      <div class="hq-hud-top">
        <div class="hq-cap-card">
          <img class="hq-portrait-img" id="hq-cap-portrait" src="./assets/portraits/cap.png" alt="Cap" />
          <div class="hq-bars">
            <div class="hq-row">
              <span class="hq-name">CAPTAIN AMERICA</span>
              <span class="hq-lives" id="hq-lives">♥♥♥</span>
            </div>
            <div class="hq-bar-track">
              <div class="hq-bar-trail" id="hq-hp-trail"></div>
              <div class="hq-bar-hp" id="hq-hp"></div>
            </div>
            <div class="hq-bar-track hq-sp-track">
              <div class="hq-bar-sp" id="hq-sp"></div>
            </div>
            <div class="hq-pills">
              <span class="hq-pill" id="hq-shield">ESCUDO: PRONTO</span>
              <span class="hq-pill" id="hq-dash">BASH: PRONTO</span>
            </div>
          </div>
        </div>

        <div class="hq-target-card" id="hq-target-card" style="display:none">
          <div class="hq-target-name" id="hq-target-name">HYDRA TROOPER</div>
          <div class="hq-bar-track hq-target-track">
            <div class="hq-bar-enemy" id="hq-target-hp"></div>
          </div>
        </div>

        <div class="hq-score-card">
          <div class="hq-score-label">SCORE</div>
          <div class="hq-score-val" id="hq-score">000000</div>
          <div class="hq-combo" id="hq-combo" style="display:none">
            <span id="hq-combo-num">0</span> HITS!
          </div>
        </div>
      </div>

      <div class="hq-go-banner" id="hq-go" style="display:none">GO! ➔</div>
      <div class="hq-arrow hq-arrow-left" id="hq-arrow-l" style="display:none">◀ INIMIGO</div>
      <div class="hq-arrow hq-arrow-right" id="hq-arrow-r" style="display:none">INIMIGO ▶</div>
      <div class="hq-float-layer" id="hq-float-layer"></div>
    `;
    container.appendChild(this.root);

    this.hpFill = this.root.querySelector('#hq-hp')!;
    this.hpTrail = this.root.querySelector('#hq-hp-trail')!;
    this.spFill = this.root.querySelector('#hq-sp')!;
    this.livesEl = this.root.querySelector('#hq-lives')!;
    this.shieldStatusEl = this.root.querySelector('#hq-shield')!;
    this.dashStatusEl = this.root.querySelector('#hq-dash')!;
    this.scoreEl = this.root.querySelector('#hq-score')!;
    this.comboBox = this.root.querySelector('#hq-combo')!;
    this.comboCountEl = this.root.querySelector('#hq-combo-num')!;
    this.targetPanel = this.root.querySelector('#hq-target-card')!;
    this.targetNameEl = this.root.querySelector('#hq-target-name')!;
    this.targetHpFill = this.root.querySelector('#hq-target-hp')!;
    this.goBanner = this.root.querySelector('#hq-go')!;
    this.leftArrow = this.root.querySelector('#hq-arrow-l')!;
    this.rightArrow = this.root.querySelector('#hq-arrow-r')!;
    this.floatLayer = this.root.querySelector('#hq-float-layer')!;

    const capPortrait = this.root.querySelector('#hq-cap-portrait') as HTMLImageElement | null;
    if (capPortrait) {
      capPortrait.onerror = () => {
        capPortrait.onerror = null;
        capPortrait.src = generatePortraitDataUrl('CAP');
      };
    }
  }

  public setVisible(visible: boolean): void {
    this.root.style.display = visible ? 'flex' : 'none';
    if (!visible) {
      this.goTimer = 0;
      this.goBanner.style.display = 'none';
      for (const ft of this.floatingTexts) ft.el.remove();
      this.floatingTexts = [];
    }
  }

  public showGoBanner(): void {
    this.goTimer = 2.0;
  }

  public spawnFloatingLabel(text: string, variant: 'gold' | 'cyan' | 'green' | 'red' = 'gold'): void {
    const el = document.createElement('div');
    el.className = `hq-float-text hq-float-${variant}`;
    el.textContent = text;
    el.style.left = `${44 + (Math.random() - 0.5) * 14}%`;
    el.style.top = `${38 + (Math.random() - 0.5) * 10}%`;
    this.floatLayer.appendChild(el);
    this.floatingTexts.push({ el, life: 0.9 });
  }

  public update(world: GameWorld, cameraX: number, dt: number): void {
    const cap = world.player;
    const hpRatio = Math.max(0, cap.hp / cap.maxHp);
    this.trailHpRatio += (hpRatio - this.trailHpRatio) * Math.min(1, dt * 4);

    this.hpFill.style.width = `${hpRatio * 100}%`;
    this.hpTrail.style.width = `${Math.max(hpRatio, this.trailHpRatio) * 100}%`;

    const spRatio = Math.max(0, cap.specialEnergy / BALANCE.CAP.MAX_SPECIAL);
    this.spFill.style.width = `${spRatio * 100}%`;
    this.spFill.classList.toggle('ready', cap.specialEnergy >= BALANCE.CAP.MAX_SPECIAL);

    this.livesEl.textContent = '★'.repeat(Math.max(0, cap.lives));

    this.shieldStatusEl.textContent = cap.hasShield ? 'ESCUDO: EM MÃO' : 'ESCUDO: EM VOO';
    this.shieldStatusEl.classList.toggle('off', !cap.hasShield);

    this.dashStatusEl.textContent =
      cap.bashCooldownFrames === 0 ? 'BASH: PRONTO' : 'BASH: RECARGA';
    this.dashStatusEl.classList.toggle('off', cap.bashCooldownFrames > 0);

    this.scoreEl.textContent = String(world.score).padStart(6, '0');

    if (world.comboCount >= 2) {
      this.comboBox.style.display = 'block';
      this.comboCountEl.textContent = String(world.comboCount);
    } else {
      this.comboBox.style.display = 'none';
    }

    // Mini-barra do último inimigo atingido ou Barra de Chefe/Sub-chefe
    const boss = world.getActiveBoss();
    const target = boss ?? world.getLastHitEnemy();
    if (target) {
      this.targetPanel.style.display = 'block';
      if (target.kind === 'redskull') {
        this.targetNameEl.textContent =
          target.phase === 2
            ? 'CAVEIRA VERMELHA — PODER DO TESSERACT'
            : 'CAVEIRA VERMELHA — FASE 1';
      } else {
        const labelMap: Record<string, string> = {
          trooper: 'HYDRA TROOPER',
          gunner: 'HYDRA TESSERACT GUNNER',
          shock: 'HYDRA SHOCK UNIT',
          heavy: 'HYDRA HEAVY BRUTE',
          subboss: 'SUB-CHEFE: HYDRA EXO-FLAMMENWERFER',
        };
        this.targetNameEl.textContent = labelMap[target.kind] ?? 'HYDRA';
      }
      this.targetHpFill.style.width = `${Math.max(0, (target.hp / target.maxHp) * 100)}%`;
      this.targetPanel.classList.toggle('is-boss', Boolean(boss));
    } else {
      this.targetPanel.style.display = 'none';
    }

    // Banner GO!
    if (this.goTimer > 0) {
      this.goTimer -= dt;
      this.goBanner.style.display = Math.floor(this.goTimer * 6) % 2 === 0 ? 'block' : 'none';
    } else {
      this.goBanner.style.display = 'none';
    }

    // Setas de inimigos fora da câmera
    const halfView = 6.8;
    let hasLeft = false;
    let hasRight = false;
    for (const e of world.enemies) {
      if (!e.alive) continue;
      if (e.x < cameraX - halfView) hasLeft = true;
      if (e.x > cameraX + halfView) hasRight = true;
    }
    this.leftArrow.style.display = hasLeft ? 'block' : 'none';
    this.rightArrow.style.display = hasRight ? 'block' : 'none';

    // Textos flutuantes
    for (const ft of this.floatingTexts) {
      ft.life -= dt;
      ft.el.style.opacity = String(Math.max(0, ft.life / 0.9));
      ft.el.style.transform = `translateY(${(0.9 - ft.life) * -36}px)`;
    }
    this.floatingTexts = this.floatingTexts.filter((ft) => {
      if (ft.life <= 0) {
        ft.el.remove();
        return false;
      }
      return true;
    });
  }
}
