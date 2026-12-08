import { SoundManager } from './SoundManager';

export type MusicTheme = 'snow' | 'factory' | 'valkyrie';

/**
 * Sequenciador chiptune dinâmico em Web Audio API (Fase 1 Militar / Fase 2 Industrial Synth).
 */
export class MusicSequencer {
  private readonly sound: SoundManager;
  private timerId: number | null = null;
  private stepIndex = 0;
  private bpm = 136;
  private theme: MusicTheme = 'snow';

  private readonly snowLead = [
    293.66, 0, 293.66, 349.23, 440.0, 0, 392.0, 349.23,
    329.63, 0, 293.66, 329.63, 349.23, 0, 261.63, 0,
    293.66, 0, 440.0, 440.0, 523.25, 0, 440.0, 392.0,
    349.23, 329.63, 293.66, 0, 220.0, 0, 261.63, 0,
  ];

  private readonly snowBass = [
    146.83, 146.83, 0, 146.83, 110.0, 110.0, 0, 110.0,
    130.81, 130.81, 0, 130.81, 116.54, 116.54, 130.81, 0,
    146.83, 146.83, 0, 146.83, 174.61, 174.61, 0, 146.83,
    116.54, 130.81, 146.83, 0, 110.0, 0, 130.81, 0,
  ];

  private readonly factoryLead = [
    220.0, 0, 261.63, 0, 246.94, 220.0, 196.0, 0,
    220.0, 0, 329.63, 0, 293.66, 261.63, 246.94, 0,
    220.0, 261.63, 329.63, 0, 349.23, 329.63, 293.66, 0,
    246.94, 0, 196.0, 220.0, 164.81, 0, 196.0, 0,
  ];

  private readonly factoryBass = [
    110.0, 110.0, 110.0, 0, 98.0, 98.0, 98.0, 0,
    110.0, 110.0, 110.0, 0, 130.81, 130.81, 123.47, 0,
    110.0, 110.0, 110.0, 0, 146.83, 146.83, 130.81, 0,
    98.0, 98.0, 82.41, 0, 82.41, 0, 98.0, 0,
  ];

  private readonly valkyrieLead = [
    196.0, 0, 233.08, 293.66, 392.0, 0, 349.23, 311.13,
    293.66, 0, 233.08, 261.63, 293.66, 0, 196.0, 0,
    392.0, 0, 466.16, 466.16, 587.33, 0, 523.25, 466.16,
    440.0, 392.0, 349.23, 311.13, 293.66, 0, 196.0, 0,
  ];

  private readonly valkyrieBass = [
    98.0, 98.0, 196.0, 98.0, 77.78, 77.78, 155.56, 77.78,
    87.31, 87.31, 174.61, 87.31, 73.42, 73.42, 146.83, 73.42,
    98.0, 98.0, 196.0, 98.0, 116.54, 116.54, 233.08, 116.54,
    87.31, 87.31, 77.78, 77.78, 73.42, 0, 98.0, 0,
  ];

  constructor(sound: SoundManager) {
    this.sound = sound;
  }

  public start(bpm = 136, theme: MusicTheme = 'snow'): void {
    this.stop();
    this.bpm = bpm;
    this.theme = theme;
    this.stepIndex = 0;
    const stepMs = (60 / this.bpm / 2) * 1000;
    this.timerId = window.setInterval(() => this.tick(), stepMs);
  }

  public stop(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private tick(): void {
    const ctx = this.sound.ctx;
    const bgmGain = this.sound.bgmGain;
    if (!ctx || !bgmGain || this.sound.bgmMuted || this.sound.bgmVolume <= 0) return;
    if (ctx.state !== 'running') return;

    const now = this.ctxTime();
    const leads =
      this.theme === 'factory'
        ? this.factoryLead
        : this.theme === 'valkyrie'
          ? this.valkyrieLead
          : this.snowLead;
    const basses =
      this.theme === 'factory'
        ? this.factoryBass
        : this.theme === 'valkyrie'
          ? this.valkyrieBass
          : this.snowBass;
    const idx = this.stepIndex % leads.length;
    const lead = leads[idx];
    const bass = basses[idx];

    if (lead > 0) {
      this.playNote(
        ctx,
        bgmGain,
        lead,
        0.14,
        this.theme === 'snow' ? 'square' : 'sawtooth',
        0.14,
        now
      );
    }
    if (bass > 0) {
      this.playNote(ctx, bgmGain, bass, 0.16, 'triangle', 0.24, now);
    }

    this.stepIndex += 1;
  }

  private ctxTime(): number {
    return this.sound.ctx?.currentTime ?? 0;
  }

  private playNote(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    duration: number,
    type: OscillatorType,
    vol: number,
    startTime: number
  ): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    g.gain.setValueAtTime(vol, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(g);
    g.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration);
  }
}
