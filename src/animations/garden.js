/** Flower placement and the order in which the bloom spreads across the lake. */
import { lakeDistance, mulberry32 } from '../scenes/terrain.js';

export const MAX_FLOWERS = 32; // must match MAX_FLOWERS in the shaders

function layout(count = 27) {
  const rand = mulberry32(77);
  const list = [{ x: 0, z: 0, scale: 2.0 }];
  for (let tries = 0; list.length < count && tries < 4000; tries++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand());
    const x = Math.cos(a) * r * 22;
    const z = Math.sin(a) * r * 19;
    if (lakeDistance(x, z) > 0.84) continue;
    const scale = 0.55 + rand() * 0.75;
    if (list.some((f) => Math.hypot(f.x - x, f.z - z) < 2.1 * (f.scale + scale) + 0.6)) continue;
    list.push({ x, z, scale });
  }

  return list
    .map((f) => ({ ...f, dist: Math.hypot(f.x, f.z), spin: rand() * Math.PI * 2 }))
    .sort((a, b) => a.dist - b.dist)
    .map((f, i, all) => {
      // each flower is lit by the closest flower nearer to the centre
      let parent = null;
      for (let j = 0; j < i; j++) {
        if (!parent || Math.hypot(all[j].x - f.x, all[j].z - f.z) < Math.hypot(parent.x - f.x, parent.z - f.z)) parent = all[j];
      }
      f.parent = parent;
      f.delay = parent ? parent.delay + 1.0 + Math.hypot(parent.x - f.x, parent.z - f.z) * 0.14 : 0;
      return f;
    });
}

export const FLOWERS = layout();
