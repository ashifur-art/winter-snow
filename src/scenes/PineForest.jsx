import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CABIN, groundHeight, lakeDistance, mulberry32, noise2 } from './terrain.js';

const VARIANTS = 3;

/** One pine: trunk plus ragged, drooping tiers whose upper faces carry snow. */
function buildPine(seed) {
  const rand = mulberry32(seed);
  const parts = [];
  const paint = (geo, fn) => {
    const p = geo.attributes.position;
    const col = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) fn(i, p, c).toArray(col, i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.deleteAttribute('uv');
    return geo;
  };

  const bark = new THREE.Color('#2a1d17');
  parts.push(paint(new THREE.CylinderGeometry(0.09, 0.17, 1.2, 6).translate(0, 0.6, 0).toNonIndexed(), (i, p, c) => c.copy(bark)));

  const needle = new THREE.Color('#0d2b2e'), snow = new THREE.Color('#d8e9ff');
  const tiers = 6 + seed % 3;
  for (let t = 0; t < tiers; t++) {
    const k = t / (tiers - 1);
    const radius = (1.35 - k * 1.05) * (0.9 + rand() * 0.2);
    const height = 1.15 - k * 0.35;
    const cone = new THREE.ConeGeometry(radius, height, 13, 3, true).toNonIndexed();
    const p = cone.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const down = 0.5 - y / height; // 0 at tip, 1 at rim
      const ragged = noise2(Math.atan2(z, x) * 4 + t * 7 + seed, down * 2);
      const s = 1 + (ragged - 0.5) * 0.65 * down;
      p.setXYZ(i, x * s, y - ragged * 0.3 * down, z * s);
    }
    cone.computeVertexNormals();
    paint(cone, (i, pos, c) => {
      const down = 0.5 - pos.getY(i) / height;
      const patch = noise2(pos.getX(i) * 5 + t, pos.getZ(i) * 5 + seed);
      const amount = down < 0.72 ? 0.45 + patch * 0.75 : patch * 0.55;
      return c.copy(needle).lerp(snow, Math.min(1, Math.max(0, amount - 0.12)));
    });
    cone.translate(0, 0.95 + t * 0.52 + height * 0.25, 0);
    cone.rotateY(rand() * Math.PI);
    parts.push(cone);
  }
  const merged = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return merged;
}

/** Clustered, rejection-sampled placement so the forest never looks gridded. */
function plant(count) {
  const rand = mulberry32(2024);
  const out = [];
  for (let tries = 0; out.length < count && tries < count * 40; tries++) {
    const x = (rand() - 0.5) * 150;
    const z = (rand() - 0.62) * 130;
    const d = lakeDistance(x, z);
    if (d < 1.18) continue;
    if (Math.hypot(x, z) > 77) continue;
    if (z > 12 && Math.abs(x) < 17 + (z - 12) * 0.35) continue; // camera corridor
    if (z < -20 && Math.abs(x) < 9 && rand() < 0.8) continue; // open view up the valley
    if (Math.hypot(x - CABIN.x, z - CABIN.z) < 7.5) continue;
    if (x < -8 && x > CABIN.x - 3 && z > CABIN.z + 1 && z < CABIN.z + 16) continue; // cabin sightline
    if (noise2(x * 0.09, z * 0.09) < 0.42 && rand() < 0.85) continue; // clumps and glades
    const scale = 0.55 + Math.pow(rand(), 1.6) * 1.15;
    if (out.some((t) => Math.hypot(t.x - x, t.z - z) < 1.3 * (t.scale + scale) * 0.6)) continue;
    out.push({ x, z, scale, spin: rand() * Math.PI * 2, stretch: 0.85 + rand() * 0.4, tint: 0.75 + rand() * 0.4, v: Math.floor(rand() * VARIANTS) });
  }
  return out;
}

function Stand({ geometry, material, trees }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const mesh = ref.current;
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    trees.forEach((t, i) => {
      o.position.set(t.x, groundHeight(t.x, t.z) - 0.2, t.z);
      o.rotation.set(0, t.spin, 0);
      o.scale.set(t.scale, t.scale * t.stretch, t.scale);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, c.setScalar(t.tint));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [trees]);
  return <instancedMesh ref={ref} args={[geometry, material, trees.length]} />;
}

export default function PineForest({ preset }) {
  const geometries = useMemo(() => Array.from({ length: VARIANTS }, (_, i) => buildPine(11 + i)), []);
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }),
    [],
  );
  const groups = useMemo(() => {
    const trees = plant(preset.trees);
    return geometries.map((_, v) => trees.filter((t) => t.v === v));
  }, [preset, geometries]);

  useEffect(() => () => { geometries.forEach((g) => g.dispose()); material.dispose(); }, [geometries, material]);

  return groups.map((trees, v) =>
    trees.length ? <Stand key={`${v}-${trees.length}`} geometry={geometries[v]} material={material} trees={trees} /> : null,
  );
}
