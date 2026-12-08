import * as THREE from 'three';
import { AssetLoader } from '../assets/AssetLoader';
import { BALANCE } from '../config/balance';
import { LevelDefinition } from '../levels/LevelTypes';

/**
 * Construtor modular 3D de cenário data-driven (Snow Outpost / Tesseract Foundry).
 */
export class StageBuilder {
  private stageGroup: THREE.Group | null = null;
  private ambientParticles: THREE.Points | null = null;
  private theme: 'snow' | 'factory' | 'valkyrie' = 'snow';
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];

  public buildStage(
    scene: THREE.Scene,
    assets: AssetLoader,
    level: LevelDefinition
  ): void {
    this.unload(scene);
    this.theme = level.theme;

    const group = new THREE.Group();
    this.stageGroup = group;

    if (this.theme === 'factory') {
      scene.background = new THREE.Color(0x0b0f19);
      scene.fog = new THREE.FogExp2(0x0b0f19, 0.028);
    } else if (this.theme === 'valkyrie') {
      scene.background = new THREE.Color(0x090812);
      scene.fog = new THREE.FogExp2(0x090812, 0.025);
    } else {
      scene.background = new THREE.Color(0x091124);
      scene.fog = new THREE.FogExp2(0x091124, 0.032);
    }

    const groundKey =
      this.theme === 'factory'
        ? 'factory_ground'
        : this.theme === 'valkyrie'
          ? 'valkyrie_ground'
          : 'snow_ground';
    const wallKey =
      this.theme === 'factory'
        ? 'factory_wall'
        : this.theme === 'valkyrie'
          ? 'valkyrie_wall'
          : 'hydra_wall';

    // Piso 3D
    const groundGeo = new THREE.PlaneGeometry(62, 12);
    const groundMat = new THREE.MeshStandardMaterial({
      map: assets.getTileTexture(groundKey),
      roughness: this.theme === 'snow' ? 0.9 : 0.65,
      metalness: this.theme === 'snow' ? 0.05 : 0.35,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(14, 0, 0);
    ground.receiveShadow = true;
    group.add(ground);
    this.geometries.push(groundGeo);
    this.materials.push(groundMat);

    // Parede ao fundo
    const wallGeo = new THREE.BoxGeometry(62, 5.6, 0.8);
    const wallMat = new THREE.MeshStandardMaterial({
      map: assets.getTileTexture(wallKey),
      roughness: 0.6,
      metalness: 0.4,
    });
    const wall = new THREE.Mesh(wallGeo, wallMat);
    wall.position.set(14, 2.8, BALANCE.LANE_Z_MIN - 1.2);
    wall.receiveShadow = true;
    wall.castShadow = true;
    group.add(wall);
    this.geometries.push(wallGeo);
    this.materials.push(wallMat);

    // Portão ao final da fase
    const gateGeo = new THREE.BoxGeometry(1.6, 4.8, 6.0);
    const gateMat = new THREE.MeshStandardMaterial({
      color: this.theme === 'snow' ? 0x1e293b : 0x0f172a,
      metalness: 0.7,
      roughness: 0.35,
    });
    const gate = new THREE.Mesh(gateGeo, gateMat);
    gate.position.set(level.finishX + 2.0, 2.4, 0);
    gate.castShadow = true;
    gate.receiveShadow = true;
    group.add(gate);
    this.geometries.push(gateGeo);
    this.materials.push(gateMat);

    // Pilares e luzes dinâmicas (Tesseract azul + Fornalhas laranjas na Fase 2)
    const poleGeo = new THREE.BoxGeometry(0.25, 3.6, 0.25);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6 });
    const bulbGeo = new THREE.BoxGeometry(0.45, 0.45, 0.45);
    const blueMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 2.6,
    });
    const orangeMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: new THREE.Color(0xea580c),
      emissiveIntensity: 2.2,
    });
    const redAlertMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: new THREE.Color(0xdc2626),
      emissiveIntensity: 2.5,
    });
    this.geometries.push(poleGeo, bulbGeo);
    this.materials.push(poleMat, blueMat, orangeMat, redAlertMat);

    const lightXs = [-5, 3, 11, 19, 27, 34];
    for (let i = 0; i < lightXs.length; i++) {
      const px = lightXs[i];
      const useOrange = this.theme === 'factory' && i % 2 === 1;
      const useRed = this.theme === 'valkyrie' && i % 2 === 0;
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(px, 1.8, BALANCE.LANE_Z_MIN - 0.5);
      pole.castShadow = true;
      group.add(pole);

      const bulb = new THREE.Mesh(
        bulbGeo,
        useRed ? redAlertMat : useOrange ? orangeMat : blueMat
      );
      bulb.position.set(px, 3.5, BALANCE.LANE_Z_MIN - 0.3);
      group.add(bulb);

      const light = new THREE.PointLight(
        useRed ? 0xef4444 : useOrange ? 0xf97316 : 0x38bdf8,
        4.5,
        10,
        1.5
      );
      light.position.set(px, 3.2, BALANCE.LANE_Z_MIN + 0.4);
      group.add(light);
    }

    // Partículas ambientais
    const count = 320;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = -10 + Math.random() * 54;
      positions[i * 3 + 1] = Math.random() * 8 + 0.3;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color:
        this.theme === 'factory'
          ? 0xfb923c
          : this.theme === 'valkyrie'
            ? 0x38bdf8
            : 0xe2e8f0,
      size: this.theme === 'snow' ? 0.09 : 0.08,
      transparent: true,
      opacity: 0.78,
    });
    this.ambientParticles = new THREE.Points(pGeo, pMat);
    group.add(this.ambientParticles);
    this.geometries.push(pGeo);
    this.materials.push(pMat);

    scene.add(group);
  }

  public update(dt: number): void {
    if (!this.ambientParticles) return;
    const attr = this.ambientParticles.geometry.getAttribute(
      'position'
    ) as THREE.BufferAttribute;
    for (let i = 0; i < attr.count; i++) {
      if (this.theme === 'factory') {
        let y = attr.getY(i) + dt * 1.4;
        let x = attr.getX(i) + dt * 0.25;
        if (y > 7.5) {
          y = 0.2;
          x -= 0.5;
        }
        attr.setXY(i, x, y);
      } else if (this.theme === 'valkyrie') {
        // Vento/nuvens passando rápido pela Valkyrie
        let x = attr.getX(i) - dt * 5.5;
        let y = attr.getY(i);
        if (x < -12) x = 42;
        attr.setXY(i, x, y);
      } else {
        let y = attr.getY(i) - dt * 1.6;
        let x = attr.getX(i) - dt * 0.45;
        if (y < 0.05) {
          y = 8.0;
          x += 0.8;
        }
        attr.setXY(i, x, y);
      }
    }
    attr.needsUpdate = true;
  }

  public unload(scene: THREE.Scene): void {
    if (this.stageGroup) {
      scene.remove(this.stageGroup);
      this.stageGroup = null;
    }
    this.ambientParticles = null;
    for (const geo of this.geometries) geo.dispose();
    for (const mat of this.materials) mat.dispose();
    this.geometries = [];
    this.materials = [];
  }
}
