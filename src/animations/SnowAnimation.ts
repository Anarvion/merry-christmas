import type { RGB } from '../engine/ColorManager.js';
import type { FrameBuffer } from '../engine/FrameBuffer.js';
import { Random } from '../utils/Random.js';

interface Snowflake {
  x: number;
  y: number;
  vy: number;
  vxDrift: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  char: string;
  color: RGB;
  bold: boolean;
}

const SNOW_GLYPHS_LARGE = ['❄', '*'];
const SNOW_GLYPHS_MED = ['•', '◦', '+'];
const SNOW_GLYPHS_SMALL = ['·', '.', ','];

const COLOR_BRIGHT: RGB = { r: 255, g: 255, b: 255 };
const COLOR_ICY: RGB = { r: 195, g: 225, b: 255 };
const COLOR_SOFT: RGB = { r: 150, g: 185, b: 230 };

/**
 * Continuously falling snow particle system with varied sizes,
 * sinusoidal horizontal sway, and natural top respawning.
 */
export class SnowAnimation {
  private particles: Snowflake[] = [];
  private width: number;
  private height: number;
  private targetCount: number;
  /** Settled snow depth per column, 0..4. */
  private pile: number[] = [];

  constructor(width: number, height: number, count = 68) {
    this.width = Math.max(10, width);
    this.height = Math.max(10, height);
    this.targetCount = Math.max(0, count);
    this.reset();
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(10, width);
    this.height = Math.max(10, height);
    for (const p of this.particles) {
      if (p.x >= this.width) p.x = Random.range(0, this.width);
      if (p.y >= this.height) p.y = Random.range(0, this.height);
    }
  }

  public setCount(count: number): void {
    this.targetCount = Math.max(0, count);
    while (this.particles.length < this.targetCount) {
      this.particles.push(this.createFlake(false));
    }
    if (this.particles.length > this.targetCount) {
      this.particles.length = this.targetCount;
    }
  }

  public reset(): void {
    this.particles = [];
    this.pile = [];
    for (let i = 0; i < this.targetCount; i++) {
      this.particles.push(this.createFlake(true));
    }
  }

  private createFlake(randomY: boolean): Snowflake {
    const tier = Math.random();
    let char: string;
    let vy: number;
    let color: RGB;
    let bold: boolean;

    if (tier < 0.18) {
      char = Random.pick(SNOW_GLYPHS_LARGE);
      vy = Random.range(4.2, 6.8);
      color = COLOR_BRIGHT;
      bold = true;
    } else if (tier < 0.55) {
      char = Random.pick(SNOW_GLYPHS_MED);
      vy = Random.range(2.6, 4.8);
      color = COLOR_ICY;
      bold = false;
    } else {
      char = Random.pick(SNOW_GLYPHS_SMALL);
      vy = Random.range(1.6, 3.4);
      color = COLOR_SOFT;
      bold = false;
    }

    return {
      x: Random.range(0, this.width),
      y: randomY ? Random.range(0, this.height) : Random.range(-3, 0),
      vy,
      vxDrift: Random.range(-0.6, 0.9),
      swayAmp: Random.range(0.4, 1.8),
      swayFreq: Random.range(1.2, 2.8),
      phase: Random.range(0, Math.PI * 2),
      char,
      color,
      bold,
    };
  }

  public update(dt: number, elapsed: number): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.y += p.vy * dt;
      p.x += (p.vxDrift + Math.sin(elapsed * p.swayFreq + p.phase) * p.swayAmp) * dt;

      if (p.x < 0) p.x += this.width;
      if (p.x >= this.width) p.x -= this.width;

      if (p.y >= this.height - 3) {
        const col = Math.floor(p.x);
        this.pile[col] = Math.min(4, (this.pile[col] ?? 0) + 0.2);
        this.particles[i] = this.createFlake(false);
      }
    }
  }

  public renderPile(buffer: FrameBuffer): void {
    const glyphs = ['▁', '▂', '▃', '▄'];
    for (let x = 0; x < this.width; x++) {
      const depth = Math.floor(this.pile[x] ?? 0);
      if (depth > 0) buffer.setCell(x, this.height - 4, glyphs[depth - 1], { fg: COLOR_ICY });
    }
  }

  public render(buffer: FrameBuffer): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const ix = Math.floor(p.x);
      const iy = Math.floor(p.y);
      if (iy < 0 || iy >= this.height - 3 || ix < 0 || ix >= this.width) {
        continue;
      }
      buffer.setCell(ix, iy, p.char, {
        fg: p.color,
        bold: p.bold,
      });
    }
  }
}
