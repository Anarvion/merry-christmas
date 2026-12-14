import type { FrameBuffer } from './FrameBuffer.js';
import type { Renderer } from './Renderer.js';

export interface Scene {
  update(dt: number, elapsed: number): void;
  render(buffer: FrameBuffer): void;
  reset(): void;
  onResize?(width: number, height: number): void;
}

/**
 * Independent frame-based animation loop targeting a configurable FPS (default 30).
 */
export class AnimationEngine {
  private readonly renderer: Renderer;
  private readonly scene: Scene;
  private targetFps: number;
  private speed: number;

  private running = false;
  private paused = false;
  private timer: NodeJS.Timeout | null = null;
  private lastTickNs = 0n;
  private elapsed = 0;

  private fpsCounterFrames = 0;
  private fpsCounterTime = 0;
  private measuredFps = 0;

  constructor(renderer: Renderer, scene: Scene, targetFps = 30, speed = 1.0) {
    this.renderer = renderer;
    this.scene = scene;
    this.targetFps = Math.max(1, targetFps);
    this.speed = Math.max(0.1, speed);
    this.measuredFps = this.targetFps;
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public getMeasuredFps(): number {
    return this.measuredFps;
  }

  public togglePause(): boolean {
    this.paused = !this.paused;
    return this.paused;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public restart(): void {
    this.elapsed = 0;
    this.scene.reset();
    this.renderer.forceFullRedraw();
    this.renderFrame();
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTickNs = process.hrtime.bigint();
    this.scheduleNextTick(0);
  }

  public stop(): void {
    this.running = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  public renderOnce(): void {
    this.renderFrame();
  }

  private scheduleNextTick(delayMs: number): void {
    if (!this.running) return;
    this.timer = setTimeout(() => this.tick(), Math.max(1, delayMs));
  }

  private tick(): void {
    if (!this.running) return;

    const frameStartNs = process.hrtime.bigint();
    const rawDt = Number(frameStartNs - this.lastTickNs) / 1_000_000_000;
    this.lastTickNs = frameStartNs;

    // Clamp dt to avoid physics jumps after terminal suspension or resize
    const dt = Math.min(rawDt, 0.1) * this.speed;

    if (!this.paused) {
      this.elapsed += dt;
      this.scene.update(dt, this.elapsed);
    }

    this.renderFrame();

    // Rolling FPS measurement
    this.fpsCounterFrames++;
    this.fpsCounterTime += rawDt;
    if (this.fpsCounterTime >= 0.5) {
      this.measuredFps = Math.round(this.fpsCounterFrames / this.fpsCounterTime);
      this.fpsCounterFrames = 0;
      this.fpsCounterTime = 0;
    }

    const frameBudgetMs = 1000 / this.targetFps;
    const workMs = Number(process.hrtime.bigint() - frameStartNs) / 1_000_000;
    const nextDelayMs = Math.max(1, Math.round(frameBudgetMs - workMs));
    this.scheduleNextTick(nextDelayMs);
  }

  private renderFrame(): void {
    const buffer = this.renderer.getBackBuffer();
    this.scene.render(buffer);
    this.renderer.render();
  }
}
