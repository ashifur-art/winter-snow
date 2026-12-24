import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { fbm, noise2, smoothstep, groundHeight } from './terrain.js';

const INNER = 78, OUTER = 250;

/** Summits: [angle in degrees (0 = straight ahead), radius, height, spread] */
const PEAKS = [
  [-6, 168, 62, 34], [22, 150, 44, 26], [-34, 140, 50, 27], [46, 135, 56, 30],
  [-62, 128, 40, 26], [74, 125, 36, 24], [-95, 130, 46, 34], [102, 135, 42, 32],
  [-135, 145, 30, 36], [140, 145, 32, 36], [8, 205, 70, 45], [-48, 205, 58, 40],
].map(([deg, r, h, s]) => {
  const a = (deg * Math.PI) / 180;
  return { x: Math.sin(a) * r, z: -Math.cos(a) * r, h, s };
});

function ridged(x, y) {
  let v = 0, amp = 0.55, weight = 1;
  for (let i = 0; i < 5; i++) {
    let n = 1 - Math.abs(noise2(x, y) * 2 - 1);
    n *= n * weight;
    weight = Math.min(1, n * 2);
    v += n * amp;
    x = x * 2.1 + 5.3;
    y = y * 2.1 + 1.7;
    amp *= 0.5;
  }
  return v;
}

function mountainHeight(x, z) {
  const r = Math.hypot(x, z);
  let peak = 0;
  for (const p of PEAKS) {
    const d = Math.hypot(x - p.x, z - p.z) / (p.s * 1.25);
    if (d < 1) peak = Math.max(peak, p.h * Math.pow(1 - d, 1.35));
  }
  const rg = ridged(x * 0.035, z * 0.035);
  const base = smoothstep(INNER, INNER + 40, r) * (6 + rg * 14);
  const h = base + peak * (0.62 + rg * 0.55) + (fbm(x * 0.14, z * 0.14, 3) - 0.5) * 3;
  const rim = smoothstep(INNER, INNER + 26, r) * (1 - smoothstep(OUTER - 20, OUTER, r));
  const front = 1 - 0.8 * smoothstep(20, 90, z); // open behind the camera
  return h * rim * front;
}

/** Polar ring of mountains with vertex colours for snow, rock and shadowed ice. */
function buildRange([around, rings]) {
  const positions = [], colors = [], indices = [];
  for (let j = 0; j <= rings; j++) {
    const r = INNER - 6 + (OUTER - INNER + 6) * (j / rings);
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * Math.PI * 2;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const h = mountainHeight(x, z);
      const y = r < INNER ? groundHeight(x, z) - 3 : h + groundHeight(x, z) * (1 - smoothstep(INNER, INNER + 25, r));
      positions.push(x, y, z);
    }
  }
  const row = around + 1;
  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < around; i++) {
      const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const n = geo.attributes.normal;
  const snow = new THREE.Color('#e4f0ff'), rock = new THREE.Color('#263857'), ice = new THREE.Color('#7fa4d4');
  const c = new THREE.Color();
  for (let i = 0; i < n.count; i++) {
    const x = positions[i * 3], y = positions[i * 3 + 1], z = positions[i * 3 + 2];
    const grain = fbm(x * 0.11, z * 0.11, 4);
    const snowAmount = smoothstep(0.46, 0.7, Math.abs(n.getY(i)) + (grain - 0.5) * 0.9 + Math.max(0, y - 18) * 0.009);
    c.copy(rock).lerp(snow, snowAmount).lerp(ice, smoothstep(0.45, 0.7, grain) * 0.35 * snowAmount);
    // lift the high snowfields so the peaks still read through the fog
    c.multiplyScalar(1 + snowAmount * smoothstep(14, 40, y) * 0.75);
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geo;
}

export default function Mountains({ preset }) {
  const geometry = useMemo(() => buildRange(preset.mountainSegments), [preset]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial vertexColors roughness={0.92} metalness={0.02} side={THREE.DoubleSide} />
    </mesh>
  );
}
