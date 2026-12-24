/** Shared procedural helpers: seeded random, value noise, and the valley heightfield. */

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function noise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm(x, y, octaves = 4) {
  let v = 0, amp = 0.5;
  for (let i = 0; i < octaves; i++) {
    v += amp * noise2(x, y);
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 9.2;
    amp *= 0.5;
  }
  return v;
}

export const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const LAKE = { rx: 24, rz: 21 };
export const CABIN = { x: -28, z: -13 };

/** 1.0 exactly on the (irregular) lake shoreline; <1 inside, >1 outside. */
export function lakeDistance(x, z) {
  const angle = Math.atan2(z / LAKE.rz, x / LAKE.rx);
  const wobble = 1 + 0.07 * Math.sin(angle * 3 + 1.2) + 0.05 * Math.sin(angle * 7);
  return Math.hypot(x / LAKE.rx, z / LAKE.rz) / wobble;
}

/** Ground height. The lake surface sits at y = 0, its bed just below. */
export function groundHeight(x, z) {
  const d = lakeDistance(x, z);
  const shore = smoothstep(0.96, 1.12, d);
  const hills = smoothstep(1.15, 2.6, d) * (fbm(x * 0.045, z * 0.045) * 11 - 1.5);
  const bumps = fbm(x * 0.21, z * 0.21, 3) * 0.7;
  let h = -0.8 + shore * (1.15 + bumps) + Math.max(0, hills);
  // flatten a clearing for the cabin
  const c = 1 - smoothstep(4.5, 9, Math.hypot(x - CABIN.x, z - CABIN.z));
  h = h * (1 - c) + 1.25 * c;
  // keep the foreground (camera side) low so the valley stays open
  const front = smoothstep(16, 45, z) * (1 - smoothstep(14, 38, Math.abs(x)));
  return h * (1 - front * 0.7 * shore);
}
