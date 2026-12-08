import { BALANCE } from '../config/balance';
import { Box25D } from './Collision25D';
import { Facing } from './entities/Entity';

export type ShieldState = 'IDLE' | 'OUTBOUND' | 'RICOCHET' | 'RETURNING';

export interface RicochetCandidate {
  id: string;
  x: number;
  y: number;
  z: number;
  alive: boolean;
}

/**
 * Física do escudo arremessado na simulação pura:
 * ida -> até 2 ricochetes automáticos (3 alvos) -> retorno em arco ao Capitão.
 */
export class ShieldProjectile {
  public active = false;
  public state: ShieldState = 'IDLE';
  public x = 0;
  public y = 0;
  public z = 0;
  public vx = 0;
  public vy = 0;
  public vz = 0;
  public startX = 0;
  public facing: Facing = 1;
  public spinAngle = 0;
  public hitTargetIds = new Set<string>();
  public ricochetsRemaining: number = BALANCE.SHIELD.MAX_RICOCHETS;
  public ricochetTargetId: string | null = null;
  private ricochetTargetPos = { x: 0, y: 0.85, z: 0 };

  public launch(originX: number, originY: number, originZ: number, facing: Facing): void {
    this.active = true;
    this.state = 'OUTBOUND';
    this.facing = facing;
    this.x = originX + facing * 0.55;
    this.y = originY + 0.85;
    this.z = originZ;
    this.startX = this.x;
    this.vx = facing * BALANCE.SHIELD.SPEED;
    this.vy = 0;
    this.vz = 0;
    this.spinAngle = 0;
    this.hitTargetIds.clear();
    this.ricochetsRemaining = BALANCE.SHIELD.MAX_RICOCHETS;
    this.ricochetTargetId = null;
  }

  public hasHit(targetId: string): boolean {
    return this.hitTargetIds.has(targetId);
  }

  /**
   * Registra acerto em um alvo e tenta redirecionar para o próximo alvo mais próximo.
   * Se não houver alvos ou acabarem os ricochetes, entra em RETURNING.
   */
  public onHitTarget(
    hitId: string,
    candidates: RicochetCandidate[]
  ): void {
    this.hitTargetIds.add(hitId);
    this.ricochetTargetId = null;

    if (this.ricochetsRemaining <= 0) {
      this.state = 'RETURNING';
      return;
    }

    let best: RicochetCandidate | null = null;
    let bestDist: number = BALANCE.SHIELD.RICOCHET_SEARCH_RADIUS;

    for (const c of candidates) {
      if (!c.alive || this.hitTargetIds.has(c.id)) continue;
      const d = Math.hypot(c.x - this.x, c.z - this.z);
      if (d <= bestDist) {
        bestDist = d;
        best = c;
      }
    }

    if (best) {
      this.ricochetsRemaining -= 1;
      this.state = 'RICOCHET';
      this.ricochetTargetId = best.id;
      this.ricochetTargetPos = { x: best.x, y: best.y + 0.85, z: best.z };
    } else {
      this.state = 'RETURNING';
    }
  }

  public forceReturn(): void {
    if (this.active && this.state !== 'RETURNING') {
      this.state = 'RETURNING';
      this.ricochetTargetId = null;
    }
  }

  public getHitbox(): Box25D {
    const size = BALANCE.SHIELD.RADIUS * 2;
    return {
      x: this.x,
      y: this.y - BALANCE.SHIELD.RADIUS,
      z: this.z,
      width: size,
      height: size,
    };
  }

  /**
   * Atualiza posição do escudo e retorna true se o Capitão o recuperou neste frame.
   */
  public step(
    dt: number,
    ownerX: number,
    ownerY: number,
    ownerZ: number,
    candidates: RicochetCandidate[] = []
  ): boolean {
    if (!this.active) return false;

    this.spinAngle += dt * 26;

    if (this.state === 'OUTBOUND') {
      this.x += this.vx * dt;
      if (Math.abs(this.x - this.startX) >= BALANCE.SHIELD.MAX_RANGE_X) {
        this.state = 'RETURNING';
      }
      return false;
    }

    if (this.state === 'RICOCHET') {
      const liveTarget = candidates.find(
        (c) => c.id === this.ricochetTargetId && c.alive
      );
      if (liveTarget) {
        this.ricochetTargetPos = {
          x: liveTarget.x,
          y: liveTarget.y + 0.85,
          z: liveTarget.z,
        };
      } else {
        this.state = 'RETURNING';
        this.ricochetTargetId = null;
      }

      if (this.state === 'RICOCHET') {
        const dx = this.ricochetTargetPos.x - this.x;
        const dy = this.ricochetTargetPos.y - this.y;
        const dz = this.ricochetTargetPos.z - this.z;
        const dist = Math.hypot(dx, dy, dz);

        if (dist <= 0.25) {
          this.state = 'RETURNING';
        } else {
          const speed = BALANCE.SHIELD.RETURN_SPEED;
          this.x += (dx / dist) * speed * dt;
          this.y += (dy / dist) * speed * dt;
          this.z += (dz / dist) * speed * dt;
        }
        return false;
      }
    }

    // RETURNING
    const targetX = ownerX;
    const targetY = ownerY + 0.85;
    const targetZ = ownerZ;

    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const dz = targetZ - this.z;
    const dist = Math.hypot(dx, dy, dz);

    if (dist <= BALANCE.SHIELD.CATCH_RADIUS) {
      this.active = false;
      this.state = 'IDLE';
      return true;
    }

    const speed = BALANCE.SHIELD.RETURN_SPEED;
    this.x += (dx / dist) * speed * dt;
    this.y += (dy / dist) * speed * dt;
    this.z += (dz / dist) * speed * dt;

    return false;
  }
}
