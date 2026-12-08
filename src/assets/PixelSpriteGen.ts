export type Palette = Record<string, string>;

export interface PixelFrameSpec {
  width: number;
  height: number;
  rows: string[];
  palette: Palette;
}

export const CAP_PALETTE: Palette = {
  '.': '',
  'K': '#0a0f1c',
  'B': '#1d4ed8',
  'D': '#1e3a8a',
  'W': '#f8fafc',
  'G': '#cbd5e1',
  'R': '#dc2626',
  'M': '#991b1b',
  'S': '#f5cba7',
  'T': '#d49b6a',
  'E': '#0f172a',
  'Y': '#eab308',
  'C': '#38bdf8',
};

export const HYDRA_TROOPER_PALETTE: Palette = {
  '.': '',
  'K': '#090d08',
  'U': '#3f6212', // verde hydra
  'D': '#1a2e05', // verde sombra
  'Y': '#eab308', // detalhes amarelos hydra
  'L': '#bef264', // visor
  'B': '#1f2937', // botas/cinto
  'W': '#e5e7eb',
  'R': '#dc2626',
};

export const HYDRA_GUNNER_PALETTE: Palette = {
  '.': '',
  'K': '#090d16',
  'U': '#1e3a8a',
  'D': '#0f172a',
  'Y': '#38bdf8',
  'L': '#7dd3fc',
  'B': '#334155',
  'W': '#f8fafc',
  'R': '#0284c7',
};

export const HYDRA_SHOCK_PALETTE: Palette = {
  '.': '',
  'K': '#090d08',
  'U': '#1f2937', // armadura cinza escuro
  'D': '#111827',
  'Y': '#dc2626', // detalhe vermelho hydra
  'L': '#facc15', // visor amarelo
  'B': '#374151',
  'W': '#9ca3af',
  'R': '#991b1b',
};

export const HYDRA_HEAVY_PALETTE: Palette = {
  '.': '',
  'K': '#090d08',
  'U': '#365314', // exoesqueleto oliva pesado
  'D': '#1a2e05',
  'Y': '#f97316', // detalhes laranja industrial
  'L': '#ef4444', // visor vermelho
  'B': '#1f2937',
  'W': '#e5e7eb',
  'R': '#dc2626',
};

export const HYDRA_SUBBOSS_PALETTE: Palette = {
  '.': '',
  'K': '#090d08',
  'U': '#450a0a', // armadura carmesim
  'D': '#1f0707',
  'Y': '#38bdf8', // núcleo tesseract
  'L': '#fde047', // visor dourado
  'B': '#1e293b',
  'W': '#f8fafc',
  'R': '#ef4444',
};

export type CapPose =
  | 'idle'
  | 'walk1'
  | 'walk2'
  | 'jump'
  | 'attack1'
  | 'attack2'
  | 'attack3'
  | 'attack4'
  | 'throw'
  | 'guard'
  | 'parry'
  | 'bash'
  | 'charging'
  | 'grab'
  | 'hurt';

export type EnemyPose = 'idle' | 'walk1' | 'walk2' | 'windup' | 'attack' | 'hurt' | 'down';

function normalizeRows(rows: string[], size = 32): string[] {
  const out: string[] = [];
  for (let y = 0; y < size; y++) {
    const row = rows[y] ?? '.'.repeat(size);
    if (row.length < size) {
      out.push(row + '.'.repeat(size - row.length));
    } else {
      out.push(row.slice(0, size));
    }
  }
  return out;
}

export function renderAsciiSpriteToCanvas(spec: PixelFrameSpec): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = spec.width;
  canvas.height = spec.height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const rows = normalizeRows(spec.rows, spec.height);
  for (let y = 0; y < spec.height; y++) {
    const row = rows[y];
    for (let x = 0; x < spec.width; x++) {
      const ch = row[x];
      const color = spec.palette[ch];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  return canvas;
}

function createGrid(size = 32): string[][] {
  return Array.from({ length: size }, () => Array(size).fill('.'));
}

function makeHelpers(grid: string[][]) {
  const plot = (x: number, y: number, ch: string) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix >= 0 && ix < grid[0].length && iy >= 0 && iy < grid.length) {
      grid[iy][ix] = ch;
    }
  };
  const rect = (x: number, y: number, w: number, h: number, ch: string) => {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        plot(x + dx, y + dy, ch);
      }
    }
  };
  return { plot, rect };
}

export function generateCapSpriteCanvas(pose: CapPose, withShield: boolean): HTMLCanvasElement {
  const grid = createGrid(32);
  const { plot, rect } = makeHelpers(grid);

  const drawShield = (cx: number, cy: number, radius: number, glow = false) => {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const d = Math.hypot(dx, dy);
        if (d <= radius + 0.3) {
          if (d > radius - 0.8) plot(cx + dx, cy + dy, glow ? 'C' : 'K');
          else if (d > radius - 1.9) plot(cx + dx, cy + dy, 'R');
          else if (d > radius - 3.0) plot(cx + dx, cy + dy, 'W');
          else if (d > radius - 4.0) plot(cx + dx, cy + dy, 'R');
          else plot(cx + dx, cy + dy, 'B');
        }
      }
    }
    plot(cx, cy, 'W');
  };

  const bobY =
    pose === 'walk1' ? -1 : pose === 'jump' || pose === 'attack4' ? -2 : pose === 'hurt' ? 1 : 0;

  // Capacete + Cabeça
  rect(12, 4 + bobY, 8, 2, 'K');
  rect(11, 6 + bobY, 10, 4, 'B');
  rect(12, 5 + bobY, 8, 2, 'B');
  plot(15, 6 + bobY, 'W');
  plot(16, 6 + bobY, 'W');
  plot(11, 7 + bobY, 'W');
  rect(13, 9 + bobY, 7, 3, 'S');
  plot(18, 9 + bobY, 'E');
  plot(12, 9 + bobY, 'D');
  rect(13, 12 + bobY, 6, 1, 'T');

  // Torso
  rect(11, 13 + bobY, 10, 6, 'B');
  rect(11, 13 + bobY, 2, 6, 'D');
  plot(16, 15 + bobY, 'W');
  plot(15, 16 + bobY, 'W');
  plot(17, 16 + bobY, 'W');
  rect(12, 18 + bobY, 2, 3, 'W');
  rect(14, 18 + bobY, 2, 3, 'R');
  rect(16, 18 + bobY, 2, 3, 'W');
  rect(18, 18 + bobY, 2, 3, 'R');
  rect(11, 21 + bobY, 10, 1, 'M');
  rect(15, 21 + bobY, 2, 1, 'Y');

  // Braço frontal
  if (pose === 'attack1' || pose === 'attack2') {
    rect(20, 14 + bobY, 6, 3, 'B');
    rect(25, 14 + bobY, 4, 3, 'R');
    rect(26, 14 + bobY, 2, 1, 'W');
  } else if (pose === 'attack4') {
    rect(19, 8 + bobY, 4, 7, 'B');
    rect(19, 5 + bobY, 4, 4, 'R');
  } else if (pose === 'throw' || pose === 'grab') {
    rect(20, 13 + bobY, 5, 3, 'B');
    rect(24, 13 + bobY, 3, 2, 'R');
  } else {
    rect(19, 14 + bobY, 3, 5, 'B');
    rect(19, 19 + bobY, 3, 2, 'R');
  }

  // Pernas e Botas
  if (pose === 'walk1') {
    rect(10, 22, 4, 5, 'B');
    rect(9, 27, 4, 4, 'R');
    rect(17, 22, 4, 5, 'D');
    rect(18, 27, 5, 4, 'R');
  } else if (pose === 'walk2') {
    rect(12, 22, 4, 5, 'B');
    rect(12, 27, 4, 4, 'R');
    rect(16, 22, 4, 5, 'D');
    rect(16, 27, 5, 4, 'R');
  } else if (pose === 'jump') {
    rect(11, 20, 4, 4, 'B');
    rect(10, 24, 4, 4, 'R');
    rect(17, 21, 4, 4, 'D');
    rect(18, 25, 5, 3, 'R');
  } else {
    rect(11, 22 + bobY, 4, 5, 'B');
    rect(11, 27 + bobY, 4, 4, 'R');
    rect(17, 22 + bobY, 4, 5, 'D');
    rect(17, 27 + bobY, 5, 4, 'R');
  }

  // Aura do Charging Star
  if (pose === 'charging') {
    for (let i = 0; i < 6; i++) {
      plot(6 + i, 10 + (i % 3) * 4, 'C');
      plot(27, 8 + i * 3, 'W');
    }
  }

  // Escudo em mão
  if (withShield) {
    if (pose === 'guard' || pose === 'parry') {
      drawShield(22, 15 + bobY, 6, pose === 'parry');
    } else if (pose === 'bash' || pose === 'charging') {
      drawShield(25, 16 + bobY, 6, pose === 'charging');
    } else if (pose === 'attack3') {
      drawShield(24, 16 + bobY, 5);
    } else if (pose === 'attack1' || pose === 'attack2') {
      drawShield(12, 16 + bobY, 4);
    } else {
      drawShield(13, 17 + bobY, 5);
    }
  }

  return renderAsciiSpriteToCanvas({
    width: 32,
    height: 32,
    rows: grid.map((r) => r.join('')),
    palette: CAP_PALETTE,
  });
}

export function generateHydraEnemyCanvas(
  kind: 'trooper' | 'gunner' | 'shock' | 'heavy' | 'subboss',
  pose: EnemyPose
): HTMLCanvasElement {
  if (kind === 'heavy' || kind === 'subboss') {
    return generateLargeHydraCanvas(kind, pose);
  }

  const grid = createGrid(32);
  const { rect, plot } = makeHelpers(grid);
  const palette =
    kind === 'trooper'
      ? HYDRA_TROOPER_PALETTE
      : kind === 'gunner'
        ? HYDRA_GUNNER_PALETTE
        : HYDRA_SHOCK_PALETTE;

  if (pose === 'down') {
    rect(6, 24, 20, 5, 'U');
    rect(5, 25, 4, 4, 'D');
    rect(23, 25, 4, 4, 'B');
    plot(9, 26, 'L');
    return renderAsciiSpriteToCanvas({
      width: 32,
      height: 32,
      rows: grid.map((r) => r.join('')),
      palette,
    });
  }

  const bobY = pose === 'walk1' ? -1 : pose === 'hurt' ? 1 : 0;

  rect(12, 5 + bobY, 8, 6, 'U');
  rect(11, 7 + bobY, 10, 4, 'D');
  rect(16, 8 + bobY, 4, 2, 'L');
  plot(14, 6 + bobY, 'Y');

  rect(11, 12 + bobY, 10, 9, 'U');
  rect(12, 14 + bobY, 8, 2, 'Y');
  rect(11, 20 + bobY, 10, 2, 'B');

  if (kind === 'gunner') {
    const gunY = pose === 'windup' ? 12 + bobY : 14 + bobY;
    rect(19, gunY, 9, 3, 'B');
    rect(26, gunY, 3, 2, 'L');
  } else if (pose === 'attack') {
    rect(20, 13 + bobY, 7, 3, 'U');
    rect(26, 13 + bobY, 3, 3, 'B');
  } else if (pose === 'windup') {
    rect(17, 10 + bobY, 4, 5, 'U');
    rect(18, 8 + bobY, 3, 3, 'B');
  } else {
    rect(19, 14 + bobY, 3, 6, 'U');
    rect(19, 19 + bobY, 3, 2, 'B');
  }

  if (pose === 'walk1') {
    rect(10, 22, 4, 5, 'U');
    rect(9, 27, 4, 4, 'B');
    rect(17, 22, 4, 5, 'D');
    rect(18, 27, 4, 4, 'B');
  } else if (pose === 'walk2') {
    rect(12, 22, 4, 5, 'U');
    rect(12, 27, 4, 4, 'B');
    rect(16, 22, 4, 5, 'D');
    rect(16, 27, 4, 4, 'B');
  } else {
    rect(11, 22 + bobY, 4, 5, 'U');
    rect(11, 27 + bobY, 4, 4, 'B');
    rect(17, 22 + bobY, 4, 5, 'D');
    rect(17, 27 + bobY, 4, 4, 'B');
  }

  // Escudo balístico frontal do Soldado de Choque
  if (kind === 'shock' && pose !== 'hurt') {
    rect(21, 9 + bobY, 5, 16, 'B');
    rect(22, 10 + bobY, 3, 14, 'D');
    rect(22, 14 + bobY, 3, 4, 'Y');
  }

  return renderAsciiSpriteToCanvas({
    width: 32,
    height: 32,
    rows: grid.map((r) => r.join('')),
    palette,
  });
}

function generateLargeHydraCanvas(
  kind: 'heavy' | 'subboss',
  pose: EnemyPose
): HTMLCanvasElement {
  const grid = createGrid(48);
  const { rect, plot } = makeHelpers(grid);
  const palette = kind === 'heavy' ? HYDRA_HEAVY_PALETTE : HYDRA_SUBBOSS_PALETTE;

  if (pose === 'down') {
    rect(8, 36, 32, 8, 'U');
    rect(6, 37, 6, 6, 'D');
    rect(36, 37, 6, 6, 'B');
    return renderAsciiSpriteToCanvas({
      width: 48,
      height: 48,
      rows: grid.map((r) => r.join('')),
      palette,
    });
  }

  const bobY = pose === 'walk1' ? -1 : pose === 'hurt' ? 1 : 0;

  // Cabeça blindada
  rect(18, 6 + bobY, 12, 8, 'U');
  rect(16, 8 + bobY, 16, 5, 'D');
  rect(23, 10 + bobY, 6, 2, 'L');

  // Ombreiras gigantes
  rect(10, 14 + bobY, 28, 16, 'U');
  rect(11, 15 + bobY, 7, 7, 'D');
  rect(30, 15 + bobY, 7, 7, 'D');
  rect(18, 19 + bobY, 12, 4, 'Y'); // núcleo no peito
  plot(24, 21 + bobY, 'W');

  // Braços
  if (pose === 'attack') {
    rect(34, 18 + bobY, 10, 6, 'U');
    rect(41, 17 + bobY, 5, 8, 'Y');
  } else if (pose === 'windup') {
    rect(30, 10 + bobY, 7, 9, 'U');
    rect(31, 7 + bobY, 6, 4, 'Y');
  } else {
    rect(33, 18 + bobY, 6, 12, 'U');
    rect(33, 28 + bobY, 6, 4, 'B');
  }

  // Pernas pesadas
  const stride = pose === 'walk1' ? 2 : pose === 'walk2' ? -1 : 0;
  rect(14 - stride, 30 + bobY, 7, 10, 'U');
  rect(13 - stride, 40 + bobY, 8, 6, 'B');
  rect(27 + stride, 30 + bobY, 7, 10, 'D');
  rect(27 + stride, 40 + bobY, 8, 6, 'B');

  // Escudo/Canhão frontal do Sub-chefe
  if (kind === 'subboss' && pose !== 'hurt') {
    rect(34, 14 + bobY, 6, 20, 'B');
    rect(35, 16 + bobY, 4, 16, 'D');
    rect(35, 21 + bobY, 4, 5, 'Y');
  }

  return renderAsciiSpriteToCanvas({
    width: 48,
    height: 48,
    rows: grid.map((r) => r.join('')),
    palette,
  });
}

export const RED_SKULL_PALETTE: Palette = {
  '.': '',
  'K': '#09090b',
  'R': '#dc2626', // crânio vermelho
  'M': '#7f1d1d', // sombra crânio / faixa
  'C': '#18181b', // casaco preto Hydra
  'D': '#27272a', // dobra casaco
  'Y': '#eab308', // insígnia dourada
  'W': '#f8fafc', // dentes / brilho
  'T': '#38bdf8', // energia tesseract
  'B': '#0284c7',
};

export function generateRedSkullCanvas(
  phase: 1 | 2,
  pose: 'idle' | 'walk' | 'attack' | 'cast' | 'stagger' | 'down'
): HTMLCanvasElement {
  const grid = createGrid(48);
  const { rect, plot } = makeHelpers(grid);

  if (pose === 'down') {
    rect(8, 36, 32, 8, 'C');
    rect(7, 36, 8, 7, 'R');
    return renderAsciiSpriteToCanvas({
      width: 48,
      height: 48,
      rows: grid.map((r) => r.join('')),
      palette: RED_SKULL_PALETTE,
    });
  }

  const bobY = pose === 'walk' ? -1 : pose === 'stagger' ? 2 : 0;

  // Crânio Vermelho
  rect(19, 5 + bobY, 10, 10, 'R');
  rect(18, 7 + bobY, 12, 6, 'R');
  rect(20, 8 + bobY, 3, 2, 'K');
  rect(26, 8 + bobY, 3, 2, 'K');
  if (phase === 2) {
    plot(21, 9 + bobY, 'T');
    plot(27, 9 + bobY, 'T');
  }
  rect(21, 13 + bobY, 6, 2, 'W'); // dentes

  // Casaco longo militar Hydra
  rect(15, 15 + bobY, 18, 18, 'C');
  rect(17, 16 + bobY, 14, 15, 'D');
  rect(15, 15 + bobY, 3, 18, 'M');
  rect(22, 18 + bobY, 4, 2, 'Y');
  rect(15, 25 + bobY, 18, 2, 'M');

  // Braço & Arma / Tesseract
  if (pose === 'attack' || pose === 'cast') {
    rect(31, 17 + bobY, 10, 4, 'C');
    if (phase === 2 || pose === 'cast') {
      rect(39, 15 + bobY, 5, 6, 'T');
      rect(40, 16 + bobY, 3, 4, 'W');
    } else {
      rect(39, 17 + bobY, 5, 2, 'D');
      plot(43, 17 + bobY, 'T');
    }
  } else {
    rect(31, 18 + bobY, 5, 10, 'C');
    if (phase === 2) {
      rect(32, 26 + bobY, 4, 4, 'T');
    }
  }

  // Botas
  const stride = pose === 'walk' ? 2 : 0;
  rect(17 - stride, 33 + bobY, 5, 10, 'C');
  rect(16 - stride, 41 + bobY, 6, 4, 'K');
  rect(26 + stride, 33 + bobY, 5, 10, 'D');
  rect(26 + stride, 41 + bobY, 6, 4, 'K');

  return renderAsciiSpriteToCanvas({
    width: 48,
    height: 48,
    rows: grid.map((r) => r.join('')),
    palette: RED_SKULL_PALETTE,
  });
}

export function generatePickupCanvas(kind: 'ration' | 'battery' | 'intel'): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  if (kind === 'ration') {
    // Kit Médico / Ração
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(6, 10, 20, 14);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(6, 10, 20, 14);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(14, 12, 4, 10);
    ctx.fillRect(11, 15, 10, 4);
  } else if (kind === 'battery') {
    // Bateria Azul do Tesseract
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(9, 7, 14, 18);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(11, 10, 10, 12);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(13, 12, 6, 8);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(13, 5, 6, 3);
  } else {
    // Documentos Secretos
    ctx.fillStyle = '#d4a373';
    ctx.fillRect(7, 8, 18, 16);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(10, 11, 8, 3);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(10, 16, 12, 2);
    ctx.fillRect(10, 20, 10, 2);
  }

  return canvas;
}

export function generateShieldProjectileCanvas(): HTMLCanvasElement {
  const grid = createGrid(32);
  const cx = 16;
  const cy = 16;
  const radius = 10;

  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= radius) {
        if (d > radius - 1.2) grid[y][x] = 'K';
        else if (d > radius - 3.2) grid[y][x] = 'R';
        else if (d > radius - 5.2) grid[y][x] = 'W';
        else if (d > radius - 7.0) grid[y][x] = 'R';
        else grid[y][x] = 'B';
      }
    }
  }
  grid[cy][cx] = 'W';
  grid[cy - 1][cx] = 'W';
  grid[cy + 1][cx] = 'W';
  grid[cy][cx - 1] = 'W';
  grid[cy][cx + 1] = 'W';

  return renderAsciiSpriteToCanvas({
    width: 32,
    height: 32,
    rows: grid.map((r) => r.join('')),
    palette: CAP_PALETTE,
  });
}

export function generatePortraitDataUrl(speaker: 'CAP' | 'PEGGY' | 'RED_SKULL'): string {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  if (speaker === 'CAP') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(6, 4, 20, 14);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(14, 6, 4, 5);
    ctx.fillStyle = '#f5cba7';
    ctx.fillRect(8, 16, 16, 10);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(10, 15, 4, 2);
    ctx.fillRect(18, 15, 4, 2);
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(4, 26, 24, 6);
  } else if (speaker === 'PEGGY') {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(6, 4, 20, 18);
    ctx.fillStyle = '#f5cba7';
    ctx.fillRect(9, 10, 14, 14);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(13, 20, 6, 2);
    ctx.fillStyle = '#14532d';
    ctx.fillRect(5, 24, 22, 8);
  } else {
    ctx.fillStyle = '#1a0505';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(7, 5, 18, 20);
    ctx.fillStyle = '#000000';
    ctx.fillRect(10, 12, 4, 4);
    ctx.fillRect(18, 12, 4, 4);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(11, 21, 10, 3);
  }

  return canvas.toDataURL();
}
