import { generatePortraitDataUrl } from '../assets/PixelSpriteGen';
import { DialogueLine } from '../levels/LevelTypes';

/**
 * Caixa de diálogo estilo HQ/Rádio Militar pulável.
 */
export class DialogueBox {
  private readonly root: HTMLElement;
  private readonly portraitEl: HTMLImageElement;
  private readonly nameEl: HTMLElement;
  private readonly textEl: HTMLElement;
  private lines: DialogueLine[] = [];
  private index = 0;
  private onComplete?: () => void;
  public active = false;

  constructor(container: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'hq-dialogue-backdrop';
    this.root.style.display = 'none';
    this.root.innerHTML = `
      <div class="hq-dialogue-box">
        <img class="hq-dialogue-portrait" id="hq-dlg-img" alt="Retrato" />
        <div class="hq-dialogue-body">
          <div class="hq-dialogue-header">
            <div class="hq-dialogue-name" id="hq-dlg-name"></div>
            <button class="hq-dialogue-skip" id="hq-dlg-skip" type="button">PULAR ⏭</button>
          </div>
          <div class="hq-dialogue-text" id="hq-dlg-text"></div>
          <div class="hq-dialogue-hint">Toque para continuar &nbsp;|&nbsp; [ESPAÇO / ENTER]</div>
        </div>
      </div>
    `;
    container.appendChild(this.root);

    this.portraitEl = this.root.querySelector('#hq-dlg-img')!;
    this.nameEl = this.root.querySelector('#hq-dlg-name')!;
    this.textEl = this.root.querySelector('#hq-dlg-text')!;

    this.root.querySelector('#hq-dlg-skip')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.skip();
    });
    this.root.addEventListener('click', () => this.advance());
  }

  public start(lines: DialogueLine[], onComplete: () => void): void {
    if (lines.length === 0) {
      onComplete();
      return;
    }
    this.lines = lines;
    this.index = 0;
    this.onComplete = onComplete;
    this.active = true;
    this.root.style.display = 'flex';
    this.renderCurrent();
  }

  public advance(): void {
    if (!this.active) return;
    this.index += 1;
    if (this.index >= this.lines.length) {
      this.skip();
    } else {
      this.renderCurrent();
    }
  }

  public skip(): void {
    if (!this.active) return;
    this.active = false;
    this.root.style.display = 'none';
    const cb = this.onComplete;
    this.onComplete = undefined;
    cb?.();
  }

  private renderCurrent(): void {
    const line = this.lines[this.index];
    const pngMap: Record<string, string> = {
      CAP: './assets/portraits/cap.png',
      PEGGY: './assets/portraits/peggy.png',
      RED_SKULL: './assets/portraits/red_skull.png',
    };
    this.portraitEl.onerror = () => {
      this.portraitEl.onerror = null;
      this.portraitEl.src = generatePortraitDataUrl(line.speaker);
    };
    this.portraitEl.src = pngMap[line.speaker] ?? generatePortraitDataUrl(line.speaker);
    this.nameEl.textContent = line.name;
    this.textEl.textContent = line.text;
  }
}
