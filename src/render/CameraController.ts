import * as THREE from 'three';
import { clamp } from '../sim/Collision25D';

export type ShakeMode = 'normal' | 'reduced' | 'off';

/**
 * Controla o acompanhamento da câmera, Arena Locks e Screen Shake (respeitando conforto visual).
 */
export class CameraController {
  public currentX = 0;
  public shakeMode: ShakeMode = 'normal';

  public update(
    camera: THREE.PerspectiveCamera,
    targetX: number,
    minX: number,
    maxX: number,
    shakeTimer: number,
    shakeIntensity: number,
    dt: number
  ): void {
    const deadzone = 1.2;
    let desiredX = this.currentX;

    if (targetX > this.currentX + deadzone) {
      desiredX = targetX - deadzone;
    } else if (targetX < this.currentX - deadzone) {
      desiredX = targetX + deadzone;
    }

    const camHalfSpan = 5.5;
    const clampedMin = Math.min(minX + camHalfSpan, maxX - camHalfSpan);
    const clampedMax = Math.max(minX + camHalfSpan, maxX - camHalfSpan);
    desiredX = clamp(desiredX, clampedMin, clampedMax);

    this.currentX += (desiredX - this.currentX) * Math.min(1, dt * 6.5);

    let sx = 0;
    let sy = 0;
    if (shakeTimer > 0 && this.shakeMode !== 'off') {
      const mult = this.shakeMode === 'reduced' ? 0.4 : 1.0;
      sx = (Math.random() - 0.5) * shakeIntensity * mult;
      sy = (Math.random() - 0.5) * shakeIntensity * mult;
    }

    camera.position.set(this.currentX + sx, 5.4 + sy, 13.5);
    camera.lookAt(this.currentX, 1.0, 0);
  }
}
