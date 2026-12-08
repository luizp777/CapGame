import { Box25D } from '../Collision25D';

export type Facing = 1 | -1;

export interface EntityState {
  id: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  facing: Facing;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  alive: boolean;
}

/**
 * Entidade base na simulação 2.5D pura (sem dependência de Three.js ou DOM).
 */
export class Entity implements EntityState {
  public id: string;
  public x = 0;
  public y = 0;
  public z = 0;
  public vx = 0;
  public vy = 0;
  public vz = 0;
  public facing: Facing = 1;
  public width: number;
  public height: number;
  public hp: number;
  public maxHp: number;
  public alive = true;

  constructor(id: string, width: number, height: number, maxHp: number) {
    this.id = id;
    this.width = width;
    this.height = height;
    this.maxHp = maxHp;
    this.hp = maxHp;
  }

  public get isGrounded(): boolean {
    return this.y <= 0.0001 && this.vy <= 0;
  }

  public getHurtbox(): Box25D {
    return {
      x: this.x,
      y: this.y,
      z: this.z,
      width: this.width,
      height: this.height,
    };
  }
}
