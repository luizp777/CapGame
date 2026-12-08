import { BALANCE } from '../config/balance';
import { Box25D } from './Collision25D';
import { Facing } from './entities/Entity';

/**
 * Disparo de energia do Tesseract disparado por atiradores da Hydra.
 * Pode ser refletido de volta por um Parry Perfeito do Capitão!
 */
export class EnergyProjectile {
  public readonly id: string;
  public active = true;
  public reflected = false;
  public readonly isChargedOrb: boolean;
  public x: number;
  public y: number;
  public z: number;
  public vx: number;
  public damage: number;
  public ownerId: string;
  private lifetime = 3.5;

  constructor(
    id: string,
    ownerId: string,
    x: number,
    y: number,
    z: number,
    facing: Facing,
    isChargedOrb = false
  ) {
    this.id = id;
    this.ownerId = ownerId;
    this.isChargedOrb = isChargedOrb;
    this.x = x;
    this.y = y;
    this.z = z;
    this.vx = facing * (isChargedOrb ? BALANCE.ENERGY_SHOT.SPEED * 0.85 : BALANCE.ENERGY_SHOT.SPEED);
    this.damage = isChargedOrb ? BALANCE.ENEMIES.RED_SKULL.ORB_DAMAGE : BALANCE.ENERGY_SHOT.DAMAGE;
  }

  public reflect(newFacing: Facing): void {
    this.reflected = true;
    this.vx = newFacing * BALANCE.ENERGY_SHOT.REFLECT_SPEED;
    this.damage = BALANCE.ENERGY_SHOT.REFLECT_DAMAGE;
    this.lifetime = 2.5;
  }

  public getHitbox(): Box25D {
    const r = this.isChargedOrb ? BALANCE.ENERGY_SHOT.RADIUS * 1.8 : BALANCE.ENERGY_SHOT.RADIUS;
    const size = r * 2;
    return {
      x: this.x,
      y: this.y - r,
      z: this.z,
      width: size,
      height: size,
    };
  }

  public step(dt: number): void {
    if (!this.active) return;
    this.x += this.vx * dt;
    this.lifetime -= dt;
    if (this.lifetime <= 0) {
      this.active = false;
    }
  }
}
