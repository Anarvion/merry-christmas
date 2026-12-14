import stringWidth from 'string-width';
import { ColorManager, type RGB } from './ColorManager.js';

export interface CellStyle {
  fg?: RGB | null;
  bg?: RGB | null;
  bold?: boolean;
  dim?: boolean;
}

export interface Cell {
  char: string;
  fg: RGB | null;
  bg: RGB | null;
  bold: boolean;
  dim: boolean;
  /** 1 for normal chars, 2 for wide chars, 0 for trailing continuation cell of a wide char. */
  width: number;
}

/**
 * 2D character cell buffer with pre-allocated cells and Unicode width awareness.
 */
export class FrameBuffer {
  public width: number;
  public height: number;
  private cells: Cell[];

  constructor(width: number, height: number) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.cells = FrameBuffer.allocate(this.width * this.height);
  }

  private static allocate(count: number): Cell[] {
    const arr: Cell[] = new Array(count);
    for (let i = 0; i < count; i++) {
      arr[i] = {
        char: ' ',
        fg: null,
        bg: null,
        bold: false,
        dim: false,
        width: 1,
      };
    }
    return arr;
  }

  public resize(width: number, height: number): void {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    this.cells = FrameBuffer.allocate(w * h);
  }

  public clear(bg: RGB | null = null): void {
    const len = this.cells.length;
    for (let i = 0; i < len; i++) {
      const cell = this.cells[i];
      cell.char = ' ';
      cell.fg = null;
      cell.bg = bg ? { r: bg.r, g: bg.g, b: bg.b } : null;
      cell.bold = false;
      cell.dim = false;
      cell.width = 1;
    }
  }

  public getCell(x: number, y: number): Cell | null {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) {
      return null;
    }
    return this.cells[y * this.width + x];
  }

  public setCell(x: number, y: number, char: string, style: CellStyle = {}): void {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 0 || iy < 0 || ix >= this.width || iy >= this.height) {
      return;
    }

    const w = Math.max(1, stringWidth(char));
    if (w === 2 && ix + 1 >= this.width) {
      // Wide character would clip at the right edge; skip to preserve alignment.
      return;
    }

    const idx = iy * this.width + ix;
    const cell = this.cells[idx];

    // If overwriting the trailing half of an existing wide char, clear its leading half.
    if (cell.width === 0 && ix > 0) {
      const prev = this.cells[idx - 1];
      prev.char = ' ';
      prev.width = 1;
    }

    // If overwriting the leading half of an existing wide char, clear its trailing half.
    if (cell.width === 2 && ix + 1 < this.width) {
      const next = this.cells[idx + 1];
      next.char = ' ';
      next.width = 1;
    }

    cell.char = char;
    cell.fg = style.fg !== undefined ? (style.fg ? { ...style.fg } : null) : cell.fg;
    cell.bg = style.bg !== undefined ? (style.bg ? { ...style.bg } : null) : cell.bg;
    cell.bold = style.bold ?? false;
    cell.dim = style.dim ?? false;
    cell.width = w;

    if (w === 2 && ix + 1 < this.width) {
      const next = this.cells[idx + 1];
      next.char = '';
      next.fg = cell.fg ? { ...cell.fg } : null;
      next.bg = cell.bg ? { ...cell.bg } : null;
      next.bold = cell.bold;
      next.dim = cell.dim;
      next.width = 0;
    }
  }

  /**
   * Draws a string horizontally starting at (x, y), respecting Unicode display widths.
   * Characters equal to ' ' can optionally be treated as transparent.
   */
  public drawText(
    x: number,
    y: number,
    text: string,
    style: CellStyle = {},
    transparentSpaces = false,
  ): void {
    const iy = Math.floor(y);
    if (iy < 0 || iy >= this.height) return;

    let cursorX = Math.floor(x);
    for (const ch of text) {
      const chWidth = stringWidth(ch);
      if (chWidth === 0) continue;

      if (cursorX >= this.width) break;
      if (cursorX + chWidth > 0) {
        if (!(transparentSpaces && ch === ' ')) {
          this.setCell(cursorX, iy, ch, style);
        }
      }
      cursorX += chWidth;
    }
  }

  public drawCenteredText(
    y: number,
    text: string,
    style: CellStyle = {},
    transparentSpaces = false,
  ): void {
    const w = stringWidth(text);
    const x = Math.floor((this.width - w) / 2);
    this.drawText(x, y, text, style, transparentSpaces);
  }

  public fillRect(
    x: number,
    y: number,
    w: number,
    h: number,
    char: string,
    style: CellStyle = {},
  ): void {
    const startX = Math.max(0, Math.floor(x));
    const startY = Math.max(0, Math.floor(y));
    const endX = Math.min(this.width, Math.floor(x + w));
    const endY = Math.min(this.height, Math.floor(y + h));

    for (let row = startY; row < endY; row++) {
      for (let col = startX; col < endX; col++) {
        this.setCell(col, row, char, style);
      }
    }
  }

  public copyFrom(other: FrameBuffer): void {
    if (this.width !== other.width || this.height !== other.height) {
      this.resize(other.width, other.height);
    }
    const len = this.cells.length;
    for (let i = 0; i < len; i++) {
      const src = other.cells[i];
      const dst = this.cells[i];
      dst.char = src.char;
      dst.fg = src.fg ? { r: src.fg.r, g: src.fg.g, b: src.fg.b } : null;
      dst.bg = src.bg ? { r: src.bg.r, g: src.bg.g, b: src.bg.b } : null;
      dst.bold = src.bold;
      dst.dim = src.dim;
      dst.width = src.width;
    }
  }

  public static cellsEqual(a: Cell, b: Cell): boolean {
    return (
      a.char === b.char &&
      a.width === b.width &&
      a.bold === b.bold &&
      a.dim === b.dim &&
      ColorManager.equals(a.fg, b.fg) &&
      ColorManager.equals(a.bg, b.bg)
    );
  }
}
