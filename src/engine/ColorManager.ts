import chalk from 'chalk';
import { Random } from '../utils/Random.js';

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export type ColorMode = 'truecolor' | 'ansi256' | 'ansi16' | 'none';

/**
 * Handles 24-bit RGB color math, terminal capability detection,
 * and graceful fallback to 256-color or 16-color ANSI escape codes.
 */
export class ColorManager {
  public readonly mode: ColorMode;
  private intensity: number;

  constructor(intensity = 1.0) {
    this.intensity = Random.clamp(intensity, 0.1, 1.5);
    this.mode = ColorManager.detectColorMode();
  }

  public setIntensity(intensity: number): void {
    this.intensity = Random.clamp(intensity, 0.1, 1.5);
  }

  public getIntensity(): number {
    return this.intensity;
  }

  public static detectColorMode(): ColorMode {
    if (process.env.NO_COLOR !== undefined) {
      return 'none';
    }

    const colorTerm = (process.env.COLORTERM || '').toLowerCase();
    const termProgram = (process.env.TERM_PROGRAM || '').toLowerCase();
    const term = (process.env.TERM || '').toLowerCase();

    if (
      colorTerm === 'truecolor' ||
      colorTerm === '24bit' ||
      process.env.WT_SESSION !== undefined || // Windows Terminal supports 24-bit RGB
      termProgram === 'vscode' ||
      termProgram === 'wezterm' ||
      termProgram === 'iterm.app' ||
      chalk.level >= 3
    ) {
      return 'truecolor';
    }

    if (chalk.level === 2 || term.includes('256color')) {
      return 'ansi256';
    }

    if (chalk.level >= 1 || process.stdout.isTTY) {
      return 'ansi16';
    }

    return 'none';
  }

  public scale(color: RGB, factor = 1.0): RGB {
    const mult = factor * this.intensity;
    return {
      r: Math.round(Random.clamp(color.r * mult, 0, 255)),
      g: Math.round(Random.clamp(color.g * mult, 0, 255)),
      b: Math.round(Random.clamp(color.b * mult, 0, 255)),
    };
  }

  public static lerp(a: RGB, b: RGB, t: number): RGB {
    const k = Random.clamp(t, 0, 1);
    return {
      r: Math.round(a.r + (b.r - a.r) * k),
      g: Math.round(a.g + (b.g - a.g) * k),
      b: Math.round(a.b + (b.b - a.b) * k),
    };
  }

  public static hsvToRgb(h: number, s: number, v: number): RGB {
    const hue = ((h % 360) + 360) % 360;
    const sat = Random.clamp(s, 0, 1);
    const val = Random.clamp(v, 0, 1);

    const c = val * sat;
    const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
    const m = val - c;

    let r1 = 0;
    let g1 = 0;
    let b1 = 0;

    if (hue < 60) {
      r1 = c; g1 = x; b1 = 0;
    } else if (hue < 120) {
      r1 = x; g1 = c; b1 = 0;
    } else if (hue < 180) {
      r1 = 0; g1 = c; b1 = x;
    } else if (hue < 240) {
      r1 = 0; g1 = x; b1 = c;
    } else if (hue < 300) {
      r1 = x; g1 = 0; b1 = c;
    } else {
      r1 = c; g1 = 0; b1 = x;
    }

    return {
      r: Math.round((r1 + m) * 255),
      g: Math.round((g1 + m) * 255),
      b: Math.round((b1 + m) * 255),
    };
  }

  public static equals(a: RGB | null, b: RGB | null): boolean {
    if (a === b) return true;
    if (!a || !b) return false;
    return a.r === b.r && a.g === b.g && a.b === b.b;
  }

  /**
   * Formats foreground or background ANSI escape sequence for the active color mode.
   */
  public formatFg(color: RGB): string {
    const c = this.scale(color, 1.0);
    switch (this.mode) {
      case 'truecolor':
        return `\x1b[38;2;${c.r};${c.g};${c.b}m`;
      case 'ansi256':
        return `\x1b[38;5;${ColorManager.rgbToAnsi256(c)}m`;
      case 'ansi16':
        return `\x1b[${ColorManager.rgbToAnsi16(c, false)}m`;
      case 'none':
        return '';
    }
  }

  public formatBg(color: RGB): string {
    const c = this.scale(color, 1.0);
    switch (this.mode) {
      case 'truecolor':
        return `\x1b[48;2;${c.r};${c.g};${c.b}m`;
      case 'ansi256':
        return `\x1b[48;5;${ColorManager.rgbToAnsi256(c)}m`;
      case 'ansi16':
        return `\x1b[${ColorManager.rgbToAnsi16(c, true)}m`;
      case 'none':
        return '';
    }
  }

  private static rgbToAnsi256(c: RGB): number {
    if (c.r === c.g && c.g === c.b) {
      if (c.r < 8) return 16;
      if (c.r > 248) return 231;
      return Math.round(((c.r - 8) / 247) * 24) + 232;
    }
    const r = Math.round((c.r / 255) * 5);
    const g = Math.round((c.g / 255) * 5);
    const b = Math.round((c.b / 255) * 5);
    return 16 + 36 * r + 6 * g + b;
  }

  private static rgbToAnsi16(c: RGB, isBg: boolean): number {
    const max = Math.max(c.r, c.g, c.b);
    const bright = max > 150 ? 60 : 0;
    const base = isBg ? 40 : 30;
    const rBit = c.r > 90 ? 1 : 0;
    const gBit = c.g > 90 ? 2 : 0;
    const bBit = c.b > 90 ? 4 : 0;
    return base + bright + rBit + gBit + bBit;
  }
}
