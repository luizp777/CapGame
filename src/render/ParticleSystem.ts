import * as THREE from 'three';

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
}

/**
 * Sistema de Partículas 3D estilizadas para impactos, Parry, estilhaços e rastro tricolor do escudo.
 */
export class ParticleSystem {
  private readonly scene: THREE.Scene;
  private particles: Particle[] = [];
  private readonly boxGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
  private readonly matCache = new Map<number, THREE.MeshBasicMaterial>();

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  private getMat(color: number): THREE.MeshBasicMaterial {
    let mat = this.matCache.get(color);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color });
      this.matCache.set(color, mat);
    }
    return mat;
  }

  public spawnBurst(
    x: number,
    y: number,
    z: number,
    color: number,
    count = 8,
    speed = 4.5,
    gravity = 10
  ): void {
    const mat = this.getMat(color);
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.boxGeo, mat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.8) * speed;
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * spd,
        vy: Math.random() * spd * 0.8 + 1.2,
        vz: Math.sin(angle) * spd * 0.5,
        life: 0.25 + Math.random() * 0.2,
        maxLife: 0.45,
        gravity,
      });
    }
  }

  public spawnTricolorTrail(x: number, y: number, z: number): void {
    const colors = [0x1d4ed8, 0xf8fafc, 0xdc2626];
    const color = colors[Math.floor(Math.random() * colors.length)];
    const mesh = new THREE.Mesh(this.boxGeo, this.getMat(color));
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.particles.push({
      mesh,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      vz: 0,
      life: 0.18,
      maxLife: 0.18,
      gravity: 0,
    });
  }

  public update(dt: number): void {
    for (const p of this.particles) {
      p.life -= dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= p.gravity * dt;

      const s = Math.max(0.01, p.life / p.maxLife);
      p.mesh.scale.setScalar(s);
    }

    this.particles = this.particles.filter((p) => {
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        return false;
      }
      return true;
    });
  }
}
