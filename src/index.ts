import { createConfig } from './config.js';
import { AnimationEngine } from './engine/AnimationEngine.js';
import { ColorManager } from './engine/ColorManager.js';
import { Renderer } from './engine/Renderer.js';
import { Terminal, type KeyAction } from './engine/Terminal.js';
import { ChristmasScene } from './scenes/ChristmasScene.js';

function main(): void {
  const config = createConfig();
  const terminal = new Terminal(config.resolution);
  const colorManager = new ColorManager(config.rgbIntensity);
  const initialDims = terminal.getDimensions();

  const renderer = new Renderer(
    terminal,
    colorManager,
    initialDims.width,
    initialDims.height,
  );
  const scene = new ChristmasScene(config, initialDims.width, initialDims.height);
  const engine = new AnimationEngine(renderer, scene, config.fps, config.animationSpeed);

  let shuttingDown = false;
  const shutdown = (exitCode = 0): void => {
    if (shuttingDown) return;
    shuttingDown = true;
    engine.stop();
    terminal.cleanup();
    process.exit(exitCode);
  };

  const handleKey = (action: KeyAction): void => {
    switch (action) {
      case 'exit':
        shutdown(0);
        break;
      case 'togglePause': {
        const paused = engine.togglePause();
        scene.setHudState(paused, engine.getMeasuredFps());
        engine.renderOnce();
        break;
      }
      case 'toggleSnow':
        config.enabled.snow = !config.enabled.snow;
        engine.renderOnce();
        break;
      case 'toggleHearts':
        config.enabled.hearts = !config.enabled.hearts;
        engine.renderOnce();
        break;
      case 'toggleLights':
        config.enabled.lights = !config.enabled.lights;
        engine.renderOnce();
        break;
      case 'blink':
        scene.cat.triggerBlink();
        engine.renderOnce();
        break;
      case 'meow':
        scene.meow();
        engine.renderOnce();
        break;
      case 'restart':
        engine.restart();
        break;
    }
  };

  terminal.setEvents({
    onKey: handleKey,
    onResize: (dims) => {
      renderer.resize(dims.width, dims.height);
      scene.onResize(dims.width, dims.height);
      engine.renderOnce();
    },
  });

  // Ensure terminal state is always restored on signals or unexpected errors
  process.on('SIGINT', () => shutdown(0));
  process.on('SIGTERM', () => shutdown(0));
  process.on('uncaughtException', (err) => {
    terminal.cleanup();
    console.error('Unexpected runtime error:', err);
    process.exit(1);
  });
  process.on('unhandledRejection', (reason) => {
    terminal.cleanup();
    console.error('Unhandled promise rejection:', reason);
    process.exit(1);
  });

  // Keep HUD FPS synced periodically
  const hudTimer = setInterval(() => {
    scene.setHudState(engine.isPaused(), engine.getMeasuredFps());
  }, 500);
  hudTimer.unref();

  terminal.init();
  engine.start();
}

main();
