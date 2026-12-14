import ansiEscapes from 'ansi-escapes';
import type { ResolutionConfig } from '../config.js';
import { getTerminalSize, type TerminalDimensions } from '../utils/TerminalSize.js';

export type KeyAction =
  | 'exit'
  | 'togglePause'
  | 'toggleSnow'
  | 'toggleHearts'
  | 'toggleLights'
  | 'blink'
  | 'meow'
  | 'restart';

export interface TerminalEvents {
  onKey?: (action: KeyAction) => void;
  onResize?: (dims: TerminalDimensions) => void;
}

/**
 * Manages raw terminal input, alternate screen buffer, cursor visibility,
 * resize events, and guaranteed terminal restoration on exit.
 */
export class Terminal {
  private readonly resolution: ResolutionConfig;
  private events: TerminalEvents;
  private initialized = false;
  private cleanedUp = false;
  private resizeTimer: NodeJS.Timeout | null = null;

  private readonly handleData = (chunk: Buffer): void => {
    const key = chunk.toString('utf8');

    // Ctrl+C or standalone ESC
    if (key === '\u0003' || key === '\x1b' || key === 'q' || key === 'Q') {
      this.events.onKey?.('exit');
      return;
    }

    if (key === ' ') {
      this.events.onKey?.('togglePause');
      return;
    }

    switch (key.toLowerCase()) {
      case 's':
        this.events.onKey?.('toggleSnow');
        break;
      case 'h':
        this.events.onKey?.('toggleHearts');
        break;
      case 'l':
        this.events.onKey?.('toggleLights');
        break;
      case 'b':
        this.events.onKey?.('blink');
        break;
      case 'm':
        this.events.onKey?.('meow');
        break;
      case 'r':
        this.events.onKey?.('restart');
        break;
      default:
        break;
    }
  };

  private readonly handleResize = (): void => {
    if (this.resizeTimer) {
      clearTimeout(this.resizeTimer);
    }
    this.resizeTimer = setTimeout(() => {
      this.events.onResize?.(this.getDimensions());
    }, 30);
  };

  constructor(resolution: ResolutionConfig, events: TerminalEvents = {}) {
    this.resolution = resolution;
    this.events = events;
  }

  public setEvents(events: TerminalEvents): void {
    this.events = events;
  }

  public getDimensions(): TerminalDimensions {
    return getTerminalSize(this.resolution);
  }

  public init(): void {
    if (this.initialized) return;
    this.initialized = true;
    this.cleanedUp = false;

    if (process.stdout.isTTY) {
      // Enter alternate screen buffer and hide cursor
      process.stdout.write('\x1b[?1049h' + ansiEscapes.cursorHide + ansiEscapes.clearScreen);
    }

    if (process.stdin.isTTY) {
      process.stdin.setRawMode(true);
      process.stdin.resume();
      process.stdin.setEncoding('utf8');
      process.stdin.on('data', this.handleData);
    }

    process.stdout.on('resize', this.handleResize);
  }

  public write(data: string): void {
    if (!data) return;
    process.stdout.write(data);
  }

  public cleanup(): void {
    if (this.cleanedUp) return;
    this.cleanedUp = true;

    if (this.resizeTimer) {
      clearTimeout(this.resizeTimer);
      this.resizeTimer = null;
    }

    process.stdout.off('resize', this.handleResize);

    if (process.stdin.isTTY) {
      process.stdin.off('data', this.handleData);
      try {
        process.stdin.setRawMode(false);
      } catch {
        // Ignore if stdin is already closed
      }
      process.stdin.pause();
    }

    if (process.stdout.isTTY) {
      // Reset SGR attributes, show cursor, leave alternate screen buffer
      process.stdout.write('\x1b[0m' + ansiEscapes.cursorShow + '\x1b[?1049l');
    }
  }
}
