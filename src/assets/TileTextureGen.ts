/**
 * Gera texturas pixel art procedurais para pisos, paredes e caixas da Hydra.
 */
export function createSnowGroundCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  // Base neve azulada noturna
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 64, 64);

  // Variações sutis de pixel art
  const speckles = ['#e2e8f0', '#94a3b8', '#f1f5f9', '#64748b'];
  for (let y = 0; y < 64; y += 2) {
    for (let x = 0; x < 64; x += 2) {
      const hash = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      if (hash % 5 === 0) {
        ctx.fillStyle = speckles[hash % speckles.length];
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }

  // Faixa de estrada / trilha tática no meio
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 26, 64, 12);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 26, 64, 2);
  ctx.fillRect(0, 36, 64, 2);

  return canvas;
}

export function createHydraWallCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  // Aço escuro de bunker da Hydra
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 64, 64);

  // Painéis metálicos
  ctx.fillStyle = '#334155';
  ctx.fillRect(2, 2, 28, 28);
  ctx.fillRect(34, 2, 28, 28);
  ctx.fillRect(2, 34, 28, 28);
  ctx.fillRect(34, 34, 28, 28);

  // Rebites
  ctx.fillStyle = '#64748b';
  for (const rx of [4, 26, 36, 58]) {
    for (const ry of [4, 26, 36, 58]) {
      ctx.fillRect(rx, ry, 2, 2);
    }
  }

  // Faixa vermelha da Hydra
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(0, 29, 64, 6);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 31, 64, 2);

  return canvas;
}

export function createHydraCrateCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#78350f';
  ctx.fillRect(0, 0, 32, 32);

  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, 29, 29);

  // Madeira diagonal
  ctx.fillStyle = '#92400e';
  ctx.fillRect(4, 4, 24, 24);
  ctx.fillStyle = '#451a03';
  for (let i = 4; i < 28; i++) {
    ctx.fillRect(i, i, 2, 2);
  }

  // Símbolo Hydra vermelho simplificado no centro
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(13, 12, 6, 6);
  ctx.fillRect(11, 16, 2, 4);
  ctx.fillRect(19, 16, 2, 4);

  return canvas;
}

export function createFactoryGroundCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 64, 64);

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 30, 30);
  ctx.strokeRect(33, 1, 30, 30);
  ctx.strokeRect(1, 33, 30, 30);
  ctx.strokeRect(33, 33, 30, 30);

  // Faixa de segurança industrial amarela
  ctx.fillStyle = '#eab308';
  for (let x = 0; x < 64; x += 8) {
    ctx.fillRect(x, 28, 4, 3);
  }
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(0, 34, 64, 2);

  return canvas;
}

export function createFactoryWallCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 64, 64);

  // Fornalha laranja / conduíte azul
  ctx.fillStyle = '#334155';
  ctx.fillRect(4, 4, 24, 56);
  ctx.fillRect(36, 4, 24, 56);

  ctx.fillStyle = '#f97316';
  ctx.fillRect(10, 18, 12, 24);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(42, 12, 12, 38);

  return canvas;
}

export function createExplosiveBarrelCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(0, 6, 32, 4);
  ctx.fillRect(0, 22, 32, 4);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(10, 12, 12, 8);

  return canvas;
}

export function createValkyrieGroundCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 64, 64);

  ctx.strokeStyle = '#374151';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, 60, 60);

  // Linha de alerta vermelha da Valkyrie
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(0, 28, 64, 4);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, 34, 64, 2);

  return canvas;
}

export function createValkyrieWallCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 64, 64);

  // Janelas panorâmicas mostrando céu tempestuoso
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(6, 10, 22, 30);
  ctx.fillRect(36, 10, 22, 30);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(8, 12, 18, 26);
  ctx.fillRect(38, 12, 18, 26);

  // Luz de alerta vermelha no topo
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(14, 3, 6, 4);
  ctx.fillRect(44, 3, 6, 4);

  return canvas;
}
