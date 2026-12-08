import * as THREE from 'three';
import { BALANCE } from '../config/balance';
import { GameWorld } from '../sim/GameWorld';

/**
 * Modo Debug Leve (tecla F1): exibe wireframes 3D de Hurtbox, Hitbox ativa, inimigos e faixa Z.
 */
export class DebugOverlay3D {
  public enabled = false;
  private readonly group = new THREE.Group();
  private readonly hurtboxMesh: THREE.LineSegments;
  private readonly hitboxMesh: THREE.LineSegments;
  private readonly shieldHitboxMesh: THREE.LineSegments;
  private readonly laneGuides: THREE.LineSegments;
  private enemyBoxes: THREE.LineSegments[] = [];

  constructor(scene: THREE.Scene) {
    this.group.visible = false;

    this.hurtboxMesh = this.createWireBox(0x22c55e);
    this.hitboxMesh = this.createWireBox(0xef4444);
    this.shieldHitboxMesh = this.createWireBox(0x38bdf8);

    const laneGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-20, 0.05, BALANCE.LANE_Z_MIN),
      new THREE.Vector3(45, 0.05, BALANCE.LANE_Z_MIN),
      new THREE.Vector3(-20, 0.05, BALANCE.LANE_Z_MAX),
      new THREE.Vector3(45, 0.05, BALANCE.LANE_Z_MAX),
    ]);
    const laneMat = new THREE.LineBasicMaterial({ color: 0x3b82f6 });
    this.laneGuides = new THREE.LineSegments(laneGeo, laneMat);

    this.group.add(
      this.hurtboxMesh,
      this.hitboxMesh,
      this.shieldHitboxMesh,
      this.laneGuides
    );
    scene.add(this.group);
  }

  private createWireBox(color: number): THREE.LineSegments {
    const box = new THREE.BoxGeometry(1, 1, 1);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    const mat = new THREE.LineBasicMaterial({ color });
    return new THREE.LineSegments(edges, mat);
  }

  public toggle(): boolean {
    this.enabled = !this.enabled;
    this.group.visible = this.enabled;
    return this.enabled;
  }

  public sync(world: GameWorld): void {
    if (!this.enabled) return;

    const hurt = world.player.getHurtbox();
    this.hurtboxMesh.position.set(hurt.x, hurt.y + hurt.height * 0.5, hurt.z);
    this.hurtboxMesh.scale.set(hurt.width, hurt.height, BALANCE.Z_TOLERANCE * 2);

    const atk = world.player.getActiveAttackHitbox();
    this.hitboxMesh.visible = atk !== null;
    if (atk) {
      this.hitboxMesh.position.set(atk.x, atk.y + atk.height * 0.5, atk.z);
      this.hitboxMesh.scale.set(atk.width, atk.height, BALANCE.Z_TOLERANCE * 2);
    }

    this.shieldHitboxMesh.visible = world.shield.active;
    if (world.shield.active) {
      const sh = world.shield.getHitbox();
      this.shieldHitboxMesh.position.set(sh.x, sh.y + sh.height * 0.5, sh.z);
      this.shieldHitboxMesh.scale.set(sh.width, sh.height, BALANCE.Z_TOLERANCE * 2);
    }

    while (this.enemyBoxes.length < world.enemies.length) {
      const b = this.createWireBox(0xfbbf24);
      this.enemyBoxes.push(b);
      this.group.add(b);
    }

    for (let i = 0; i < this.enemyBoxes.length; i++) {
      const box = this.enemyBoxes[i];
      const e = world.enemies[i];
      if (!e) {
        box.visible = false;
        continue;
      }
      box.visible = true;
      const hb = e.getHurtbox();
      box.position.set(hb.x, hb.y + hb.height * 0.5, hb.z);
      box.scale.set(hb.width, hb.height, BALANCE.Z_TOLERANCE * 2);
    }
  }
}
