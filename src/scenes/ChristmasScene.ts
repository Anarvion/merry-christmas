import stringWidth from 'string-width';
import { CatAnimation } from '../animations/CatAnimation.js';
import { ChristmasLights } from '../animations/ChristmasLights.js';
import { HeartAnimation } from '../animations/HeartAnimation.js';
import { SnowAnimation } from '../animations/SnowAnimation.js';
import type { AppConfig } from '../config.js';
import type { Scene } from '../engine/AnimationEngine.js';
import { ColorManager, type RGB } from '../engine/ColorManager.js';
import type { FrameBuffer } from '../engine/FrameBuffer.js';
import { Random } from '../utils/Random.js';

const BG_NIGHT: RGB = { r: 12, g: 16, b: 28 };
const WINDOW_FRAME: RGB = { r: 138, g: 92, b: 58 };
const WINDOW_SKY: RGB = { r: 18, g: 26, b: 48 };
const MOON_GOLD: RGB = { r: 255, g: 238, b: 168 };
const FLOOR_SNOW: RGB = { r: 215, g: 228, b: 245 };
const FLOOR_SHADOW: RGB = { r: 145, g: 168, b: 198 };
const TREE_GREEN_DARK: RGB = { r: 24, g: 108, b: 56 };
const TREE_GREEN_BRIGHT: RGB = { r: 46, g: 168, b: 86 };
const TREE_TRUNK: RGB = { r: 120, g: 74, b: 42 };
const STAR_GOLD: RGB = { r: 255, g: 220, b: 70 };
const HUD_BG: RGB = { r: 20, g: 26, b: 42 };
const HUD_TEXT: RGB = { r: 185, g: 198, b: 220 };
const HUD_ACTIVE: RGB = { r: 115, g: 235, b: 165 };
const HUD_MUTED: RGB = { r: 110, g: 120, b: 140 };

interface TreeOrnament {
  dx: number;
  dy: number;
  hue: number;
  phase: number;
}

/**
 * Main Christmas scene combining the snowy window backdrop, decorated tree,
 * animated Christmas cat, falling snow, floating hearts, lights, and greeting.
 */
export class ChristmasScene implements Scene {
  private readonly config: AppConfig;
  private width: number;
  private height: number;

  public readonly cat: CatAnimation;
  public readonly snow: SnowAnimation;
  public readonly hearts: HeartAnimation;
  public readonly lights: ChristmasLights;

  private elapsed = 0;
  private greetingChars = 0;
  private isPaused = false;
  private currentFps = 30;
  private meowLeft = 0;

  private readonly treeOrnaments: TreeOrnament[] = [
    { dx: 0, dy: 2, hue: 0, phase: 0.2 },
    { dx: -2, dy: 4, hue: 200, phase: 1.1 },
    { dx: 2, dy: 4, hue: 48, phase: 2.3 },
    { dx: -3, dy: 6, hue: 320, phase: 0.7 },
    { dx: 1, dy: 6, hue: 120, phase: 1.9 },
    { dx: 4, dy: 6, hue: 0, phase: 2.9 },
    { dx: -5, dy: 8, hue: 48, phase: 0.4 },
    { dx: -1, dy: 8, hue: 190, phase: 1.6 },
    { dx: 3, dy: 8, hue: 330, phase: 2.5 },
    { dx: -6, dy: 10, hue: 0, phase: 1.2 },
    { dx: -2, dy: 10, hue: 55, phase: 2.1 },
    { dx: 2, dy: 10, hue: 210, phase: 0.8 },
    { dx: 6, dy: 10, hue: 315, phase: 3.1 },
  ];

  constructor(config: AppConfig, width: number, height: number) {
    this.config = config;
    this.width = width;
    this.height = height;

    this.cat = new CatAnimation(config.eyeBlinkingFrequency);
    this.snow = new SnowAnimation(width, height, config.snowParticleCount);
    this.hearts = new HeartAnimation(config.heartFrequency, BG_NIGHT);
    this.lights = new ChristmasLights(width, 0);

    this.updateLayoutOrigins();
  }

  public meow(): void {
    this.meowLeft = 1.8;
    this.cat.triggerBlink();
  }

  public setHudState(paused: boolean, fps: number): void {
    this.isPaused = paused;
    this.currentFps = fps;
  }

  public onResize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.snow.resize(width, height);
    this.lights.resize(width, 0);
    this.updateLayoutOrigins();
  }

  public reset(): void {
    this.elapsed = 0;
    this.greetingChars = 0;
    this.meowLeft = 0;
    this.cat.reset();
    this.snow.reset();
    this.hearts.reset();
    this.lights.reset();
  }

  private updateLayoutOrigins(): void {
    const catX = Math.max(4, Math.floor(this.width * 0.5 - 22));
    const catY = Math.max(8, this.height - 16);
    this.hearts.setOrigin(catX + 12, catY + 3);
  }

  public update(dt: number, elapsed: number): void {
    this.elapsed = elapsed;
    this.meowLeft = Math.max(0, this.meowLeft - dt);

    // Greeting typing reveal (~11 chars/sec)
    if (this.config.enabled.greeting) {
      const targetChars = this.config.greetingText.length;
      if (this.greetingChars < targetChars) {
        this.greetingChars = Math.min(targetChars, this.greetingChars + dt * 11);
      }
    }

    if (this.config.enabled.cat) {
      this.cat.update(dt);
    }
    if (this.config.enabled.snow) {
      this.snow.update(dt, elapsed);
    }
    if (this.config.enabled.hearts) {
      this.hearts.update(dt);
    }
    if (this.config.enabled.lights) {
      this.lights.update(dt);
    }
  }

  public render(buffer: FrameBuffer): void {
    buffer.clear(BG_NIGHT);

    if (
      this.width < this.config.resolution.minWidth ||
      this.height < this.config.resolution.minHeight
    ) {
      this.renderTooSmallWarning(buffer);
      return;
    }

    this.renderNightSky(buffer);

    // 1. Cozy snowy window background
    this.renderSnowyWindow(buffer);

    // 2. Snowy indoor/outdoor floor
    this.renderSnowFloor(buffer);

    if (this.config.enabled.snow) {
      this.snow.renderPile(buffer);
    }

    // 3. Falling snow (behind foreground subjects, visible through sky & window)
    if (this.config.enabled.snow) {
      this.snow.render(buffer);
    }

    // 4. Decorated Christmas tree
    this.renderChristmasTree(buffer);

    // 5. Cute animated Christmas cat
    if (this.config.enabled.cat) {
      const catX = Math.max(3, Math.floor(this.width * 0.5 - 24));
      const catY = Math.max(8, this.height - 16);
      this.cat.render(buffer, catX, catY);
      if (this.meowLeft > 0) {
        buffer.drawText(catX + 22, catY + 1, '< Meow! ♥ >', { fg: MOON_GOLD, bold: true });
      }
    }

    // 6. Floating pink hearts
    if (this.config.enabled.hearts) {
      this.hearts.render(buffer);
    }

    // 7. Top Christmas lights garland
    if (this.config.enabled.lights) {
      this.lights.render(buffer, this.elapsed);
    }

    // 8. Animated Merry Christmas greeting
    if (this.config.enabled.greeting) {
      this.renderGreeting(buffer);
      this.renderCountdown(buffer);
    }

    // 9. Bottom controls & status bar
    this.renderHud(buffer);
  }

  private renderTooSmallWarning(buffer: FrameBuffer): void {
    const midY = Math.floor(this.height / 2);
    buffer.drawCenteredText(
      midY - 1,
      'Terminal window too small',
      { fg: { r: 255, g: 195, b: 95 }, bold: true },
    );
    buffer.drawCenteredText(
      midY,
      `Current: ${this.width}x${this.height} | Min: ${this.config.resolution.minWidth}x${this.config.resolution.minHeight}`,
      { fg: HUD_TEXT },
    );
    buffer.drawCenteredText(midY + 1, 'Resize terminal or press ESC to exit', {
      fg: HUD_MUTED,
    });
  }

  private renderNightSky(buffer: FrameBuffer): void {
    const skyH = Math.max(1, this.height - 12);
    const count = Math.floor(this.width / 4);
    for (let i = 0; i < count; i++) {
      const x = (i * 37 + 11) % this.width;
      const y = 5 + ((i * 17) % skyH);
      const bright = Math.sin(this.elapsed * 1.7 + i * 2.1) > 0.6;
      buffer.setCell(x, y, bright ? '+' : '.', { fg: bright ? MOON_GOLD : HUD_MUTED });
    }

    // Shooting star every 7 seconds
    const t = this.elapsed % 7;
    if (t < 0.9) {
      const headX = Math.floor(this.width * 0.95 - t * this.width * 0.6);
      const headY = 5 + Math.floor(t * 7);
      buffer.setCell(headX, headY, '✦', { fg: MOON_GOLD, bold: true });
      buffer.drawText(headX + 1, headY - 1, '·', { fg: FLOOR_SNOW });
      buffer.drawText(headX + 3, headY - 2, '.', { fg: HUD_MUTED });
    }
  }

  private renderCountdown(buffer: FrameBuffer): void {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let target = new Date(now.getFullYear(), 11, 25);
    if (today > target) target = new Date(now.getFullYear() + 1, 11, 25);
    const days = Math.round((target.getTime() - today.getTime()) / 86_400_000);
    const text =
      days === 0 ? 'It is Christmas today!' : `${days} ${days === 1 ? 'day' : 'days'} until Christmas`;
    buffer.drawCenteredText(4, text, { fg: HUD_TEXT });
  }

  private renderSnowyWindow(buffer: FrameBuffer): void {
    const winW = Math.min(28, Math.max(20, Math.floor(this.width * 0.28)));
    const winH = Math.min(12, Math.max(8, Math.floor(this.height * 0.36)));
    const winX = Math.max(2, Math.floor(this.width * 0.12));
    const winY = 5;

    if (winX + winW >= this.width - 2 || winY + winH >= this.height - 4) {
      return;
    }

    // Night sky inside window
    buffer.fillRect(winX + 1, winY + 1, winW - 2, winH - 2, ' ', { bg: WINDOW_SKY });

    // Twinkling stars & crescent moon inside window
    const starTwinkle = Math.sin(this.elapsed * 2.5) > 0 ? '✦' : '·';
    buffer.setCell(winX + 3, winY + 2, starTwinkle, { fg: MOON_GOLD, bg: WINDOW_SKY });
    buffer.setCell(winX + winW - 5, winY + 2, '☾', { fg: MOON_GOLD, bg: WINDOW_SKY, bold: true });
    buffer.setCell(winX + Math.floor(winW * 0.65), winY + 3, '·', { fg: FLOOR_SNOW, bg: WINDOW_SKY });

    // Snowy sill inside bottom of window
    for (let x = winX + 1; x < winX + winW - 1; x++) {
      buffer.setCell(x, winY + winH - 2, '▄', { fg: FLOOR_SNOW, bg: WINDOW_SKY });
    }

    // Wooden window frame & crossbars
    const midX = winX + Math.floor(winW / 2);
    const midY = winY + Math.floor(winH / 2);

    for (let x = winX; x < winX + winW; x++) {
      buffer.setCell(x, winY, x === winX ? '╔' : x === winX + winW - 1 ? '╗' : x === midX ? '╦' : '═', {
        fg: WINDOW_FRAME,
        bold: true,
      });
      buffer.setCell(
        x,
        winY + winH - 1,
        x === winX ? '╚' : x === winX + winW - 1 ? '╝' : x === midX ? '╩' : '═',
        { fg: WINDOW_FRAME, bold: true },
      );
      if (x > winX && x < winX + winW - 1) {
        buffer.setCell(x, midY, x === midX ? '╬' : '─', { fg: WINDOW_FRAME, bg: WINDOW_SKY });
      }
    }

    for (let y = winY + 1; y < winY + winH - 1; y++) {
      buffer.setCell(winX, y, y === midY ? '╠' : '║', { fg: WINDOW_FRAME, bold: true });
      buffer.setCell(winX + winW - 1, y, y === midY ? '╣' : '║', { fg: WINDOW_FRAME, bold: true });
      if (y !== midY) {
        buffer.setCell(midX, y, '│', { fg: WINDOW_FRAME, bg: WINDOW_SKY });
      }
    }
  }

  private renderSnowFloor(buffer: FrameBuffer): void {
    const floorY = this.height - 3;
    if (floorY <= 0) return;

    for (let x = 0; x < this.width; x++) {
      const wave = Math.sin(x * 0.25) > 0.3 ? '▀' : '█';
      buffer.setCell(x, floorY, wave, { fg: FLOOR_SNOW });
      buffer.setCell(x, floorY + 1, '░', { fg: FLOOR_SHADOW, bg: BG_NIGHT });
    }
  }

  private renderChristmasTree(buffer: FrameBuffer): void {
    const centerX = Math.min(this.width - 13, Math.floor(this.width * 0.72));
    const baseY = this.height - 4;
    const topY = Math.max(6, baseY - 14);

    if (centerX < 25 || baseY - topY < 10) return;

    // Glowing Star Topper
    const starPulse = 0.75 + 0.25 * Math.sin(this.elapsed * 4.0);
    const starColor = ColorManager.lerp({ r: 220, g: 165, b: 30 }, STAR_GOLD, starPulse);
    buffer.setCell(centerX, topY, '★', { fg: starColor, bold: true });
    if (starPulse > 0.85) {
      buffer.setCell(centerX - 1, topY, '·', { fg: starColor });
      buffer.setCell(centerX + 1, topY, '·', { fg: starColor });
    }

    // Pine foliage tiers
    const tiers = 11;
    for (let row = 1; row <= tiers; row++) {
      const halfW = Math.floor(row * 0.85) + 1;
      const y = topY + row;
      if (y >= baseY) break;

      buffer.setCell(centerX - halfW, y, '/', { fg: TREE_GREEN_BRIGHT, bold: true });
      buffer.setCell(centerX + halfW, y, '\\', { fg: TREE_GREEN_BRIGHT, bold: true });

      for (let dx = -halfW + 1; dx < halfW; dx++) {
        const isEdge = Math.abs(dx) >= halfW - 2;
        const ch = (row + dx) % 3 === 0 ? '^' : isEdge ? '▒' : '▓';
        const fg = isEdge ? TREE_GREEN_BRIGHT : TREE_GREEN_DARK;
        buffer.setCell(centerX + dx, y, ch, { fg });
      }
    }

    // Twinkling RGB Ornaments on the tree
    for (const orn of this.treeOrnaments) {
      const y = topY + orn.dy;
      const x = centerX + orn.dx;
      if (y >= baseY) continue;
      const brightness = 0.55 + 0.45 * Math.sin(this.elapsed * 3.4 + orn.phase);
      const color = ColorManager.hsvToRgb((orn.hue + this.elapsed * 12) % 360, 0.92, brightness);
      buffer.setCell(x, y, brightness > 0.75 ? '●' : '♦', {
        fg: color,
        bold: brightness > 0.7,
      });
    }

    // Tree trunk
    const trunkY = topY + tiers + 1;
    if (trunkY < this.height - 2) {
      buffer.drawText(centerX - 1, trunkY, '███', { fg: TREE_TRUNK }, true);
    }

    // Wrapped Christmas presents under the tree
    const giftY = trunkY;
    if (giftY < this.height - 2) {
      buffer.drawText(centerX - 6, giftY, '[▓]', { fg: { r: 235, g: 65, b: 85 }, bold: true }, true);
      buffer.setCell(centerX - 5, giftY, '╋', { fg: STAR_GOLD, bold: true });

      buffer.drawText(centerX + 3, giftY, '[▒]', { fg: { r: 80, g: 175, b: 245 }, bold: true }, true);
      buffer.setCell(centerX + 4, giftY, '╋', { fg: { r: 255, g: 245, b: 250 }, bold: true });
    }
  }

  private renderGreeting(buffer: FrameBuffer): void {
    const fullText = this.config.greetingText;
    const shownCount = Math.floor(this.greetingChars);
    const visibleText = fullText.slice(0, shownCount);
    const y = 3;

    const starLeft = Math.sin(this.elapsed * 3.2) > 0 ? '✦ ✧ ' : '✧ ✦ ';
    const starRight = Math.sin(this.elapsed * 3.2) > 0 ? ' ✧ ✦' : ' ✦ ✧';
    const decorated = `${starLeft}${visibleText}${starRight}`;
    const totalW = stringWidth(decorated);
    const startX = Math.max(1, Math.floor((this.width - totalW) / 2));

    let x = startX;
    let idx = 0;
    for (const ch of decorated) {
      const chW = stringWidth(ch);
      if (chW === 0) continue;

      const isStar = idx < starLeft.length || idx >= starLeft.length + visibleText.length;
      if (isStar) {
        const twinkle = 0.65 + 0.35 * Math.sin(this.elapsed * 4.5 + idx);
        const starColor = ColorManager.lerp({ r: 180, g: 150, b: 60 }, STAR_GOLD, twinkle);
        if (ch !== ' ') {
          buffer.setCell(x, y, ch, { fg: starColor, bold: true });
        }
      } else {
        // Smooth festive RGB gradient across the greeting text
        const hue = (idx * 18 - this.elapsed * 45) % 360;
        const color = ColorManager.hsvToRgb(hue, 0.72, 1.0);
        if (ch !== ' ') {
          buffer.setCell(x, y, ch, { fg: color, bold: true });
        }
      }
      x += chW;
      idx++;
    }

    // Typing cursor while revealing
    if (shownCount < fullText.length && Math.floor(this.elapsed * 6) % 2 === 0) {
      buffer.setCell(startX + stringWidth(starLeft) + stringWidth(visibleText), y, '▌', {
        fg: STAR_GOLD,
        bold: true,
      });
    }
  }

  private renderHud(buffer: FrameBuffer): void {
    const y = this.height - 1;
    buffer.fillRect(0, y, this.width, 1, ' ', { bg: HUD_BG });

    const items: Array<{ label: string; active?: boolean }> = [
      { label: this.isPaused ? '[SPACE] Resume' : '[SPACE] Pause', active: !this.isPaused },
      { label: '[S] Snow', active: this.config.enabled.snow },
      { label: '[H] Hearts', active: this.config.enabled.hearts },
      { label: '[L] Lights', active: this.config.enabled.lights },
      { label: '[B] Blink', active: true },
      { label: '[R] Restart', active: true },
      { label: '[ESC] Exit', active: true },
      { label: '[M] Meow', active: true },
    ];

    let x = 1;
    for (const item of items) {
      const w = stringWidth(item.label);
      if (x + w + 2 >= this.width - 10) break;
      buffer.drawText(x, y, item.label, {
        fg: item.active ? HUD_ACTIVE : HUD_MUTED,
        bg: HUD_BG,
        bold: item.active,
      });
      x += w + 2;
    }

    const fpsLabel = `${this.currentFps} FPS`;
    const fpsX = this.width - stringWidth(fpsLabel) - 1;
    if (fpsX > x) {
      buffer.drawText(fpsX, y, fpsLabel, { fg: HUD_TEXT, bg: HUD_BG, dim: true });
    }
  }
}
