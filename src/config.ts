export interface AnimationToggleConfig {
  cat: boolean;
  snow: boolean;
  hearts: boolean;
  lights: boolean;
  greeting: boolean;
}

export interface ResolutionConfig {
  /** Optional fixed width override; undefined uses detected terminal width. */
  width?: number;
  /** Optional fixed height override; undefined uses detected terminal height. */
  height?: number;
  minWidth: number;
  minHeight: number;
}

export interface AppConfig {
  fps: number;
  animationSpeed: number;
  snowParticleCount: number;
  heartFrequency: number;
  eyeBlinkingFrequency: number;
  rgbIntensity: number;
  resolution: ResolutionConfig;
  enabled: AnimationToggleConfig;
  greetingText: string;
}

export const DEFAULT_CONFIG: AppConfig = {
  fps: 30,
  animationSpeed: 1.0,
  snowParticleCount: 68,
  heartFrequency: 1.0,
  eyeBlinkingFrequency: 1.0,
  rgbIntensity: 1.0,
  resolution: {
    minWidth: 64,
    minHeight: 24,
  },
  enabled: {
    cat: true,
    snow: true,
    hearts: true,
    lights: true,
    greeting: true,
  },
  greetingText: 'Merry Christmas!',
};

export function createConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  return {
    ...DEFAULT_CONFIG,
    ...overrides,
    resolution: {
      ...DEFAULT_CONFIG.resolution,
      ...overrides.resolution,
    },
    enabled: {
      ...DEFAULT_CONFIG.enabled,
      ...overrides.enabled,
    },
  };
}
