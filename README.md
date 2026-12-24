# Frost Bloom — Where Winter Comes Alive

An interactive, real-time 3D winter valley: alpine mountains, a snowy pine forest, a lit cabin, a frozen
lake, crystal lotus flowers that bloom in a chain, aurora and snowfall. Every model and texture is generated
in code.

## Run it

Requires Node.js 20.19+ or 22.12+ (required by Vite 8).

```bash
npm install
npm run dev        # http://localhost:5173
```

Production build:

```bash
npm run build
npm run preview    # serves dist/
```

Do not open `dist/index.html` straight from disk; it needs a web server.
To deploy under a sub-path (for example GitHub Pages), run `npx vite build --base=/repo-name/`.

## Using the site

1. Press **Enter the Winter**. Music starts (browsers only allow sound after a click) and the camera tour begins.
2. About 14 seconds in, the centre lotus opens and the bloom spreads across the lake.
3. The sliders button (top right) opens the controls: music, volume, snow, aurora, bloom, camera and quality.

In **Free look**, drag to orbit and scroll or pinch to zoom.

## Music

The three built-in tracks are original synthesized loops (see `public/audio/README.md`).
You can upload MP3, WAV or OGG files from the player. They are played through browser object URLs, which are
revoked when a track is removed. **Uploaded music does not survive a page refresh**, because no persistent
storage is implemented. Which formats actually decode depends on the browser.

## Layout

```
src/
  App.jsx, Experience.jsx, main.jsx, store.js
  components/   LoadingScreen, LandingScreen, MusicPlayer, ControlPanel, ErrorBoundary
  scenes/       WinterScene, Mountains, Terrain, PineForest, Cabin, FrozenLake, CrystalFlower,
                FlowerGarden, Snowfall, Aurora, Mist, CameraRig, terrain.js, sprites.js
  shaders/      aurora.glsl, ice.glsl, crystal.glsl, particles.glsl, parse.js
  animations/   garden.js (placement + order), bloom.js (GSAP timeline), camera.js (keyframes)
  hooks/        useMusic.js, useDeviceQuality.js
  styles/       global.css
```

## Where to tweak

| What | File |
| --- | --- |
| Camera shots and timing | `src/animations/camera.js` |
| Number and placement of flowers (max 32), spread speed | `src/animations/garden.js` |
| Petal shape and rings | `src/scenes/CrystalFlower.jsx` |
| Petal colours | `src/shaders/crystal.glsl` |
| Quality presets | `src/hooks/useDeviceQuality.js` |
| Delay before blooming | `bloom.start(14)` in `src/App.jsx` |
