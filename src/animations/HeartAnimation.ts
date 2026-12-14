import { ColorManager, type RGB } from '../engine/ColorManager.js';
import type { FrameBuffer } from '../engine/FrameBuffer.js';
import { Random } from '../utils/Random.js';

interface FloatingHeart {
  x: number;
  y: number;
  vy: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  age: number;
  maxAge: number;
  char: string;
  baseColor: RGB;
}

const HEART_GLYPHS = ['♥', '♡', '❥'];
const HEART_COLORS: RGB[] = [
  { r: 255, g: 92, b: 148 },
  { r: 255, g: 132, b: 178 },
  { r: 255, g: 170, b: 205 },
  { r: 245, g: 75, b: 128 },
];

/**
 * Floating pink hearts with varying ascent speeds, gentle sway,
 * and smooth RGB fade-out into the background.
 */
export class HeartAnimation {
  private hearts: FloatingHeart[] = [];
  private frequency: number;
  private spawnAccumulator = 0;
  private spawnOriginX = 30;
  private spawnOriginY = 16;
  private readonly bgColor: RGB;

  constructor(frequency = 1.0, bgColor: RGB = { r: 12, g: 16, b: 28 }) {
    this.frequency = Math.max(0.1, frequency);
    this.bgColor = bgColor;
  }

  public setFrequency(frequency: number): void {
    this.frequency = Math.max(0.1, frequency);
  }

  public setOrigin(x: number, y: number): void {
    this.spawnOriginX = x;
    this.spawnOriginY = y;
  }

  public reset(): void {
    this.hearts = [];
    this.spawnAccumulator = 0;
  }

  public update(dt: number): void {
    this.spawnAccumulator += dt * this.frequency * 1.65;
    while (this.spawnAccumulator >= 1) {
      this.spawnAccumulator -= 1;
      if (this.hearts.length < 24) {
        this.hearts.push({
          x: this.spawnOriginX + Random.range(-10, 10),
          y: this.spawnOriginY + Random.range(-3, 2),
          vy: Random.range(2.2, 4.5),
          swayAmp: Random.range(0.6, 1.8),
          swayFreq: Random.range(1.8, 3.6),
          phase: Random.range(0, Math.PI * 2),
          age: 0,
          maxAge: Random.range(2.2, 4.0),
          char: Random.pick(HEART_GLYPHS),
          baseColor: Random.pick(HEART_COLORS),
        });
      }
    }

    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const h = this.hearts[i];
      h.age += dt;
      h.y -= h.vy * dt;
      h.x += Math.sin(h.age * h.swayFreq + h.phase) * h.swayAmp * dt;

      if (h.age >= h.maxAge || h.y < 1) {
        this.hearts.splice(i, 1);
      }
    }
  }

  public render(buffer: FrameBuffer): void {
    for (const h of this.hearts) {
      const lifeRatio = h.age / h.maxAge;
      // Smooth fade-in at start and fade-out near end
      let alpha = 1.0;
      if (lifeRatio < 0.15) {
        alpha = lifeRatio / 0.15;
      } else if (lifeRatio > 0.55) {
        alpha = 1 - (lifeRatio - 0.55) / 0.45;
      }
      alpha = Random.clamp(alpha, 0, 1);

      const color = ColorManager.lerp(this.bgColor, h.baseColor, alpha);
      buffer.setCell(Math.floor(h.x), Math.floor(h.y), h.char, {
        fg: color,
        bold: alpha > 0.6,
      });
    }
  }
}
