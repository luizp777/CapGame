import * as THREE from 'three';
import {
  CapPose,
  EnemyPose,
  generateCapSpriteCanvas,
  generateHydraEnemyCanvas,
  generatePickupCanvas,
  generateRedSkullCanvas,
  generateShieldProjectileCanvas,
} from './PixelSpriteGen';
import {
  createExplosiveBarrelCanvas,
  createFactoryGroundCanvas,
  createFactoryWallCanvas,
  createHydraCrateCanvas,
  createHydraWallCanvas,
  createSnowGroundCanvas,
  createValkyrieGroundCanvas,
  createValkyrieWallCanvas,
} from './TileTextureGen';
import { PickupKind } from '../sim/entities/Destructible';
import { EnemyKind } from '../sim/entities/HydraEnemies';

/**
 * Gerenciador unificado de texturas pixel art (`THREE.NearestFilter`).
 * Mantém cache compartilhado entre fases e suporta substituição futura por PNGs externos.
 */
export class AssetLoader {
  private textureCache = new Map<string, THREE.Texture>();

  private toPixelTexture(
    canvas: HTMLCanvasElement,
    repeatX = 1,
    repeatY = 1
  ): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    if (repeatX !== 1 || repeatY !== 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    tex.needsUpdate = true;
    return tex;
  }

  public getCapTexture(pose: CapPose, withShield: boolean): THREE.Texture {
    const key = `cap_${pose}_${withShield ? 's' : 'ns'}`;
    const cached = this.textureCache.get(key);
    if (cached) return cached;

    const tex = this.toPixelTexture(generateCapSpriteCanvas(pose, withShield));
    this.textureCache.set(key, tex);
    return tex;
  }

  public getEnemyTexture(
    kind: EnemyKind,
    pose: EnemyPose,
    guardBroken = false
  ): THREE.Texture {
    const key = `enemy_${kind}_${pose}_${guardBroken ? 'gb' : 'g'}`;
    const cached = this.textureCache.get(key);
    if (cached) return cached;

    const tex = this.toPixelTexture(generateHydraEnemyCanvas(kind, pose, guardBroken));
    this.textureCache.set(key, tex);
    return tex;
  }

  public getRedSkullTexture(
    phase: 1 | 2,
    pose: 'idle1' | 'idle2' | 'walk' | 'attack' | 'cast' | 'stagger' | 'down'
  ): THREE.Texture {
    const key = `redskull_p${phase}_${pose}`;
    const cached = this.textureCache.get(key);
    if (cached) return cached;

    const tex = this.toPixelTexture(generateRedSkullCanvas(phase, pose));
    this.textureCache.set(key, tex);
    return tex;
  }

  public getPickupTexture(kind: PickupKind): THREE.Texture {
    const key = `pickup_${kind}`;
    const cached = this.textureCache.get(key);
    if (cached) return cached;

    const tex = this.toPixelTexture(generatePickupCanvas(kind));
    this.textureCache.set(key, tex);
    return tex;
  }

  public getShieldProjectileTexture(): THREE.Texture {
    const key = 'shield_proj';
    const cached = this.textureCache.get(key);
    if (cached) return cached;

    const tex = this.toPixelTexture(generateShieldProjectileCanvas());
    this.textureCache.set(key, tex);
    return tex;
  }

  public getTileTexture(
    kind:
      | 'snow_ground'
      | 'hydra_wall'
      | 'hydra_crate'
      | 'factory_ground'
      | 'factory_wall'
      | 'valkyrie_ground'
      | 'valkyrie_wall'
      | 'explosive_barrel'
  ): THREE.Texture {
    const key = `tile_${kind}`;
    const cached = this.textureCache.get(key);
    if (cached) return cached;

    let tex: THREE.CanvasTexture;
    if (kind === 'snow_ground') {
      tex = this.toPixelTexture(createSnowGroundCanvas(), 18, 3);
    } else if (kind === 'hydra_wall') {
      tex = this.toPixelTexture(createHydraWallCanvas(), 16, 2);
    } else if (kind === 'factory_ground') {
      tex = this.toPixelTexture(createFactoryGroundCanvas(), 18, 3);
    } else if (kind === 'factory_wall') {
      tex = this.toPixelTexture(createFactoryWallCanvas(), 16, 2);
    } else if (kind === 'valkyrie_ground') {
      tex = this.toPixelTexture(createValkyrieGroundCanvas(), 18, 3);
    } else if (kind === 'valkyrie_wall') {
      tex = this.toPixelTexture(createValkyrieWallCanvas(), 16, 2);
    } else if (kind === 'explosive_barrel') {
      tex = this.toPixelTexture(createExplosiveBarrelCanvas());
    } else {
      tex = this.toPixelTexture(createHydraCrateCanvas());
    }

    this.textureCache.set(key, tex);
    return tex;
  }
}
