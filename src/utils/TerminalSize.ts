import type { ResolutionConfig } from '../config.js';

export interface TerminalDimensions {
  width: number;
  height: number;
  tooSmall: boolean;
  isTTY: boolean;
}

/**
 * Detects current terminal dimensions with safe fallbacks for non-TTY environments
 * and validates against configured minimum bounds.
 */
export function getTerminalSize(resolution: ResolutionConfig): TerminalDimensions {
  const isTTY = Boolean(process.stdout.isTTY);
  const rawWidth = resolution.width ?? process.stdout.columns ?? 100;
  const rawHeight = resolution.height ?? process.stdout.rows ?? 34;

  const width = Math.max(1, Math.floor(rawWidth));
  const height = Math.max(1, Math.floor(rawHeight));
  const tooSmall = width < resolution.minWidth || height < resolution.minHeight;

  return {
    width,
    height,
    tooSmall,
    isTTY,
  };
}
