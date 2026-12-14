import ansiEscapes from 'ansi-escapes';
import { ColorManager, type RGB } from './ColorManager.js';
import { FrameBuffer } from './FrameBuffer.js';
import type { Terminal } from './Terminal.js';

/**
 * Double-buffered terminal renderer that diffs the next frame against the
 * currently displayed frame and emits minimal ANSI cursor & color updates.
 */
export class Renderer {
  private readonly terminal: Terminal;
  public readonly colorManager: ColorManager;
  private frontBuffer: FrameBuffer;
  private backBuffer: FrameBuffer;
  private fullRedrawPending = true;

  constructor(terminal: Terminal, colorManager: ColorManager, width: number, height: number) {
    this.terminal = terminal;
    this.colorManager = colorManager;
    this.frontBuffer = new FrameBuffer(width, height);
    this.backBuffer = new FrameBuffer(width, height);
  }

  public getBackBuffer(): FrameBuffer {
    return this.backBuffer;
  }

  public resize(width: number, height: number): void {
    this.frontBuffer.resize(width, height);
    this.backBuffer.resize(width, height);
    this.forceFullRedraw();
  }

  public forceFullRedraw(): void {
    this.fullRedrawPending = true;
    this.frontBuffer.clear();
  }

  /**
   * Flushes differences from backBuffer to the terminal in a single write.
   */
  public render(): void {
    const width = this.backBuffer.width;
    const height = this.backBuffer.height;
    const chunks: string[] = [];

    if (this.fullRedrawPending) {
      chunks.push('\x1b[0m', ansiEscapes.clearScreen);
      this.fullRedrawPending = false;
    }

    let cursorX = -1;
    let cursorY = -1;
    let activeFg: RGB | null = null;
    let activeBg: RGB | null = null;
    let activeBold = false;
    let activeDim = false;
    let styleDirty = false;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const next = this.backBuffer.getCell(x, y);
        const prev = this.frontBuffer.getCell(x, y);
        if (!next || !prev) continue;

        // Skip continuation cells for wide Unicode characters
        if (next.width === 0) continue;

        if (FrameBuffer.cellsEqual(next, prev)) {
          continue;
        }

        if (cursorX !== x || cursorY !== y) {
          chunks.push(ansiEscapes.cursorTo(x, y));
          cursorX = x;
          cursorY = y;
        }

        const fgChanged = !ColorManager.equals(activeFg, next.fg);
        const bgChanged = !ColorManager.equals(activeBg, next.bg);
        const boldChanged = activeBold !== next.bold;
        const dimChanged = activeDim !== next.dim;

        if (fgChanged || bgChanged || boldChanged || dimChanged || styleDirty) {
          const resetNeeded =
            (activeBold && !next.bold) ||
            (activeDim && !next.dim) ||
            (activeFg !== null && next.fg === null) ||
            (activeBg !== null && next.bg === null);

          if (resetNeeded) {
            chunks.push('\x1b[0m');
            activeFg = null;
            activeBg = null;
            activeBold = false;
            activeDim = false;
          }

          if (next.bold && !activeBold) {
            chunks.push('\x1b[1m');
            activeBold = true;
          }
          if (next.dim && !activeDim) {
            chunks.push('\x1b[2m');
            activeDim = true;
          }
          if (next.fg && !ColorManager.equals(activeFg, next.fg)) {
            chunks.push(this.colorManager.formatFg(next.fg));
            activeFg = next.fg;
          }
          if (next.bg && !ColorManager.equals(activeBg, next.bg)) {
            chunks.push(this.colorManager.formatBg(next.bg));
            activeBg = next.bg;
          }
          styleDirty = false;
        }

        chunks.push(next.char);
        cursorX += next.width;
      }
    }

    if (chunks.length > 0) {
      chunks.push('\x1b[0m');
      this.terminal.write(chunks.join(''));
      this.frontBuffer.copyFrom(this.backBuffer);
    }
  }
}
