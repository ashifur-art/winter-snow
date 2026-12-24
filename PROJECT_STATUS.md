# PROJECT STATUS — Frost Bloom

_Last updated: 25 December 2026_

## Technology stack
React 19, Vite 8, three.js 0.187, @react-three/fiber 9, @react-three/drei 10,
@react-three/postprocessing 3 + postprocessing 6, GSAP 3, GLSL, lucide-react, plain CSS,
@fontsource (Cormorant Garamond, Inter). Exact versions are locked in `package-lock.json`.

`three` is held at `~0.187` on purpose: `postprocessing` did not accept 0.188 at build time.

## Completed
- 3D world: snow-capped mountain ring, valley terrain, instanced pine forest (3 variants), log cabin with
  glowing windows and smoke, mist
- Frozen lake shader: cracks, frost, snow patches, blue under-glow, planar reflection (Medium/High)
- 27 crystal lotus flowers with curved petals in three rings; chained bloom with travelling light and sparkles
- Aurora shader (layered curtains, stars) with tinted light on the landscape
- Three-layer GPU snowfall
- Cinematic camera tour, Still and Free look modes, portrait adjustments
- Loading screen, landing page, control panel
- Music: play/pause, previous/next, volume, mute, loop, upload, remove, object URL cleanup
- Quality: Auto/Low/Medium/High

## Checked
- `npm run build` succeeds
- Headless Chrome (software rendering): no page errors; desktop 1280x720 and phone-sized 390x844 layouts;
  track switching, volume, mute, loop, upload/remove, sliders, bloom pause/resume/replay/close,
  camera mode switching, quality switching

## Not verified
- Frame rate on real GPUs and phones (only software rendering was available)
- Safari, Firefox, iOS and Android devices
- How the music sounds (generated, checked for playback only)

## Incomplete / limitations
- No persistent storage for uploads or settings
- No automatic quality downgrade based on measured frame rate (Auto picks once from hardware hints)
- Mountains look faceted up close; no snow accumulation; no wind sway on trees
- Reflections and post-processing are off on Low
- On portrait phones the cabin is outside the final resting shot (it appears during the tour)
- No automated test suite

## Known warnings
- Console: `THREE.Clock` deprecation warning (comes from the library stack, harmless)
- On very slow devices GSAP's lag smoothing makes animations play slower than real time
- JS bundle is about 1.4 MB (about 405 kB gzipped), mostly three.js

## Missing assets
None. Audio loops are included; models and textures are procedural (`public/models`, `public/textures` are
intentionally empty apart from notes).

## Important files
`src/App.jsx`, `src/Experience.jsx`, `src/store.js`, `src/scenes/WinterScene.jsx`,
`src/scenes/FlowerGarden.jsx`, `src/animations/*`, `src/shaders/*`, `src/hooks/*`, `scripts/generate_audio.py`

## Next tasks for Cursor
1. Run on a real laptop and phone; if below ~45 fps, lower values in `src/hooks/useDeviceQuality.js`.
2. Add drei's `<PerformanceMonitor>` in `Experience.jsx` to step quality down when Auto is selected.
3. Persist uploaded tracks with IndexedDB in `useMusic.js`.
4. Code-split `Experience` with `React.lazy` so the loading screen appears sooner.
5. Add a slight wind sway to the pines via `onBeforeCompile` in `PineForest.jsx`.

## Commands
```bash
npm install
npm run dev
npm run build && npm run preview
```
