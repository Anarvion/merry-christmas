import { ColorManager, type RGB } from '../engine/ColorManager.js';
import type { FrameBuffer } from '../engine/FrameBuffer.js';
import { Random } from '../utils/Random.js';

interface LightBulb {
  x: number;
  y: number;
  baseHue: number;
  phase: number;
  blinkSpeed: number;
  isBlinkingOff: boolean;
  blinkCooldown: number;
}

const WIRE_COLOR: RGB = { r: 72, g: 92, b: 84 };

/**
 * Glowing garland of RGB Christmas lights with smooth hue transitions,
 * sinusoidal brightness pulsing, and random blinking.
 */
export class ChristmasLights {
  private bulbs: LightBulb[] = [];
  private width: number;
  private startY: number;

  constructor(width: number, startY = 1) {
    this.width = Math.max(20, width);
    this.startY = startY;
    this.rebuild();
  }

  public resize(width: number, startY = 1): void {
    if (this.width === width && this.startY === startY) return;
    this.width = Math.max(20, width);
    this.startY = startY;
    this.rebuild();
  }

  public reset(): void {
    this.rebuild();
  }

  private rebuild(): void {
    this.bulbs = [];
    const paletteHues = [0, 125, 45, 195, 325, 25]; // Red, Green, Gold, Cyan, Pink, Orange
    let idx = 0;

    for (let x = 2; x < this.width - 2; x += 3) {
      // Gentle scalloped garland wave
      const wave = Math.round(Math.sin((x / 8) * Math.PI * 0.5) * 0.7 + 0.5);
      this.bulbs.push({
        x,
        y: this.startY + wave,
        baseHue: paletteHues[idx % paletteHues.length],
        phase: idx * 0.65,
        blinkSpeed: Random.range(2.0, 4.2),
        isBlinkingOff: false,
        blinkCooldown: Random.range(1.5, 5.0),
      });
      idx++;
    }
  }

  public update(dt: number): void {
    for (const bulb of this.bulbs) {
      bulb.blinkCooldown -= dt;
      if (bulb.blinkCooldown <= 0) {
        if (bulb.isBlinkingOff) {
          bulb.isBlinkingOff = false;
          bulb.blinkCooldown = Random.range(2.0, 6.0);
        } else {
          bulb.isBlinkingOff = Random.chance(0.45);
          bulb.blinkCooldown = Random.range(0.18, 0.5);
        }
      }
    }
  }

  public render(buffer: FrameBuffer, elapsed: number): void {
    // Draw subtle garland wire connecting bulbs
    for (let i = 0; i < this.bulbs.length - 1; i++) {
      const a = this.bulbs[i];
      const b = this.bulbs[i + 1];
      for (let x = a.x + 1; x < b.x; x++) {
        const wy = Math.round(Random.lerp(a.y, b.y, (x - a.x) / (b.x - a.x)));
        buffer.setCell(x, wy, '─', { fg: WIRE_COLOR, dim: true });
      }
    }

    // Draw each glowing bulb
    for (const bulb of this.bulbs) {
      const hue = (bulb.baseHue + elapsed * 18) % 360;
      const pulse = 0.55 + 0.45 * Math.sin(elapsed * bulb.blinkSpeed + bulb.phase);
      const brightness = bulb.isBlinkingOff ? 0.18 : pulse;
      const color = ColorManager.hsvToRgb(hue, 0.9, brightness);

      const glyph = brightness > 0.75 ? '●' : brightness > 0.4 ? '◉' : '○';
      buffer.setCell(bulb.x, bulb.y, glyph, {
        fg: color,
        bold: brightness > 0.65,
      });

      // Soft glow sparkle directly below bright bulbs
      if (brightness > 0.85 && bulb.y + 1 < buffer.height - 1) {
        const glowColor = ColorManager.hsvToRgb(hue, 0.65, 0.42);
        buffer.setCell(bulb.x, bulb.y + 1, '·', { fg: glowColor, dim: true });
      }
    }
  }
}
