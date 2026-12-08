import { BALANCE } from '../config/balance';

/**
 * GameLoop com acumulador Fixed Timestep (60Hz) para simulação determinística.
 */
export class GameLoop {
  private rafId: number | null = null;
  private lastTime = 0;
  private accumulator = 0;
  private readonly fixedStep: (dt: number) => void;
  private readonly renderFrame: (dt: number) => void;

  constructor(
    fixedStep: (dt: number) => void,
    renderFrame: (dt: number) => void
  ) {
    this.fixedStep = fixedStep;
    this.renderFrame = renderFrame;
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  public stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private tick = (now: number): void => {
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;

    // Clamp para evitar espiral da morte ao trocar de aba
    const frameDt = Math.min(rawDt, 0.1);
    this.accumulator += frameDt;

    while (this.accumulator >= BALANCE.FIXED_DT) {
      this.fixedStep(BALANCE.FIXED_DT);
      this.accumulator -= BALANCE.FIXED_DT;
    }

    this.renderFrame(frameDt);
    this.rafId = requestAnimationFrame(this.tick);
  };
}
