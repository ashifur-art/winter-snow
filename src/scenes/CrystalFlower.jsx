/** Geometry and petal posing for one crystal lotus. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Three petal rings, outer to inner. Tilt is measured outward from vertical. */
export const RINGS = [
  { count: 9, length: 1.65, width: 1.0, closed: 0.1, open: 1.34, radius: 0.2, delay: 0.0, phase: 0 },
  { count: 8, length: 1.42, width: 0.92, closed: 0.03, open: 0.93, radius: 0.15, delay: 0.16, phase: 0.39 },
  { count: 6, length: 1.1, width: 0.85, closed: -0.06, open: 0.46, radius: 0.1, delay: 0.32, phase: 0.1 },
];

export const PETALS = RINGS.flatMap((ring, r) =>
  Array.from({ length: ring.count }, (_, k) => ({
    ring: r,
    angle: (k / ring.count) * Math.PI * 2 + ring.phase,
    delay: ring.delay + ((k * 3) % ring.count) * 0.022,
  })),
);

/** Curved, pointed, cupped petal of unit length. Base at origin, tip toward +Y. */
export function createPetalGeometry(segU = 10, segV = 18) {
  const positions = [], uvs = [], indices = [];
  for (let j = 0; j <= segV; j++) {
    const v = j / segV;
    const half = 0.25 * Math.pow(Math.sin(Math.PI * Math.min(0.995, Math.pow(v, 0.78))), 0.85) * (1 - v * v * 0.15) + 0.028 * (1 - v);
    for (let i = 0; i <= segU; i++) {
      const u = (i / segU) * 2 - 1;
      const cup = -u * u * half * 0.75;
      const keel = (1 - Math.abs(u)) * 0.035 * Math.sin(Math.PI * v);
      const belly = Math.sin(Math.PI * v) * 0.13 - Math.pow(v, 3) * 0.2;
      positions.push(u * half, v, cup + keel + belly);
      uvs.push(i / segU, v);
    }
  }
  const row = segU + 1;
  for (let j = 0; j < segV; j++)
    for (let i = 0; i < segU; i++) {
      const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Filaments with bright tips that sit in the glowing heart. */
export function createStamenGeometry() {
  const parts = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const lean = 0.22 + (i % 3) * 0.14;
    const len = 0.42 + (i % 2) * 0.12;
    const stem = new THREE.CylinderGeometry(0.008, 0.012, len, 4).translate(0, len / 2, 0);
    const tip = new THREE.SphereGeometry(0.034, 6, 5).translate(0, len, 0);
    for (const g of [stem, tip]) {
      g.rotateX(lean);
      g.rotateY(a);
      parts.push(g);
    }
  }
  const merged = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return merged;
}

const step = (x) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

const base = new THREE.Matrix4();
const local = new THREE.Matrix4();
const m = new THREE.Matrix4();

/** Writes one petal's matrix for the given flower and returns how far it has unfolded. */
export function posePetal(out, flower, petal, open, time) {
  const ring = RINGS[petal.ring];
  const k = step((open - petal.delay * 0.85) / (1 - 0.32 * 0.85));
  const breathe = Math.sin(time * 0.8 + petal.angle * 2 + flower.spin) * 0.025 * k;
  const tilt = ring.closed + (ring.open - ring.closed) * k + breathe;
  const twist = (1 - k) * 0.42;
  const s = flower.scale;

  base.makeRotationY(flower.spin + petal.angle + twist).setPosition(flower.x, 0.12, flower.z);
  local.makeRotationX(tilt);
  local.setPosition(0, 0, ring.radius * s);
  m.multiplyMatrices(base, local);
  local.makeScale(ring.width * ring.length * s * (0.78 + 0.22 * k), ring.length * s, ring.length * s);
  out.multiplyMatrices(m, local);
  return k;
}
