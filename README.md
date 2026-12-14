# Christmas ASCII Experience

An animated 30 FPS ASCII Christmas cat scene built with TypeScript and Node.js for Windows Terminal and PowerShell.

## Features

- **Animated Christmas Cat**: Expressive blinking eyes, random facial expressions, grey/white shaded fur, pink ears & nose, festive red ribbon with a gold bell, subtle breathing, and swaying tail.
- **Decorated Christmas Tree**: Glowing golden star topper, layered pine foliage, twinkling RGB ornaments, and wrapped presents.
- **Snowy Window & Night Sky**: Framed window with crescent moon, twinkling stars, and snowy sill.
- **Falling Snow & Floating Hearts**: Multi-sized snow particles with sinusoidal drift, plus floating pink hearts with smooth RGB fade-out.
- **Night Sky Extras**: Twinkling stars, shooting stars, snow piling up on the ground, and a Christmas countdown.
- **Christmas Lights & Greeting**: Smooth HSV color-cycling garland lights and typing-revealed gradient greeting text.
- **Double-Buffered Renderer**: Diff-based 24-bit RGB ANSI rendering with 256/16-color fallback, Unicode width alignment, and zero-flicker cursor tracking.

## Commands

```bash
npm install
npm run dev        # Run in development with tsx
npm run typecheck  # Type-check with tsc --noEmit
npm run build      # Compile TypeScript to dist/
npm start          # Run compiled JavaScript
```

## Controls

- `SPACE`: Pause / resume animation
- `S`: Toggle snowfall
- `H`: Toggle floating hearts
- `L`: Toggle Christmas lights
- `B`: Trigger cat blink
- `M`: Make the cat meow
- `R`: Restart animation
- `ESC` / `Q` / `Ctrl+C`: Exit cleanly

## Desktop window / EXE

```bash
npm install
npm run app   # open the window
npm run exe   # portable .exe in release/
```
