export type SfxKind =
  | 'hit'
  | 'shield_throw'
  | 'shield_clang'
  | 'parry'
  | 'guard'
  | 'shot'
  | 'crate'
  | 'pickup'
  | 'charging_star'
  | 'explosion'
  | 'guard_break'
  | 'hurt'
  | 'menu_move'
  | 'menu_select';

/**
 * Gerenciador de áudio retro (Web Audio API) com volumes/mute independentes de SFX e BGM.
 * Inicializa/resume o AudioContext apenas após a primeira interação do usuário.
 */
export class SoundManager {
  public ctx: AudioContext | null = null;
  public sfxVolume = 0.7;
  public bgmVolume = 0.45;
  public sfxMuted = false;
  public bgmMuted = false;
  private sfxGain: GainNode | null = null;
  public bgmGain: GainNode | null = null;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.sfxGain = this.ctx.createGain();
      this.bgmGain = this.ctx.createGain();
      this.sfxGain.connect(this.ctx.destination);
      this.bgmGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public applyVolumes(): void {
    if (this.sfxGain) {
      this.sfxGain.gain.value = this.sfxMuted ? 0 : this.sfxVolume;
    }
    if (this.bgmGain) {
      this.bgmGain.gain.value = this.bgmMuted ? 0 : this.bgmVolume;
    }
  }

  public playSfx(kind: SfxKind): void {
    if (!this.ctx || !this.sfxGain || this.sfxMuted || this.sfxVolume <= 0) return;

    const now = this.ctx.currentTime;

    switch (kind) {
      case 'hit':
        this.tone(180, 75, 0.08, 'square', 0.35, now);
        break;
      case 'shield_throw':
        this.tone(420, 680, 0.11, 'triangle', 0.28, now);
        break;
      case 'shield_clang':
        // Anel metálico de Vibranium
        this.tone(980, 1240, 0.14, 'sine', 0.35, now);
        this.tone(1480, 1320, 0.18, 'triangle', 0.2, now);
        break;
      case 'parry':
        // Som cristalino de Parry perfeito
        this.tone(880, 1760, 0.12, 'sine', 0.45, now);
        this.tone(1320, 2200, 0.18, 'triangle', 0.3, now + 0.04);
        break;
      case 'guard':
        this.tone(320, 180, 0.09, 'square', 0.25, now);
        break;
      case 'shot':
        this.tone(740, 260, 0.14, 'sawtooth', 0.22, now);
        break;
      case 'crate':
        this.tone(140, 50, 0.16, 'sawtooth', 0.35, now);
        break;
      case 'pickup':
        this.tone(523, 784, 0.09, 'square', 0.22, now);
        this.tone(784, 1046, 0.11, 'square', 0.22, now + 0.07);
        break;
      case 'charging_star':
        this.tone(260, 880, 0.28, 'sawtooth', 0.35, now);
        this.tone(520, 1040, 0.32, 'square', 0.25, now + 0.08);
        break;
      case 'explosion':
        this.tone(120, 32, 0.32, 'sawtooth', 0.45, now);
        this.tone(90, 28, 0.38, 'square', 0.3, now + 0.03);
        break;
      case 'guard_break':
        this.tone(540, 160, 0.2, 'sawtooth', 0.4, now);
        this.tone(900, 320, 0.16, 'square', 0.25, now);
        break;
      case 'hurt':
        this.tone(220, 95, 0.18, 'sawtooth', 0.35, now);
        break;
      case 'menu_move':
        this.tone(440, 520, 0.04, 'square', 0.15, now);
        break;
      case 'menu_select':
        this.tone(520, 780, 0.09, 'square', 0.22, now);
        break;
    }
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    startTime: number
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);

    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(startTime);
    osc.stop(startTime + duration);
  }
}
