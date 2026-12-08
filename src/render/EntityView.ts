import * as THREE from 'three';
import { AssetLoader } from '../assets/AssetLoader';
import { CapPose, EnemyPose } from '../assets/PixelSpriteGen';
import { EnergyProjectile } from '../sim/EnergyProjectile';
import { GameWorld } from '../sim/GameWorld';
import { ShieldProjectile } from '../sim/ShieldProjectile';
import { CaptainAmerica } from '../sim/entities/CaptainAmerica';
import { HydraEnemy } from '../sim/entities/HydraEnemies';
import { RedSkullBoss } from '../sim/entities/RedSkullBoss';
import { ParticleSystem } from './ParticleSystem';

function createExclamationTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(4, 1, 8, 14);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(6, 2, 4, 8);
  ctx.fillRect(6, 12, 4, 2);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

/**
 * Gerencia todas as views 3D das entidades (Capitão, Escudo, Inimigos, Caixas, Pickups e Projéteis).
 */
export class WorldView {
  private readonly scene: THREE.Scene;
  private readonly assets: AssetLoader;

  // Player & Shield
  private readonly capGroup = new THREE.Group();
  private readonly capSprite: THREE.Mesh;
  private readonly capMat: THREE.MeshStandardMaterial;
  private readonly capShadow: THREE.Mesh;
  private readonly shieldMesh: THREE.Mesh;

  // Pools/Maps de entidades
  private enemyViews = new Map<
    string,
    {
      group: THREE.Group;
      sprite: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
      shadow: THREE.Mesh;
      alert: THREE.Mesh;
    }
  >();
  private crateViews = new Map<string, THREE.Mesh>();
  private pickupViews = new Map<string, THREE.Mesh>();
  private projViews = new Map<string, THREE.Mesh>();
  private hazardViews = new Map<string, { ring: THREE.Mesh; mat: THREE.MeshBasicMaterial }>();
  private beamViews = new Map<string, { strip: THREE.Mesh; mat: THREE.MeshBasicMaterial }>();
  private redSkullView: {
    group: THREE.Group;
    sprite: THREE.Mesh;
    mat: THREE.MeshStandardMaterial;
    shadow: THREE.Mesh;
    alert: THREE.Mesh;
    light: THREE.PointLight;
  } | null = null;

  private readonly spriteGeo = new THREE.PlaneGeometry(1.75, 1.75);
  private readonly largeSpriteGeo = new THREE.PlaneGeometry(2.35, 2.35);
  private readonly shadowGeo = new THREE.CircleGeometry(0.45, 16);
  private readonly shadowMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  private readonly alertGeo = new THREE.PlaneGeometry(0.55, 0.55);
  private readonly alertMat = new THREE.MeshBasicMaterial({
    map: createExclamationTexture(),
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });

  private readonly crateGeo = new THREE.BoxGeometry(1.05, 1.05, 1.05);
  private readonly barrelGeo = new THREE.CylinderGeometry(0.45, 0.45, 1.1, 10);
  private readonly crateMat: THREE.MeshStandardMaterial;
  private readonly barrelMat: THREE.MeshStandardMaterial;
  private readonly hazardGeo = new THREE.RingGeometry(0.95, 1.35, 24);
  private readonly pickupGeo = new THREE.PlaneGeometry(0.85, 0.85);
  private readonly projGeo = new THREE.SphereGeometry(0.22, 8, 8);
  private readonly enemyShotMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  private readonly reflectedShotMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

  public reduceFlashes = false;

  constructor(scene: THREE.Scene, assets: AssetLoader) {
    this.scene = scene;
    this.assets = assets;

    const initialTex = assets.getCapTexture('idle', true);
    this.capMat = new THREE.MeshStandardMaterial({
      map: initialTex,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 0.85,
      metalness: 0.1,
    });
    this.capSprite = new THREE.Mesh(this.spriteGeo, this.capMat);
    this.capSprite.position.y = 0.875;
    this.capSprite.castShadow = true;
    this.capSprite.customDepthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: initialTex,
      alphaTest: 0.5,
    });

    this.capShadow = new THREE.Mesh(this.shadowGeo, this.shadowMat);
    this.capShadow.rotation.x = -Math.PI / 2;
    this.capShadow.position.y = 0.015;

    this.capGroup.add(this.capSprite, this.capShadow);
    scene.add(this.capGroup);

    const shieldGeo = new THREE.PlaneGeometry(0.95, 0.95);
    const shieldMat = new THREE.MeshStandardMaterial({
      map: assets.getShieldProjectileTexture(),
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      emissive: new THREE.Color(0x1d4ed8),
      emissiveIntensity: 0.35,
    });
    this.shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    this.shieldMesh.castShadow = true;
    this.shieldMesh.visible = false;
    scene.add(this.shieldMesh);

    this.crateMat = new THREE.MeshStandardMaterial({
      map: assets.getTileTexture('hydra_crate'),
      roughness: 0.8,
    });
    this.barrelMat = new THREE.MeshStandardMaterial({
      map: assets.getTileTexture('explosive_barrel'),
      roughness: 0.6,
      emissive: new THREE.Color(0x7f1d1d),
      emissiveIntensity: 0.25,
    });
  }

  public sync(world: GameWorld, particles: ParticleSystem): void {
    this.syncPlayer(world.player, world.shield, particles);
    this.syncEnemies(world.enemies);
    this.syncRedSkull(world.redSkull);
    this.syncBeams(world);
    this.syncCrates(world);
    this.syncPickups(world);
    this.syncProjectiles(world.projectiles);
    this.syncHazards(world);
  }

  private syncPlayer(
    cap: CaptainAmerica,
    shield: ShieldProjectile,
    particles: ParticleSystem
  ): void {
    this.capGroup.position.set(cap.x, 0, cap.z);
    this.capSprite.position.y = 0.875 + cap.y;
    const shadowScale = Math.max(0.45, 1 - cap.y * 0.18);
    this.capShadow.scale.set(shadowScale, shadowScale, 1);
    this.capSprite.scale.x = cap.facing;

    // Piscada de i-frames
    if (cap.invincibleTimer > 0 && cap.fsmState !== 'CHARGING_STAR') {
      this.capSprite.visible = Math.floor(cap.animTime * 20) % 2 === 0;
    } else {
      this.capSprite.visible = true;
    }

    // Flash de dano ou brilho de Charging Star / Parry
    if (cap.flashTimer > 0 && !this.reduceFlashes) {
      this.capMat.emissive.setHex(0xffffff);
      this.capMat.emissiveIntensity = 1.4;
    } else if (cap.fsmState === 'CHARGING_STAR') {
      this.capMat.emissive.setHex(0x38bdf8);
      this.capMat.emissiveIntensity = 1.2;
      particles.spawnTricolorTrail(cap.x - cap.facing * 0.4, cap.y + 0.8, cap.z);
    } else if (cap.fsmState === 'PARRY_FLASH') {
      this.capMat.emissive.setHex(0xfde047);
      this.capMat.emissiveIntensity = 1.5;
    } else {
      this.capMat.emissive.setHex(0x000000);
      this.capMat.emissiveIntensity = 0;
    }

    const pose = this.resolveCapPose(cap);
    const tex = this.assets.getCapTexture(pose, cap.hasShield);
    if (this.capMat.map !== tex) {
      this.capMat.map = tex;
      this.capMat.needsUpdate = true;
      if (this.capSprite.customDepthMaterial instanceof THREE.MeshDepthMaterial) {
        this.capSprite.customDepthMaterial.map = tex;
        this.capSprite.customDepthMaterial.needsUpdate = true;
      }
    }

    this.shieldMesh.visible = shield.active;
    if (shield.active) {
      this.shieldMesh.position.set(shield.x, shield.y, shield.z);
      this.shieldMesh.rotation.z = shield.spinAngle;
      particles.spawnTricolorTrail(shield.x, shield.y, shield.z);
    }
  }

  private resolveCapPose(cap: CaptainAmerica): CapPose {
    switch (cap.fsmState) {
      case 'WALK':
        return Math.floor(cap.animTime * 9) % 2 === 0 ? 'walk1' : 'walk2';
      case 'JUMP':
        return 'jump';
      case 'AIR_ATTACK':
      case 'ATTACK_1':
        return 'attack1';
      case 'ATTACK_2':
        return 'attack2';
      case 'ATTACK_3':
        return 'attack3';
      case 'ATTACK_4':
        return 'attack4';
      case 'THROW_SHIELD':
        return 'throw';
      case 'GUARD':
        return 'guard';
      case 'PARRY_FLASH':
        return 'parry';
      case 'SHIELD_BASH':
        return 'bash';
      case 'CHARGING_STAR':
        return 'charging';
      case 'GRAB':
        return 'grab';
      case 'HURT':
        return 'hurt';
      default:
        return 'idle';
    }
  }

  private syncEnemies(enemies: HydraEnemy[]): void {
    const activeIds = new Set(enemies.map((e) => e.id));

    for (const [id, view] of this.enemyViews) {
      if (!activeIds.has(id)) {
        this.scene.remove(view.group);
        view.mat.dispose();
        this.enemyViews.delete(id);
      }
    }

    for (const enemy of enemies) {
      let view = this.enemyViews.get(enemy.id);
      if (!view) {
        const group = new THREE.Group();
        const tex = this.assets.getEnemyTexture(enemy.kind, 'idle');
        const mat = new THREE.MeshStandardMaterial({
          map: tex,
          alphaTest: 0.5,
          side: THREE.DoubleSide,
          roughness: 0.85,
        });
        const isLarge = enemy.kind === 'heavy' || enemy.kind === 'subboss';
        const sprite = new THREE.Mesh(
          isLarge ? this.largeSpriteGeo : this.spriteGeo,
          mat
        );
        sprite.position.y = isLarge ? 1.15 : 0.875;
        sprite.castShadow = true;
        sprite.customDepthMaterial = new THREE.MeshDepthMaterial({
          depthPacking: THREE.RGBADepthPacking,
          map: tex,
          alphaTest: 0.5,
        });

        const shadow = new THREE.Mesh(this.shadowGeo, this.shadowMat);
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.015;
        if (isLarge) shadow.scale.set(1.35, 1.35, 1);

        const alert = new THREE.Mesh(this.alertGeo, this.alertMat);
        alert.position.set(0, isLarge ? 2.35 : 1.95, 0.05);
        alert.visible = false;

        group.add(sprite, shadow, alert);
        this.scene.add(group);
        view = { group, sprite, mat, shadow, alert };
        this.enemyViews.set(enemy.id, view);
      }

      const isLarge = enemy.kind === 'heavy' || enemy.kind === 'subboss';
      view.group.position.set(enemy.x, 0, enemy.z);
      view.sprite.position.y = (isLarge ? 1.15 : 0.875) + enemy.y;
      view.sprite.scale.x = enemy.facing;
      view.alert.visible = enemy.isTelegraphing();

      if (enemy.flashTimer > 0 && !this.reduceFlashes) {
        view.mat.emissive.setHex(0xffffff);
        view.mat.emissiveIntensity = 1.3;
      } else {
        view.mat.emissive.setHex(0x000000);
        view.mat.emissiveIntensity = 0;
      }

      const pose = this.resolveEnemyPose(enemy);
      const tex = this.assets.getEnemyTexture(enemy.kind, pose);
      if (view.mat.map !== tex) {
        view.mat.map = tex;
        view.mat.needsUpdate = true;
        if (view.sprite.customDepthMaterial instanceof THREE.MeshDepthMaterial) {
          view.sprite.customDepthMaterial.map = tex;
          view.sprite.customDepthMaterial.needsUpdate = true;
        }
      }
    }
  }

  private resolveEnemyPose(enemy: HydraEnemy): EnemyPose {
    switch (enemy.fsmState) {
      case 'APPROACH':
        if (Math.abs(enemy.vx) > 0.1 || Math.abs(enemy.vz) > 0.1) {
          return Math.floor(enemy.animTime * 8) % 2 === 0 ? 'walk1' : 'walk2';
        }
        return 'idle';
      case 'WINDUP':
        return 'windup';
      case 'ATTACK':
        return 'attack';
      case 'HURT':
      case 'STUNNED':
      case 'AIRBORNE':
      case 'THROWN':
      case 'GRABBED':
        return 'hurt';
      case 'DOWNED':
        return 'down';
      default:
        return 'idle';
    }
  }

  private syncCrates(world: GameWorld): void {
    for (const crate of world.crates) {
      let mesh = this.crateViews.get(crate.id);
      if (crate.intact && !mesh) {
        mesh = new THREE.Mesh(
          crate.explosive ? this.barrelGeo : this.crateGeo,
          crate.explosive ? this.barrelMat : this.crateMat
        );
        mesh.position.set(crate.x, 0.55, crate.z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.scene.add(mesh);
        this.crateViews.set(crate.id, mesh);
      } else if (!crate.intact && mesh) {
        this.scene.remove(mesh);
        this.crateViews.delete(crate.id);
      }
    }
  }

  private syncHazards(world: GameWorld): void {
    const activeIds = new Set(world.hazards.map((h) => h.id));
    for (const [id, v] of this.hazardViews) {
      if (!activeIds.has(id)) {
        this.scene.remove(v.ring);
        v.mat.dispose();
        this.hazardViews.delete(id);
      }
    }

    for (const h of world.hazards) {
      let v = this.hazardViews.get(h.id);
      if (!v) {
        const mat = new THREE.MeshBasicMaterial({
          color: 0x334155,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.45,
        });
        const ring = new THREE.Mesh(this.hazardGeo, mat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(h.x, 0.03, h.z);
        this.scene.add(ring);
        v = { ring, mat };
        this.hazardViews.set(h.id, v);
      }

      if (h.phase === 'TELEGRAPH') {
        v.mat.color.setHex(0xfacc15);
        v.mat.opacity = 0.85;
      } else if (h.phase === 'ACTIVE') {
        v.mat.color.setHex(0x38bdf8);
        v.mat.opacity = 1.0;
      } else {
        v.mat.color.setHex(0x334155);
        v.mat.opacity = 0.35;
      }
    }
  }

  private syncPickups(world: GameWorld): void {
    const activeIds = new Set(world.pickups.map((p) => p.id));
    for (const [id, mesh] of this.pickupViews) {
      if (!activeIds.has(id)) {
        this.scene.remove(mesh);
        (mesh.material as THREE.Material).dispose();
        this.pickupViews.delete(id);
      }
    }

    for (const p of world.pickups) {
      let mesh = this.pickupViews.get(p.id);
      if (!mesh) {
        const mat = new THREE.MeshStandardMaterial({
          map: this.assets.getPickupTexture(p.kind),
          alphaTest: 0.5,
          side: THREE.DoubleSide,
          emissive: new THREE.Color(p.kind === 'battery' ? 0x0ea5e9 : 0x222222),
          emissiveIntensity: p.kind === 'battery' ? 0.8 : 0.1,
        });
        mesh = new THREE.Mesh(this.pickupGeo, mat);
        this.scene.add(mesh);
        this.pickupViews.set(p.id, mesh);
      }
      const bob = Math.sin(world.elapsedTime * 5) * 0.08;
      mesh.position.set(p.x, p.y + 0.45 + bob, p.z);
    }
  }

  private syncProjectiles(projectiles: EnergyProjectile[]): void {
    const activeIds = new Set(projectiles.map((p) => p.id));
    for (const [id, mesh] of this.projViews) {
      if (!activeIds.has(id)) {
        this.scene.remove(mesh);
        this.projViews.delete(id);
      }
    }

    for (const p of projectiles) {
      let mesh = this.projViews.get(p.id);
      if (!mesh) {
        mesh = new THREE.Mesh(
          this.projGeo,
          p.reflected ? this.reflectedShotMat : this.enemyShotMat
        );
        this.scene.add(mesh);
        this.projViews.set(p.id, mesh);
      }
      mesh.material = p.reflected ? this.reflectedShotMat : this.enemyShotMat;
      mesh.position.set(p.x, p.y, p.z);
      mesh.scale.setScalar(p.isChargedOrb ? 1.85 : 1.0);
    }
  }

  private syncRedSkull(boss: RedSkullBoss | null): void {
    if (!boss) {
      if (this.redSkullView) {
        this.scene.remove(this.redSkullView.group);
        this.redSkullView.mat.dispose();
        this.redSkullView = null;
      }
      return;
    }

    if (!this.redSkullView) {
      const group = new THREE.Group();
      const tex = this.assets.getRedSkullTexture(boss.phase, 'idle');
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        alphaTest: 0.5,
        side: THREE.DoubleSide,
        roughness: 0.8,
      });
      const sprite = new THREE.Mesh(this.largeSpriteGeo, mat);
      sprite.position.y = 1.15;
      sprite.castShadow = true;
      sprite.customDepthMaterial = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
        map: tex,
        alphaTest: 0.5,
      });

      const shadow = new THREE.Mesh(this.shadowGeo, this.shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.015;
      shadow.scale.set(1.3, 1.3, 1);

      const alert = new THREE.Mesh(this.alertGeo, this.alertMat);
      alert.position.set(0, 2.35, 0.05);
      alert.visible = false;

      const light = new THREE.PointLight(0x38bdf8, 0, 8, 1.5);
      light.position.set(0, 1.4, 0.5);

      group.add(sprite, shadow, alert, light);
      this.scene.add(group);
      this.redSkullView = { group, sprite, mat, shadow, alert, light };
    }

    const v = this.redSkullView;
    v.group.position.set(boss.x, 0, boss.z);
    v.sprite.position.y = 1.15 + boss.y;
    v.sprite.scale.x = boss.facing;
    v.sprite.visible = boss.fsmState !== 'TELEPORT_OUT';
    v.alert.visible = boss.isTelegraphing();
    v.light.intensity = boss.phase === 2 ? 4.5 : 0;

    if (boss.flashTimer > 0 && !this.reduceFlashes) {
      v.mat.emissive.setHex(0xffffff);
      v.mat.emissiveIntensity = 1.4;
    } else if (boss.phase === 2) {
      v.mat.emissive.setHex(0x0ea5e9);
      v.mat.emissiveIntensity = 0.25;
    } else {
      v.mat.emissive.setHex(0x000000);
      v.mat.emissiveIntensity = 0;
    }

    let pose: 'idle' | 'walk' | 'attack' | 'cast' | 'stagger' | 'down' = 'idle';
    if (boss.fsmState === 'DOWNED') pose = 'down';
    else if (boss.fsmState === 'STAGGER' || boss.fsmState === 'HURT') pose = 'stagger';
    else if (boss.fsmState === 'BEAM_CAST' || boss.fsmState === 'ORB_CHARGE' || boss.fsmState === 'PHASE_TRANSITION') pose = 'cast';
    else if (boss.fsmState === 'MELEE_ATTACK' || boss.fsmState === 'LUGER_FIRE') pose = 'attack';
    else if (Math.abs(boss.vx) > 0.1 || Math.abs(boss.vz) > 0.1) pose = 'walk';

    const tex = this.assets.getRedSkullTexture(boss.phase, pose);
    if (v.mat.map !== tex) {
      v.mat.map = tex;
      v.mat.needsUpdate = true;
      if (v.sprite.customDepthMaterial instanceof THREE.MeshDepthMaterial) {
        v.sprite.customDepthMaterial.map = tex;
        v.sprite.customDepthMaterial.needsUpdate = true;
      }
    }
  }

  private syncBeams(world: GameWorld): void {
    const activeIds = new Set(world.beams.map((b) => b.id));
    for (const [id, v] of this.beamViews) {
      if (!activeIds.has(id)) {
        this.scene.remove(v.strip);
        v.strip.geometry.dispose();
        v.mat.dispose();
        this.beamViews.delete(id);
      }
    }

    for (const b of world.beams) {
      let v = this.beamViews.get(b.id);
      if (!v) {
        const width = b.xMax - b.xMin;
        const geo = new THREE.PlaneGeometry(width, 1.1);
        const mat = new THREE.MeshBasicMaterial({
          color: 0xfacc15,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.65,
        });
        const strip = new THREE.Mesh(geo, mat);
        strip.rotation.x = -Math.PI / 2;
        strip.position.set((b.xMin + b.xMax) * 0.5, 0.04, b.z);
        this.scene.add(strip);
        v = { strip, mat };
        this.beamViews.set(b.id, v);
      }

      if (b.phase === 'ACTIVE') {
        v.mat.color.setHex(0x38bdf8);
        v.mat.opacity = 0.95;
      } else {
        v.mat.color.setHex(0xfacc15);
        v.mat.opacity = 0.6;
      }
    }
  }

  public clearDynamicViews(): void {
    for (const [, v] of this.enemyViews) {
      this.scene.remove(v.group);
      v.mat.dispose();
    }
    this.enemyViews.clear();

    for (const [, m] of this.crateViews) this.scene.remove(m);
    this.crateViews.clear();

    for (const [, m] of this.pickupViews) {
      this.scene.remove(m);
      (m.material as THREE.Material).dispose();
    }
    this.pickupViews.clear();

    for (const [, m] of this.projViews) this.scene.remove(m);
    this.projViews.clear();

    for (const [, v] of this.hazardViews) {
      this.scene.remove(v.ring);
      v.mat.dispose();
    }
    this.hazardViews.clear();

    for (const [, v] of this.beamViews) {
      this.scene.remove(v.strip);
      v.strip.geometry.dispose();
      v.mat.dispose();
    }
    this.beamViews.clear();

    if (this.redSkullView) {
      this.scene.remove(this.redSkullView.group);
      this.redSkullView.mat.dispose();
      this.redSkullView = null;
    }
  }
}
