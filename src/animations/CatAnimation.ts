import type { RGB } from '../engine/ColorManager.js';
import type { FrameBuffer } from '../engine/FrameBuffer.js';
import { Random } from '../utils/Random.js';

export type CatExpression = 'normal' | 'happy' | 'sparkle' | 'wink' | 'sleepy';

const FUR_DARK: RGB = { r: 105, g: 114, b: 128 };
const FUR_MID: RGB = { r: 156, g: 165, b: 178 };
const FUR_LIGHT: RGB = { r: 205, g: 212, b: 222 };
const FUR_WHITE: RGB = { r: 245, g: 247, b: 252 };
const EAR_PINK: RGB = { r: 255, g: 148, b: 184 };
const NOSE_PINK: RGB = { r: 255, g: 105, b: 155 };
const EYE_OUTER: RGB = { r: 30, g: 34, b: 44 };
const EYE_SPARKLE: RGB = { r: 255, g: 255, b: 255 };
const EYE_HAPPY: RGB = { r: 255, g: 185, b: 210 };
const EYE_STAR: RGB = { r: 255, g: 225, b: 105 };
const CHEEK_BLUSH: RGB = { r: 255, g: 160, b: 185 };
const RIBBON_RED: RGB = { r: 230, g: 50, b: 68 };
const RIBBON_DARK: RGB = { r: 165, g: 28, b: 45 };
const BELL_GOLD: RGB = { r: 255, g: 215, b: 75 };
const WHISKER_COLOR: RGB = { r: 220, g: 226, b: 235 };

/**
 * Animated ASCII Christmas Cat with expressive blinking eyes, grey/white shaded fur,
 * pink ears and nose, Christmas ribbon with gold bell, breathing, and tail sway.
 */
export class CatAnimation {
  private blinkFrequency: number;
  private isBlinking = false;
  private blinkTimer = 0;
  private nextBlinkIn = 2.6;

  private expression: CatExpression = 'normal';
  private expressionTimer = 0;
  private nextExpressionIn = 5.0;

  private earTwitchTimer = 0;
  private whiskerTwitchTimer = 0;
  private breathPhase = 0;
  private tailPhase = 0;

  public readonly width = 27;
  public readonly height = 14;

  constructor(blinkFrequency = 1.0) {
    this.blinkFrequency = Math.max(0.1, blinkFrequency);
    this.reset();
  }

  public setBlinkFrequency(freq: number): void {
    this.blinkFrequency = Math.max(0.1, freq);
  }

  public triggerBlink(): void {
    this.isBlinking = true;
    this.blinkTimer = 0.18;
  }

  public reset(): void {
    this.isBlinking = false;
    this.blinkTimer = 0;
    this.nextBlinkIn = Random.range(1.8, 3.6) / this.blinkFrequency;
    this.expression = 'normal';
    this.expressionTimer = 0;
    this.nextExpressionIn = Random.range(4.0, 7.0);
    this.earTwitchTimer = 0;
    this.whiskerTwitchTimer = 0;
    this.breathPhase = 0;
    this.tailPhase = 0;
  }

  public update(dt: number): void {
    this.breathPhase += dt * 2.4;
    this.tailPhase += dt * 3.1;

    // Blinking state machine
    if (this.isBlinking) {
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.isBlinking = false;
        this.nextBlinkIn = Random.range(1.8, 4.2) / this.blinkFrequency;
      }
    } else {
      this.nextBlinkIn -= dt;
      if (this.nextBlinkIn <= 0) {
        this.isBlinking = true;
        this.blinkTimer = Random.range(0.13, 0.21);
      }
    }

    // Random facial expressions
    if (this.expression !== 'normal') {
      this.expressionTimer -= dt;
      if (this.expressionTimer <= 0) {
        this.expression = 'normal';
        this.nextExpressionIn = Random.range(4.0, 8.0);
      }
    } else {
      this.nextExpressionIn -= dt;
      if (this.nextExpressionIn <= 0) {
        this.expression = Random.pick(['happy', 'sparkle', 'wink', 'sleepy']);
        this.expressionTimer = Random.range(1.4, 2.6);
      }
    }

    // Micro ear & whisker twitches
    if (this.earTwitchTimer > 0) {
      this.earTwitchTimer -= dt;
    } else if (Random.chance(dt * 0.25)) {
      this.earTwitchTimer = 0.22;
    }

    if (this.whiskerTwitchTimer > 0) {
      this.whiskerTwitchTimer -= dt;
    } else if (Random.chance(dt * 0.35)) {
      this.whiskerTwitchTimer = 0.28;
    }
  }

  public render(buffer: FrameBuffer, originX: number, originY: number): void {
    const breathLift = Math.sin(this.breathPhase) > 0.35 ? 1 : 0;
    const earTwitch = this.earTwitchTimer > 0;
    const whiskerUp = this.whiskerTwitchTimer > 0;

    // Row 0-2: Ears & Top of Head
    const leftEarTop = earTwitch ? '  /\\ ' : ' /\\  ';
    buffer.drawText(originX + 3, originY + 0, leftEarTop, { fg: FUR_MID, bold: true }, true);
    buffer.drawText(originX + 16, originY + 0, '  /\\', { fg: FUR_MID, bold: true }, true);

    // Row 1: Outer & Pink Inner Ears
    buffer.drawText(originX + 3, originY + 1, '/  \\', { fg: FUR_MID, bold: true }, true);
    buffer.drawText(originX + 4, originY + 1, '▒▒', { fg: EAR_PINK }, true);
    buffer.drawText(originX + 7, originY + 1, '▓▓▓▓▓▓▓▓▓', { fg: FUR_MID }, true);
    buffer.drawText(originX + 16, originY + 1, '/  \\', { fg: FUR_MID, bold: true }, true);
    buffer.drawText(originX + 17, originY + 1, '▒▒', { fg: EAR_PINK }, true);

    // Row 2: Forehead with tabby stripes
    buffer.drawText(originX + 2, originY + 2, '/▒▒', { fg: FUR_LIGHT }, true);
    buffer.drawText(originX + 5, originY + 2, '▒', { fg: EAR_PINK }, true);
    buffer.drawText(originX + 6, originY + 2, '▓▓', { fg: FUR_MID }, true);
    buffer.drawText(originX + 8, originY + 2, '█', { fg: FUR_DARK }, true);
    buffer.drawText(originX + 9, originY + 2, '▓', { fg: FUR_MID }, true);
    buffer.drawText(originX + 10, originY + 2, '█', { fg: FUR_DARK }, true);
    buffer.drawText(originX + 11, originY + 2, '▓', { fg: FUR_MID }, true);
    buffer.drawText(originX + 12, originY + 2, '█', { fg: FUR_DARK }, true);
    buffer.drawText(originX + 13, originY + 2, '▓▓', { fg: FUR_MID }, true);
    buffer.drawText(originX + 15, originY + 2, '▒', { fg: EAR_PINK }, true);
    buffer.drawText(originX + 16, originY + 2, '▒▒\\', { fg: FUR_LIGHT }, true);

    // Row 3: Upper cheeks & eye brow
    buffer.drawText(originX + 1, originY + 3, '|▓▓', { fg: FUR_MID }, true);
    buffer.drawText(originX + 4, originY + 3, '░░░░░░░░░░░░░', { fg: FUR_WHITE }, true);
    buffer.drawText(originX + 17, originY + 3, '▓▓|', { fg: FUR_MID }, true);

    // Row 4: Eyes row
    buffer.drawText(originX + 1, originY + 4, '|▓', { fg: FUR_MID }, true);
    buffer.drawText(originX + 3, originY + 4, '░░░░░░░░░░░░░░░', { fg: FUR_WHITE }, true);
    buffer.drawText(originX + 18, originY + 4, '▓|', { fg: FUR_MID }, true);
    this.renderEyes(buffer, originX + 5, originY + 4);

    // Solid fur under the face so snow and window never show through
    buffer.fillRect(originX + 4, originY + 5, 13, 2, '░', { fg: FUR_WHITE });

    // Row 5: Cheeks, blush, whiskers & pink nose
    const wLeft = whiskerUp ? '~=' : '==';
    const wRight = whiskerUp ? '=~' : '==';
    buffer.drawText(originX + 0, originY + 5, wLeft, { fg: WHISKER_COLOR }, true);
    buffer.drawText(originX + 2, originY + 5, '\\▓', { fg: FUR_LIGHT }, true);
    buffer.drawText(originX + 4, originY + 5, '░', { fg: FUR_WHITE }, true);
    buffer.drawText(originX + 5, originY + 5, '♥', { fg: CHEEK_BLUSH }, true);
    buffer.drawText(originX + 6, originY + 5, '░░░', { fg: FUR_WHITE }, true);
    buffer.drawText(originX + 10, originY + 5, '▼', { fg: NOSE_PINK, bold: true }, true);
    buffer.drawText(originX + 11, originY + 5, '░░░', { fg: FUR_WHITE }, true);
    buffer.drawText(originX + 15, originY + 5, '♥', { fg: CHEEK_BLUSH }, true);
    buffer.drawText(originX + 16, originY + 5, '░', { fg: FUR_WHITE }, true);
    buffer.drawText(originX + 17, originY + 5, '▓/', { fg: FUR_LIGHT }, true);
    buffer.drawText(originX + 19, originY + 5, wRight, { fg: WHISKER_COLOR }, true);

    // Row 6: Mouth & Whiskers
    buffer.drawText(originX + 0, originY + 6, '==', { fg: WHISKER_COLOR }, true);
    buffer.drawText(originX + 3, originY + 6, '\\░░░░', { fg: FUR_WHITE }, true);
    const mouth = this.expression === 'happy' || this.expression === 'sparkle' ? '◡ω◡' : 'ᴥωᴥ';
    buffer.drawText(originX + 9, originY + 6, mouth, { fg: NOSE_PINK, bold: true }, true);
    buffer.drawText(originX + 13, originY + 6, '░░░░/', { fg: FUR_WHITE }, true);
    buffer.drawText(originX + 19, originY + 6, '==', { fg: WHISKER_COLOR }, true);

    // Row 7: Christmas Ribbon & Gold Bell
    buffer.drawText(originX + 4, originY + 7, '▄', { fg: RIBBON_DARK }, true);
    buffer.drawText(originX + 5, originY + 7, '████', { fg: RIBBON_RED, bold: true }, true);
    buffer.drawText(originX + 9, originY + 7, '╲●╱', { fg: BELL_GOLD, bold: true }, true);
    buffer.drawText(originX + 12, originY + 7, '████', { fg: RIBBON_RED, bold: true }, true);
    buffer.drawText(originX + 16, originY + 7, '▄', { fg: RIBBON_DARK }, true);

    // Row 8: Ribbon tails + upper body (with subtle breathing shift)
    const chestChar = breathLift ? '░' : '▒';
    buffer.drawText(originX + 3, originY + 8, '/▓▓', { fg: FUR_MID }, true);
    buffer.drawText(originX + 6, originY + 8, chestChar.repeat(2), { fg: FUR_WHITE }, true);
    buffer.drawText(originX + 8, originY + 8, '╱', { fg: RIBBON_RED, bold: true }, true);
    buffer.drawText(originX + 9, originY + 8, 'o', { fg: BELL_GOLD, bold: true }, true);
    buffer.drawText(originX + 10, originY + 8, '╲', { fg: RIBBON_RED, bold: true }, true);
    buffer.drawText(originX + 11, originY + 8, chestChar.repeat(4), { fg: FUR_WHITE }, true);
    buffer.drawText(originX + 15, originY + 8, '▓▓\\', { fg: FUR_MID }, true);

    // Row 9-11: Fluffy body & paws
    buffer.drawText(originX + 2, originY + 9, '|▓▓▓', { fg: FUR_MID }, true);
    buffer.drawText(originX + 6, originY + 9, '░░░░░░░░░', { fg: FUR_WHITE }, true);
    buffer.drawText(originX + 15, originY + 9, '▓▓▓|', { fg: FUR_MID }, true);

    buffer.drawText(originX + 2, originY + 10, '|▓▓', { fg: FUR_DARK }, true);
    buffer.drawText(originX + 5, originY + 10, '▒', { fg: FUR_LIGHT }, true);
    buffer.drawText(originX + 6, originY + 10, '░░░░░░░░░', { fg: FUR_WHITE }, true);
    buffer.drawText(originX + 15, originY + 10, '▒', { fg: FUR_LIGHT }, true);
    buffer.drawText(originX + 16, originY + 10, '▓▓|', { fg: FUR_DARK }, true);

    // Row 11: Cute front paws
    buffer.drawText(originX + 3, originY + 11, '\\▓', { fg: FUR_MID }, true);
    buffer.drawText(originX + 5, originY + 11, '(░░)', { fg: FUR_WHITE, bold: true }, true);
    buffer.drawText(originX + 9, originY + 11, '░░░', { fg: FUR_LIGHT }, true);
    buffer.drawText(originX + 12, originY + 11, '(░░)', { fg: FUR_WHITE, bold: true }, true);
    buffer.drawText(originX + 16, originY + 11, '▓/', { fg: FUR_MID }, true);

    // Row 12: Base shadow
    buffer.drawText(originX + 4, originY + 12, '▀▀▀▀▀▀▀▀▀▀▀▀▀', { fg: FUR_DARK, dim: true }, true);

    // Animated swaying fluffy tail on the right side
    this.renderTail(buffer, originX + 19, originY + 8);
  }

  private renderEyes(buffer: FrameBuffer, leftX: number, y: number): void {
    const rightX = leftX + 8;

    if (this.isBlinking || this.expression === 'sleepy') {
      buffer.drawText(leftX, y, '───', { fg: EYE_OUTER, bold: true }, true);
      buffer.drawText(rightX, y, '───', { fg: EYE_OUTER, bold: true }, true);
      return;
    }

    if (this.expression === 'happy') {
      buffer.drawText(leftX, y, '◠◡◠', { fg: EYE_OUTER, bold: true }, true);
      buffer.drawText(rightX, y, '◠◡◠', { fg: EYE_OUTER, bold: true }, true);
      buffer.setCell(leftX + 1, y, '^', { fg: EYE_HAPPY, bold: true });
      buffer.setCell(rightX + 1, y, '^', { fg: EYE_HAPPY, bold: true });
      return;
    }

    if (this.expression === 'sparkle') {
      buffer.drawText(leftX, y, '(★)', { fg: EYE_STAR, bold: true }, true);
      buffer.drawText(rightX, y, '(★)', { fg: EYE_STAR, bold: true }, true);
      return;
    }

    if (this.expression === 'wink') {
      buffer.drawText(leftX, y, '◠◡◠', { fg: EYE_OUTER, bold: true }, true);
      buffer.drawText(rightX, y, '(●)', { fg: EYE_OUTER, bold: true }, true);
      buffer.setCell(rightX + 1, y, '◉', { fg: EYE_SPARKLE, bold: true });
      return;
    }

    // Normal large expressive eyes with white catchlights
    buffer.setCell(leftX, y, '(', { fg: EYE_OUTER, bold: true });
    buffer.setCell(leftX + 1, y, '●', { fg: EYE_OUTER, bold: true });
    buffer.setCell(leftX + 2, y, '✦', { fg: EYE_SPARKLE, bold: true });

    buffer.setCell(rightX, y, '✦', { fg: EYE_SPARKLE, bold: true });
    buffer.setCell(rightX + 1, y, '●', { fg: EYE_OUTER, bold: true });
    buffer.setCell(rightX + 2, y, ')', { fg: EYE_OUTER, bold: true });
  }

  private renderTail(buffer: FrameBuffer, x: number, y: number): void {
    const sway = Math.sin(this.tailPhase);
    if (sway > 0.45) {
      buffer.drawText(x + 2, y - 1, '╭▓╮', { fg: FUR_LIGHT }, true);
      buffer.drawText(x + 1, y + 0, '╱▓▓', { fg: FUR_MID }, true);
      buffer.drawText(x + 0, y + 1, '╱▓▒', { fg: FUR_MID }, true);
      buffer.drawText(x - 1, y + 2, '▓▓╱', { fg: FUR_DARK }, true);
    } else if (sway < -0.45) {
      buffer.drawText(x + 0, y + 0, '╭▓╮', { fg: FUR_LIGHT }, true);
      buffer.drawText(x + 1, y + 1, '╲▓▓', { fg: FUR_MID }, true);
      buffer.drawText(x + 0, y + 2, '▓▓╱', { fg: FUR_DARK }, true);
      buffer.drawText(x - 1, y + 3, '▓╱', { fg: FUR_DARK }, true);
    } else {
      buffer.drawText(x + 1, y + 0, '╭▓╮', { fg: FUR_LIGHT }, true);
      buffer.drawText(x + 1, y + 1, '│▓▓', { fg: FUR_MID }, true);
      buffer.drawText(x + 0, y + 2, '╱▓▓', { fg: FUR_MID }, true);
      buffer.drawText(x - 1, y + 3, '▓▓╱', { fg: FUR_DARK }, true);
    }
  }
}
