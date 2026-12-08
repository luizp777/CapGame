import { InputDevice } from '../engine/InputManager';
import { GameWorld } from '../sim/GameWorld';

/**
 * Dicas contextuais na base da Fase 1 que alternam automaticamente entre Teclado e Gamepad.
 */
export class OnboardingPrompts {
  private readonly el: HTMLElement;
  private doneMove = false;
  private doneAttack = false;
  private doneThrow = false;
  private doneParryOrGuard = false;
  private doneBash = false;

  constructor(container: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'hq-onboarding';
    container.appendChild(this.el);
  }

  public reset(): void {
    this.doneMove = false;
    this.doneAttack = false;
    this.doneThrow = false;
    this.doneParryOrGuard = false;
    this.doneBash = false;
  }

  public setVisible(visible: boolean): void {
    this.el.style.display = visible ? 'block' : 'none';
  }

  public update(world: GameWorld, device: InputDevice = 'keyboard'): void {
    const cap = world.player;
    if (cap.fsmState === 'WALK') this.doneMove = true;
    if (cap.fsmState === 'ATTACK_1' || cap.fsmState === 'ATTACK_2') this.doneAttack = true;
    if (cap.fsmState === 'THROW_SHIELD') this.doneThrow = true;
    if (cap.fsmState === 'GUARD' || cap.fsmState === 'PARRY_FLASH') this.doneParryOrGuard = true;
    if (cap.fsmState === 'SHIELD_BASH') this.doneBash = true;

    const gp = device === 'gamepad';
    let msg = '';
    if (!this.doneMove) {
      msg = gp
        ? 'Use o [Analógico / D-Pad] para avançar na neve (eixo X e profundidade Z)'
        : 'Use [WASD / Setas] para avançar na neve (eixo X e profundidade Z)';
    } else if (!this.doneAttack) {
      msg = gp
        ? 'Pressione [X / Quadrado] repetidamente para Combo de 4 hits (4º hit lança no ar!)'
        : 'Pressione [J / Z] repetidamente para Combo de 4 hits (4º hit lança no ar!)';
    } else if (!this.doneThrow) {
      msg = gp
        ? 'Pressione [B / Círculo] para Arremessar o Escudo (ricocheteia em até 3 inimigos!)'
        : 'Pressione [L / C] para Arremessar o Escudo (ricocheteia em até 3 inimigos!)';
    } else if (!this.doneParryOrGuard) {
      msg = gp
        ? 'Segure [LB / L1] para Defender — aperte no instante do tiro (!) para PARRY REFLETOR!'
        : 'Segure [U / Shift] para Defender — aperte no instante do tiro (!) para PARRY REFLETOR!';
    } else if (!this.doneBash) {
      msg = gp
        ? 'Pressione [RB / R1] para Shield Bash! Com barra azul cheia, [Y / Triângulo] ativa CHARGING STAR!'
        : 'Pressione [I / V] para Shield Bash! Quando a barra azul encher, [O / Q] ativa CHARGING STAR!';
    }

    if (msg) {
      this.el.textContent = msg;
      this.el.style.display = 'block';
    } else {
      this.el.style.display = 'none';
    }
  }
}
