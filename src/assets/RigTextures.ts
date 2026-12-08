import * as THREE from 'three';

function makePixelTex(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Cache compartilhado de texturas pixel art para os Rigs 3D articulados.
 */
export class RigTextureCache {
  public readonly capShieldTex: THREE.CanvasTexture;
  public readonly capTorsoTex: THREE.CanvasTexture;
  public readonly hydraTorsoTex: THREE.CanvasTexture;
  public readonly hydraShieldTex: THREE.CanvasTexture;
  public readonly redSkullCoatTex: THREE.CanvasTexture;

  constructor() {
    // Escudo de Vibranium 64x64 circular
    this.capShieldTex = makePixelTex(64, (ctx, s) => {
      const cx = s / 2;
      const cy = s / 2;
      const rings: Array<[number, string]> = [
        [31, '#dc2626'],
        [24, '#f8fafc'],
        [17, '#dc2626'],
        [11, '#1d4ed8'],
      ];
      for (const [r, color] of rings) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Estrela 5 pontas central
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? 9.5 : 4;
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    });

    // Peitoral do Capitão América (estrela + listras + cinto)
    this.capTorsoTex = makePixelTex(32, (ctx) => {
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(0, 0, 32, 32);

      // Estrela peitoral
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(15, 4, 2, 7);
      ctx.fillRect(12, 6, 8, 2);
      ctx.fillRect(13, 8, 2, 3);
      ctx.fillRect(17, 8, 2, 3);

      // Listras abdominais
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#f8fafc' : '#dc2626';
        ctx.fillRect(4 + i * 5, 16, 5, 11);
      }

      // Cinto tático
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(0, 27, 32, 5);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(13, 27, 6, 5);
    });

    // Uniforme frontal Hydra (suspensórios + emblema)
    this.hydraTorsoTex = makePixelTex(32, (ctx) => {
      ctx.fillStyle = '#3f6212';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(4, 0, 4, 26);
      ctx.fillRect(24, 0, 4, 26);
      ctx.fillRect(12, 8, 8, 6);
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(0, 26, 32, 6);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(14, 27, 4, 4);
    });

    // Escudo balístico Hydra
    this.hydraShieldTex = makePixelTex(32, (ctx) => {
      ctx.fillStyle = '#374151';
      ctx.fillRect(0, 0, 32, 32);
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, 29, 29);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(11, 10, 10, 8);
      ctx.fillRect(9, 18, 3, 5);
      ctx.fillRect(20, 18, 3, 5);
    });

    // Sobretudo do Caveira Vermelha
    this.redSkullCoatTex = makePixelTex(32, (ctx) => {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(0, 0, 32, 32);
      // Lapelas carmesim
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(4, 0, 5, 22);
      ctx.fillRect(23, 0, 5, 22);
      // Fivela e faixa
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(0, 22, 32, 4);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(13, 21, 6, 6);
    });
  }

  public dispose(): void {
    this.capShieldTex.dispose();
    this.capTorsoTex.dispose();
    this.hydraTorsoTex.dispose();
    this.hydraShieldTex.dispose();
    this.redSkullCoatTex.dispose();
  }
}
