export type Palette = Record<string, string>;

export interface PixelFrameSpec {
  width: number;
  height: number;
  rows: string[];
  palette: Palette;
}

/** Paleta 3-tons Heroico Arcade 16-bit do Capitão América */
export const CAP_PALETTE: Palette = {
  '.': '',
  'K': '#090d16', // auto-outline escuro
  'H': '#3b82f6', // azul highlight
  'B': '#1d4ed8', // azul base
  'D': '#1e3a8a', // azul shadow
  'W': '#f8fafc', // branco highlight
  'G': '#cbd5e1', // branco shadow
  'P': '#f87171', // vermelho highlight
  'R': '#dc2626', // vermelho base
  'M': '#991b1b', // vermelho shadow
  'S': '#fde2c4', // pele highlight
  'N': '#f5cba7', // pele base
  'T': '#d49b6a', // pele shadow
  'E': '#0f172a', // olho
  'Y': '#facc15', // dourado
  'C': '#38bdf8', // smear / energia ciano
};

export const HYDRA_TROOPER_PALETTE: Palette = {
  '.': '',
  'K': '#090d08',
  'H': '#65a30d', // verde highlight
  'U': '#3f6212', // verde base
  'D': '#1a2e05', // verde shadow
  'Y': '#facc15', // amarelo highlight
  'O': '#ca8a04', // amarelo shadow
  'L': '#bef264', // visor limão
  'B': '#374151', // cinza botas/cinto
  'A': '#1f2937', // cinza shadow
  'W': '#f8fafc',
  'R': '#dc2626',
  'C': '#fde047', // faísca stun
};

export const HYDRA_GUNNER_PALETTE: Palette = {
  '.': '',
  'K': '#090d16',
  'H': '#3b82f6',
  'U': '#1e3a8a',
  'D': '#0f172a',
  'Y': '#38bdf8',
  'O': '#0284c7',
  'L': '#7dd3fc',
  'B': '#475569',
  'A': '#1e293b',
  'W': '#f8fafc',
  'R': '#0ea5e9',
  'C': '#fde047',
};

export const HYDRA_SHOCK_PALETTE: Palette = {
  '.': '',
  'K': '#090d08',
  'H': '#6b7280',
  'U': '#374151',
  'D': '#111827',
  'Y': '#ef4444',
  'O': '#991b1b',
  'L': '#facc15',
  'B': '#4b5563',
  'A': '#1f2937',
  'W': '#e5e7eb',
  'R': '#dc2626',
  'C': '#fde047',
};

export const HYDRA_HEAVY_PALETTE: Palette = {
  '.': '',
  'K': '#090d08',
  'H': '#65a30d',
  'U': '#365314',
  'D': '#1a2e05',
  'Y': '#fb923c',
  'O': '#c2410c',
  'L': '#ef4444',
  'B': '#475569',
  'A': '#1e293b',
  'W': '#f8fafc',
  'R': '#dc2626',
  'C': '#fde047',
};

export const HYDRA_SUBBOSS_PALETTE: Palette = {
  '.': '',
  'K': '#090d08',
  'H': '#b91c1c',
  'U': '#7f1d1d',
  'D': '#450a0a',
  'Y': '#38bdf8',
  'O': '#0284c7',
  'L': '#fde047',
  'B': '#334155',
  'A': '#0f172a',
  'W': '#f8fafc',
  'R': '#ef4444',
  'C': '#fde047',
};

export const RED_SKULL_PALETTE: Palette = {
  '.': '',
  'K': '#09090b',
  'P': '#f87171', // crânio highlight
  'R': '#dc2626', // crânio base
  'M': '#7f1d1d', // crânio shadow
  'H': '#3f3f46', // casaco highlight
  'C': '#18181b', // casaco base
  'D': '#09090b', // casaco shadow
  'Y': '#facc15', // dourado
  'W': '#f8fafc', // dentes / brilho
  'T': '#38bdf8', // energia tesseract
  'B': '#0284c7', // tesseract shadow
};

export type CapPose =
  | 'idle1'
  | 'idle2'
  | 'walk1'
  | 'walk2'
  | 'walk3'
  | 'walk4'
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
  | 'hurt'
  | 'stunned';

export type EnemyPose =
  | 'idle1'
  | 'idle2'
  | 'walk1'
  | 'walk2'
  | 'walk3'
  | 'walk4'
  | 'windup'
  | 'attack'
  | 'hurt'
  | 'stunned'
  | 'down';

/**
 * Pós-processamento O(W*H): aplica contorno escuro de 1px em todas as bordas externas da matriz ASCII.
 */
function applyAutoOutline(grid: string[][], outlineChar = 'K'): void {
  const h = grid.length;
  const w = grid[0].length;
  const toOutline: Array<[number, number]> = [];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (grid[y][x] !== '.') continue;
      const hasNeighbor =
        (y > 0 && grid[y - 1][x] !== '.') ||
        (y < h - 1 && grid[y + 1][x] !== '.') ||
        (x > 0 && grid[y][x - 1] !== '.') ||
        (x < w - 1 && grid[y][x + 1] !== '.');
      if (hasNeighbor) {
        toOutline.push([x, y]);
      }
    }
  }

  for (const [x, y] of toOutline) {
    grid[y][x] = outlineChar;
  }
}

export function renderAsciiSpriteToCanvas(spec: PixelFrameSpec): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = spec.width;
  canvas.height = spec.height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < spec.height; y++) {
    const row = spec.rows[y] ?? '';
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

function createGrid(size: number): string[][] {
  return Array.from({ length: size }, () => Array(size).fill('.'));
}

function makeHelpers(grid: string[][]) {
  const h = grid.length;
  const w = grid[0].length;
  const plot = (x: number, y: number, ch: string) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix >= 0 && ix < w && iy >= 0 && iy < h) {
      grid[iy][ix] = ch;
    }
  };
  const rect = (x: number, y: number, rw: number, rh: number, ch: string) => {
    for (let dy = 0; dy < rh; dy++) {
      for (let dx = 0; dx < rw; dx++) {
        plot(x + dx, y + dy, ch);
      }
    }
  };
  const arcSmear = (cx: number, cy: number, radius: number, startRad: number, endRad: number, ch: string) => {
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const a = startRad + ((endRad - startRad) * i) / steps;
      plot(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, ch);
      plot(cx + Math.cos(a) * (radius - 1), cy + Math.sin(a) * (radius - 1), 'W');
    }
  };
  return { plot, rect, arcSmear };
}

/**
 * Gera sprite 48x48 Heroico Arcade 16-bit do Capitão América com sombreamento 3-tons,
 * auto-outline, 4 frames de caminhada e smear frames de combate.
 */
export function generateCapSpriteCanvas(pose: CapPose, withShield: boolean): HTMLCanvasElement {
  const grid = createGrid(48);
  const { plot, rect, arcSmear } = makeHelpers(grid);

  const drawShield = (cx: number, cy: number, radius: number, glow = false) => {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const d = Math.hypot(dx, dy);
        if (d <= radius + 0.25) {
          if (d > radius - 1.0) plot(cx + dx, cy + dy, glow ? 'C' : 'K');
          else if (d > radius - 2.6) plot(cx + dx, cy + dy, dx + dy < 0 ? 'P' : 'R');
          else if (d > radius - 4.2) plot(cx + dx, cy + dy, dx + dy < 0 ? 'W' : 'G');
          else if (d > radius - 5.6) plot(cx + dx, cy + dy, 'R');
          else plot(cx + dx, cy + dy, 'B');
        }
      }
    }
    // Estrela 5-pontas simplificada
    plot(cx, cy, 'W');
    plot(cx, cy - 1, 'W');
    plot(cx - 1, cy, 'W');
    plot(cx + 1, cy, 'W');
    plot(cx, cy + 1, 'W');
  };

  const bobY =
    pose === 'idle2'
      ? 1
      : pose === 'walk1' || pose === 'walk3'
        ? -1
        : pose === 'jump' || pose === 'attack4'
          ? -3
          : pose === 'hurt'
            ? 1
            : 0;

  // Capacete com 'A' e asinhas (linhas 6..17)
  rect(19, 6 + bobY, 10, 3, 'H');
  rect(17, 8 + bobY, 14, 5, 'B');
  rect(17, 11 + bobY, 3, 4, 'D');
  // 'A' branco na testa
  rect(23, 7 + bobY, 2, 3, 'W');
  plot(22, 9 + bobY, 'W');
  plot(25, 9 + bobY, 'W');
  // Asinha lateral branca
  rect(16, 9 + bobY, 2, 3, 'W');
  plot(15, 9 + bobY, 'W');

  // Rosto 3 tons
  rect(20, 12 + bobY, 10, 4, 'N');
  rect(20, 12 + bobY, 3, 4, 'T');
  rect(26, 12 + bobY, 3, 1, 'S');
  plot(27, 13 + bobY, 'E'); // olho determinado
  rect(21, 16 + bobY, 8, 1, 'T');

  // Torso atlético ombros largos (linhas 17..30)
  rect(15, 17 + bobY, 18, 8, 'B');
  rect(15, 17 + bobY, 4, 8, 'D');
  rect(28, 17 + bobY, 5, 4, 'H'); // highlight peitoral
  // Estrela peitoral
  plot(24, 19 + bobY, 'W');
  rect(23, 20 + bobY, 3, 1, 'W');
  plot(24, 21 + bobY, 'W');
  plot(23, 22 + bobY, 'G');
  plot(25, 22 + bobY, 'G');

  // Listras abdominais vermelho/branco
  rect(17, 25 + bobY, 3, 5, 'W');
  rect(20, 25 + bobY, 3, 5, 'R');
  rect(23, 25 + bobY, 3, 5, 'W');
  rect(26, 25 + bobY, 3, 5, 'R');
  rect(29, 25 + bobY, 2, 5, 'G');

  // Cinto tático e fivela dourada
  rect(16, 30 + bobY, 16, 2, 'M');
  rect(22, 30 + bobY, 4, 2, 'Y');

  // Braço frontal + smear frames
  if (pose === 'attack1') {
    rect(30, 19 + bobY, 9, 4, 'H');
    rect(38, 19 + bobY, 5, 4, 'R');
    rect(39, 19 + bobY, 3, 2, 'P');
    arcSmear(37, 21 + bobY, 7, -0.7, 0.7, 'W');
  } else if (pose === 'attack2') {
    rect(29, 18 + bobY, 10, 4, 'B');
    rect(38, 17 + bobY, 5, 5, 'P');
    arcSmear(38, 19 + bobY, 8, -0.9, 0.5, 'C');
  } else if (pose === 'attack4') {
    rect(27, 10 + bobY, 5, 10, 'H');
    rect(27, 6 + bobY, 5, 5, 'P');
    arcSmear(29, 14 + bobY, 11, -1.7, -0.2, 'C');
  } else if (pose === 'throw' || pose === 'grab') {
    rect(30, 18 + bobY, 8, 4, 'B');
    rect(37, 18 + bobY, 4, 3, 'R');
  } else {
    rect(29, 19 + bobY, 4, 7, 'B');
    rect(29, 26 + bobY, 4, 4, 'R');
    rect(29, 26 + bobY, 4, 1, 'P');
  }

  // Pernas e Botas vermelhas com dobra (4 frames de caminhada)
  if (pose === 'walk1') {
    rect(15, 32, 6, 8, 'B');
    rect(13, 40, 7, 6, 'R');
    rect(26, 32, 6, 8, 'D');
    rect(27, 40, 8, 6, 'M');
  } else if (pose === 'walk2' || pose === 'walk4') {
    rect(18, 32, 5, 8, 'B');
    rect(18, 40, 6, 6, 'R');
    rect(24, 32, 5, 8, 'D');
    rect(24, 40, 7, 6, 'M');
  } else if (pose === 'walk3') {
    rect(25, 32, 6, 8, 'B');
    rect(26, 40, 8, 6, 'R');
    rect(16, 32, 6, 8, 'D');
    rect(14, 40, 7, 6, 'M');
  } else if (pose === 'jump') {
    rect(16, 29, 6, 6, 'B');
    rect(14, 35, 7, 5, 'R');
    rect(26, 31, 6, 6, 'D');
    rect(27, 37, 8, 4, 'M');
  } else {
    rect(16, 32 + bobY, 6, 8, 'B');
    rect(15, 40 + bobY, 7, 6, 'R');
    rect(15, 40 + bobY, 7, 1, 'P');
    rect(26, 32 + bobY, 6, 8, 'D');
    rect(26, 40 + bobY, 8, 6, 'R');
    rect(26, 40 + bobY, 8, 1, 'P');
  }

  // Escudo de Vibranium
  if (withShield) {
    if (pose === 'guard' || pose === 'parry') {
      drawShield(33, 22 + bobY, 8, pose === 'parry');
    } else if (pose === 'bash' || pose === 'charging') {
      drawShield(36, 23 + bobY, 8, pose === 'charging');
      arcSmear(37, 23 + bobY, 10, -0.8, 0.8, 'C');
    } else if (pose === 'attack3') {
      drawShield(35, 22 + bobY, 7, true);
      arcSmear(35, 22 + bobY, 9, -0.7, 0.7, 'W');
    } else if (pose === 'attack1' || pose === 'attack2') {
      drawShield(17, 23 + bobY, 6);
    } else {
      drawShield(18, 24 + bobY, 7);
    }
  }

  applyAutoOutline(grid, 'K');

  return renderAsciiSpriteToCanvas({
    width: 48,
    height: 48,
    rows: grid.map((r) => r.join('')),
    palette: CAP_PALETTE,
  });
}

/**
 * Gera sprite 48x48 (soldados) ou 64x64 (heavy/subboss) para os inimigos da Hydra.
 */
export function generateHydraEnemyCanvas(
  kind: 'trooper' | 'gunner' | 'shock' | 'heavy' | 'subboss',
  pose: EnemyPose,
  guardBroken = false
): HTMLCanvasElement {
  if (kind === 'heavy' || kind === 'subboss') {
    return generateLargeHydraCanvas(kind, pose, guardBroken);
  }

  const grid = createGrid(48);
  const { rect, plot, arcSmear } = makeHelpers(grid);
  const palette =
    kind === 'trooper'
      ? HYDRA_TROOPER_PALETTE
      : kind === 'gunner'
        ? HYDRA_GUNNER_PALETTE
        : HYDRA_SHOCK_PALETTE;

  if (pose === 'down') {
    rect(9, 36, 30, 8, 'U');
    rect(7, 37, 6, 7, 'D');
    rect(35, 37, 6, 7, 'B');
    plot(12, 39, 'L');
    applyAutoOutline(grid, 'K');
    return renderAsciiSpriteToCanvas({
      width: 48,
      height: 48,
      rows: grid.map((r) => r.join('')),
      palette,
    });
  }

  const bobY =
    pose === 'idle2'
      ? 1
      : pose === 'walk1' || pose === 'walk3'
        ? -1
        : pose === 'hurt' || pose === 'stunned'
          ? 2
          : 0;

  // Mochila-reator do Atirador ou mochila militar do Trooper
  if (kind === 'gunner') {
    rect(11, 18 + bobY, 5, 11, 'A');
    rect(12, 20 + bobY, 3, 6, 'Y'); // núcleo Tesseract nas costas
  } else if (kind === 'trooper') {
    rect(12, 19 + bobY, 4, 9, 'D');
  }

  // Capacete Hydra 3 tons
  rect(18, 7 + bobY, 12, 9, 'U');
  rect(17, 10 + bobY, 14, 6, 'D');
  rect(20, 7 + bobY, 8, 2, 'H');
  rect(25, 11 + bobY, 6, 3, 'L'); // visor brilhante
  rect(21, 8 + bobY, 3, 2, 'Y'); // emblema testa

  // Torso + ombreiras
  rect(16, 17 + bobY, 16, 13, 'U');
  rect(16, 17 + bobY, 4, 13, 'D');
  rect(28, 17 + bobY, 4, 5, 'H');
  rect(17, 20 + bobY, 14, 3, 'Y'); // suspensório/faixa
  rect(16, 29 + bobY, 16, 3, 'B'); // cinto

  // Braço / Arma
  if (kind === 'gunner') {
    const gunY = pose === 'windup' ? 17 + bobY : 20 + bobY;
    rect(27, gunY, 13, 4, 'B');
    rect(37, gunY, 4, 3, 'L');
    plot(15, 22 + bobY, 'Y'); // cabo ligado à mochila
  } else if (pose === 'attack') {
    rect(29, 19 + bobY, 10, 4, 'H');
    rect(38, 19 + bobY, 4, 4, 'B');
    arcSmear(37, 21 + bobY, 7, -0.7, 0.7, 'W');
  } else if (pose === 'windup') {
    rect(26, 14 + bobY, 5, 7, 'U');
    rect(27, 11 + bobY, 4, 4, 'B');
  } else {
    rect(28, 20 + bobY, 5, 8, 'U');
    rect(28, 27 + bobY, 5, 3, 'B');
  }

  // Pernas (4 frames de caminhada)
  if (pose === 'walk1') {
    rect(15, 32, 6, 8, 'U');
    rect(13, 40, 7, 6, 'B');
    rect(26, 32, 6, 8, 'D');
    rect(27, 40, 7, 6, 'A');
  } else if (pose === 'walk2' || pose === 'walk4') {
    rect(18, 32, 5, 8, 'U');
    rect(18, 40, 6, 6, 'B');
    rect(24, 32, 5, 8, 'D');
    rect(24, 40, 6, 6, 'A');
  } else if (pose === 'walk3') {
    rect(25, 32, 6, 8, 'U');
    rect(26, 40, 7, 6, 'B');
    rect(16, 32, 6, 8, 'D');
    rect(14, 40, 7, 6, 'A');
  } else {
    rect(16, 32 + bobY, 6, 8, 'U');
    rect(15, 40 + bobY, 7, 6, 'B');
    rect(26, 32 + bobY, 6, 8, 'D');
    rect(26, 40 + bobY, 7, 6, 'A');
  }

  // Escudo balístico do Soldado de Choque (some quando guardBroken = true!)
  if (kind === 'shock' && !guardBroken && pose !== 'hurt' && pose !== 'stunned') {
    rect(32, 12 + bobY, 7, 25, 'B');
    rect(34, 14 + bobY, 4, 21, 'H');
    rect(33, 21 + bobY, 5, 6, 'Y'); // insígnia Hydra
  }

  // Estrelas de atordoamento
  if (pose === 'stunned') {
    plot(17, 4, 'C');
    plot(24, 3, 'W');
    plot(31, 4, 'C');
  }

  applyAutoOutline(grid, 'K');

  return renderAsciiSpriteToCanvas({
    width: 48,
    height: 48,
    rows: grid.map((r) => r.join('')),
    palette,
  });
}

function generateLargeHydraCanvas(
  kind: 'heavy' | 'subboss',
  pose: EnemyPose,
  guardBroken: boolean
): HTMLCanvasElement {
  const grid = createGrid(64);
  const { rect, plot, arcSmear } = makeHelpers(grid);
  const palette = kind === 'heavy' ? HYDRA_HEAVY_PALETTE : HYDRA_SUBBOSS_PALETTE;

  if (pose === 'down') {
    rect(10, 48, 44, 10, 'U');
    rect(8, 50, 8, 8, 'D');
    rect(48, 50, 8, 8, 'B');
    applyAutoOutline(grid, 'K');
    return renderAsciiSpriteToCanvas({
      width: 64,
      height: 64,
      rows: grid.map((r) => r.join('')),
      palette,
    });
  }

  const bobY =
    pose === 'idle2'
      ? 1
      : pose === 'walk1' || pose === 'walk3'
        ? -1
        : pose === 'hurt' || pose === 'stunned'
          ? 2
          : 0;

  // Tanques traseiros no Sub-chefe
  if (kind === 'subboss') {
    rect(12, 20 + bobY, 7, 16, 'B');
    rect(13, 22 + bobY, 4, 10, 'Y');
  }

  // Cabeça blindada
  rect(24, 8 + bobY, 16, 11, 'U');
  rect(22, 11 + bobY, 20, 7, 'D');
  rect(31, 13 + bobY, 8, 3, 'L');
  if (kind === 'subboss') {
    rect(29, 5 + bobY, 6, 4, 'Y'); // crista de comando
  }

  // Ombreiras massivas + Torso 3 tons
  rect(14, 19 + bobY, 36, 20, 'U');
  rect(15, 20 + bobY, 9, 9, 'H');
  rect(40, 20 + bobY, 9, 9, 'D');
  rect(24, 25 + bobY, 16, 5, 'Y');
  plot(32, 27 + bobY, 'W');

  // Braços
  if (pose === 'attack') {
    rect(44, 24 + bobY, 14, 7, 'H');
    rect(54, 22 + bobY, 7, 10, 'Y');
    arcSmear(52, 27 + bobY, 10, -0.8, 0.8, 'W');
  } else if (pose === 'windup') {
    rect(40, 14 + bobY, 9, 12, 'U');
    rect(41, 10 + bobY, 8, 5, 'Y');
  } else {
    rect(44, 24 + bobY, 8, 16, 'U');
    rect(44, 37 + bobY, 8, 5, 'B');
  }

  // Pernas pesadas
  const stride = pose === 'walk1' ? 3 : pose === 'walk3' ? -2 : 0;
  rect(19 - stride, 39 + bobY, 9, 13, 'U');
  rect(18 - stride, 52 + bobY, 10, 8, 'B');
  rect(36 + stride, 39 + bobY, 9, 13, 'D');
  rect(36 + stride, 52 + bobY, 10, 8, 'A');

  // Escudo-canhão frontal do Sub-chefe
  if (kind === 'subboss' && !guardBroken && pose !== 'hurt' && pose !== 'stunned') {
    rect(46, 18 + bobY, 8, 27, 'B');
    rect(48, 20 + bobY, 5, 23, 'A');
    rect(47, 27 + bobY, 5, 7, 'Y');
  }

  if (pose === 'stunned') {
    plot(24, 4, 'C');
    plot(32, 2, 'W');
    plot(40, 4, 'C');
  }

  applyAutoOutline(grid, 'K');

  return renderAsciiSpriteToCanvas({
    width: 64,
    height: 64,
    rows: grid.map((r) => r.join('')),
    palette,
  });
}

/**
 * Gera sprite 64x64 do Caveira Vermelha com sobretudo longo, ombreiras douradas
 * e poder cósmico do Tesseract na Fase 2.
 */
export function generateRedSkullCanvas(
  phase: 1 | 2,
  pose: 'idle1' | 'idle2' | 'walk' | 'attack' | 'cast' | 'stagger' | 'down'
): HTMLCanvasElement {
  const grid = createGrid(64);
  const { rect, plot, arcSmear } = makeHelpers(grid);

  if (pose === 'down') {
    rect(10, 48, 44, 10, 'C');
    rect(9, 48, 10, 9, 'R');
    applyAutoOutline(grid, 'K');
    return renderAsciiSpriteToCanvas({
      width: 64,
      height: 64,
      rows: grid.map((r) => r.join('')),
      palette: RED_SKULL_PALETTE,
    });
  }

  const bobY = pose === 'idle2' ? 1 : pose === 'walk' ? -1 : pose === 'stagger' ? 2 : 0;

  // Crânio Vermelho 3 tons
  rect(25, 7 + bobY, 14, 13, 'R');
  rect(24, 9 + bobY, 16, 8, 'R');
  rect(27, 7 + bobY, 10, 2, 'P');
  rect(26, 11 + bobY, 4, 3, 'K');
  rect(34, 11 + bobY, 4, 3, 'K');
  if (phase === 2) {
    rect(27, 12 + bobY, 2, 2, 'T');
    rect(35, 12 + bobY, 2, 2, 'T');
  }
  rect(28, 17 + bobY, 8, 3, 'W');
  plot(30, 18 + bobY, 'M');
  plot(33, 18 + bobY, 'M');

  // Gola alta e sobretudo longo militar
  rect(21, 18 + bobY, 22, 4, 'M');
  rect(20, 21 + bobY, 24, 24, 'C');
  rect(23, 22 + bobY, 18, 21, 'H');
  rect(20, 21 + bobY, 4, 24, 'M');
  rect(19, 21 + bobY, 6, 4, 'Y'); // ombreira dourada
  rect(39, 21 + bobY, 6, 4, 'Y');
  rect(20, 34 + bobY, 24, 3, 'M');

  // Braço & Pistola Luger / Cubo do Tesseract
  if (pose === 'attack' || pose === 'cast') {
    rect(41, 23 + bobY, 13, 5, 'C');
    if (phase === 2 || pose === 'cast') {
      rect(52, 20 + bobY, 7, 8, 'T');
      rect(54, 22 + bobY, 4, 4, 'W');
      arcSmear(54, 24 + bobY, 9, -0.9, 0.9, 'T');
    } else {
      rect(52, 23 + bobY, 7, 3, 'H');
      plot(58, 23 + bobY, 'T');
    }
  } else {
    rect(41, 24 + bobY, 6, 13, 'C');
    if (phase === 2) {
      rect(42, 34 + bobY, 6, 6, 'T');
      rect(44, 36 + bobY, 2, 2, 'W');
    }
  }

  if (pose === 'stagger') {
    plot(24, 4, 'T');
    plot(32, 3, 'W');
    plot(40, 4, 'T');
  }

  // Botas
  const stride = pose === 'walk' ? 3 : 0;
  rect(22 - stride, 45 + bobY, 7, 12, 'C');
  rect(21 - stride, 55 + bobY, 8, 5, 'D');
  rect(35 + stride, 45 + bobY, 7, 12, 'H');
  rect(35 + stride, 55 + bobY, 8, 5, 'D');

  applyAutoOutline(grid, 'K');

  return renderAsciiSpriteToCanvas({
    width: 64,
    height: 64,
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
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(6, 10, 20, 14);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(6, 10, 20, 14);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(14, 12, 4, 10);
    ctx.fillRect(11, 15, 10, 4);
  } else if (kind === 'battery') {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(9, 7, 14, 18);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(11, 10, 10, 12);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(13, 12, 6, 8);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(13, 5, 6, 3);
  } else {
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

/** Fallback procedural caso o PNG do retrato em /public/assets/portraits/ não carregue. */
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
