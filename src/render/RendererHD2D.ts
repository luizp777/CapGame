import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

export type GraphicsQuality = 'high' | 'low';

/**
 * Gerencia a cena Three.js, câmera em perspectiva HD-2D, iluminação, sombras e Bloom.
 */
export class RendererHD2D {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly renderer: THREE.WebGLRenderer;
  private readonly composer: EffectComposer;
  private readonly bloomPass: UnrealBloomPass;
  private readonly dirLight: THREE.DirectionalLight;
  private readonly container: HTMLElement;
  public quality: GraphicsQuality = 'high';

  constructor(container: HTMLElement) {
    this.container = container;

    const width = container.clientWidth || 1280;
    const height = container.clientHeight || 720;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x091124);
    this.scene.fog = new THREE.FogExp2(0x091124, 0.032);

    this.camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 120);
    this.camera.position.set(0, 5.4, 13.5);
    this.camera.lookAt(0, 1.0, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    container.prepend(this.renderer.domElement);

    // Iluminação base HD-2D
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.85);
    this.scene.add(hemi);

    this.dirLight = new THREE.DirectionalLight(0xe0f2fe, 1.85);
    this.dirLight.position.set(8, 14, 9);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 1;
    this.dirLight.shadow.camera.far = 45;
    this.dirLight.shadow.camera.left = -16;
    this.dirLight.shadow.camera.right = 16;
    this.dirLight.shadow.camera.top = 12;
    this.dirLight.shadow.camera.bottom = -12;
    this.dirLight.shadow.bias = -0.001;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    // Pós-processamento (Bloom seletivo apenas para emissivos altos)
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.55, // strength
      0.35, // radius
      0.88  // threshold alto para não borrar pixel art
    );
    this.composer.addPass(this.bloomPass);

    window.addEventListener('resize', this.handleResize);
  }

  public setQuality(quality: GraphicsQuality): void {
    this.quality = quality;
    const isHigh = quality === 'high';
    this.renderer.shadowMap.enabled = isHigh;
    this.dirLight.castShadow = isHigh;
    this.bloomPass.enabled = isHigh;
  }

  public updateLightTarget(x: number): void {
    this.dirLight.position.set(x + 8, 14, 9);
    this.dirLight.target.position.set(x, 0, 0);
  }

  public render(): void {
    if (this.quality === 'high') {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private handleResize = (): void => {
    const width = this.container.clientWidth || 1280;
    const height = this.container.clientHeight || 720;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
  };

  public dispose(): void {
    window.removeEventListener('resize', this.handleResize);
    this.composer.dispose();
    this.renderer.dispose();
  }
}
