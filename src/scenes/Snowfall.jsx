import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getSettings } from '../store.js';
import { mulberry32 } from './terrain.js';

// GPU snow: the box wraps around the camera, so flakes never run out.
const vertexShader = /* glsl */ `
uniform float uTime, uSpeed, uSize, uScale, uWind;
uniform vec3 uBox;
attribute float aSeed;
varying float vAlpha;
varying float vSpin;
void main() {
  vec3 p = position * uBox;
  float speed = uSpeed * (0.7 + aSeed * 0.6);
  p.y -= uTime * speed;
  p.x += uTime * uWind * (0.6 + aSeed * 0.8) + sin(uTime * 0.7 + aSeed * 40.0) * 0.7;
  p.z += cos(uTime * 0.5 + aSeed * 23.0) * 0.6;
  p = mod(p - cameraPosition + uBox * 0.5, uBox) - uBox * 0.5 + cameraPosition;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float depth = -mv.z;
  gl_PointSize = clamp(uSize * (0.6 + aSeed * 0.8) * uScale / depth, 0.0, 48.0);
  vAlpha = smoothstep(1.5, 5.0, depth) * (1.0 - smoothstep(uBox.z * 0.3, uBox.z * 0.5, depth));
  vSpin = aSeed * 6.28 + uTime * (aSeed - 0.5);
}`;

const fragmentShader = /* glsl */ `
uniform float uCrystal, uOpacity;
varying float vAlpha;
varying float vSpin;
void main() {
  vec2 p = (gl_PointCoord - 0.5) * 2.0;
  float r = length(p);
  float shape = 1.0 - smoothstep(0.15, 1.0, r);
  if (uCrystal > 0.5) {
    float a = atan(p.y, p.x) + vSpin;
    float arms = pow(abs(cos(a * 3.0)), 14.0) * (1.0 - smoothstep(0.5, 1.0, r));
    shape = max(arms, 1.0 - smoothstep(0.0, 0.5, r));
  }
  float alpha = shape * vAlpha * uOpacity;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(0.88, 0.94, 1.0, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const LAYERS = [
  { share: 0.68, size: 0.09, speed: 1.0, box: [130, 44, 150], crystal: 0, opacity: 0.6 },
  { share: 0.29, size: 0.14, speed: 1.8, box: [70, 30, 80], crystal: 0, opacity: 0.8 },
  { share: 0.03, size: 0.3, speed: 2.4, box: [44, 22, 50], crystal: 1, opacity: 0.85 },
];

export default function Snowfall({ preset }) {
  const size = useThree((s) => s.size);
  const viewport = useThree((s) => s.viewport);

  const layers = useMemo(
    () =>
      LAYERS.map((layer, i) => {
        const rand = mulberry32(100 + i);
        const count = Math.round(preset.snow * layer.share);
        const pos = new Float32Array(count * 3).map(rand);
        const seed = new Float32Array(count).map(rand);
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
        const material = new THREE.ShaderMaterial({
          vertexShader,
          fragmentShader,
          transparent: true,
          depthWrite: false,
          uniforms: {
            uTime: { value: 0 }, uScale: { value: 1 }, uWind: { value: 0.5 },
            uSpeed: { value: layer.speed }, uSize: { value: layer.size },
            uBox: { value: new THREE.Vector3(...layer.box) },
            uCrystal: { value: layer.crystal }, uOpacity: { value: layer.opacity },
          },
        });
        return { geometry, material, count };
      }),
    [preset],
  );

  useEffect(() => () => layers.forEach((l) => { l.geometry.dispose(); l.material.dispose(); }), [layers]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const { snow } = getSettings();
    layers.forEach((l) => {
      l.geometry.setDrawRange(0, Math.floor(l.count * snow));
      l.material.uniforms.uTime.value = t;
      l.material.uniforms.uWind.value = 0.55;
      l.material.uniforms.uScale.value = size.height * viewport.dpr;
    });
  });

  return layers.map((l, i) => <points key={i} geometry={l.geometry} material={l.material} frustumCulled={false} />);
}
