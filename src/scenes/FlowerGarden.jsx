import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { FLOWERS, MAX_FLOWERS } from '../animations/garden.js';
import { bloomState } from '../animations/bloom.js';
import { PETALS, createPetalGeometry, createStamenGeometry, posePetal } from './CrystalFlower.jsx';
import { parseShader } from '../shaders/parse.js';
import crystalSource from '../shaders/crystal.glsl?raw';
import particleSource from '../shaders/particles.glsl?raw';
import { mulberry32 } from './terrain.js';
import { softSprite } from './sprites.js';

const SPARKLES = 46, TRAIL = 22;
const matrix = new THREE.Matrix4();
const color = new THREE.Color();

function buildParticles() {
  const rand = mulberry32(9);
  const pos = [], from = [], seed = [], kind = [];
  FLOWERS.forEach((f, i) => {
    for (let n = 0; n < SPARKLES; n++) {
      pos.push(f.x, 0.2, f.z);
      from.push(f.scale, 0, 0);
      seed.push(rand(), rand(), rand(), i);
      kind.push(0);
    }
    if (!f.parent) return;
    for (let n = 0; n < TRAIL; n++) {
      pos.push(f.x, 0.8, f.z);
      from.push(f.parent.x, 0.8, f.parent.z);
      seed.push(n / TRAIL, rand(), rand(), i);
      kind.push(1);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aFrom', new THREE.Float32BufferAttribute(from, 3));
  geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 4));
  geo.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));
  return geo;
}

export default function FlowerGarden() {
  const size = useThree((s) => s.size);
  const viewport = useThree((s) => s.viewport);
  const petals = useRef(), cores = useRef(), stamens = useRef(), pads = useRef();
  const halos = useRef(), light = useRef();

  const assets = useMemo(() => {
    const petal = createPetalGeometry();
    const info = new THREE.InstancedBufferAttribute(new Float32Array(FLOWERS.length * PETALS.length * 3), 3);
    info.setUsage(THREE.DynamicDrawUsage);
    petal.setAttribute('aInfo', info);
    return {
      petal,
      info,
      stamen: createStamenGeometry(),
      crystal: new THREE.ShaderMaterial({
        ...parseShader(crystalSource),
        uniforms: { uTime: { value: 0 } },
        transparent: true,
        side: THREE.DoubleSide,
      }),
      particles: buildParticles(),
      sparkle: new THREE.ShaderMaterial({
        ...parseShader(particleSource),
        uniforms: {
          uTime: { value: 0 },
          uScale: { value: 1 },
          uBloom: { value: new Array(MAX_FLOWERS).fill(0) },
          uTravel: { value: new Array(MAX_FLOWERS).fill(0) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    };
  }, []);

  useEffect(
    () => () => [assets.petal, assets.stamen, assets.crystal, assets.particles, assets.sparkle].forEach((a) => a.dispose()),
    [assets],
  );

  useLayoutEffect(() => {
    petals.current.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const o = new THREE.Object3D();
    FLOWERS.forEach((f, i) => {
      o.position.set(f.x, 0.05, f.z);
      o.rotation.set(0, f.spin, 0);
      o.scale.setScalar(f.scale);
      o.updateMatrix();
      pads.current.setMatrixAt(i, o.matrix);
      o.position.y = 0.16;
      o.updateMatrix();
      stamens.current.setMatrixAt(i, o.matrix);
      o.position.y = 0.25;
      o.updateMatrix();
      cores.current.setMatrixAt(i, o.matrix);
      cores.current.setColorAt(i, color.setRGB(0.1, 0.2, 0.4));
      stamens.current.setColorAt(i, color);
    });
    [pads, stamens, cores].forEach((r) => (r.current.instanceMatrix.needsUpdate = true));
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const { open, travel } = bloomState;
    const info = assets.info.array;
    let n = 0;
    FLOWERS.forEach((f, i) => {
      const o = open[i];
      const glow = o * (0.85 + 0.15 * Math.sin(t * 1.4 + f.spin * 3));
      for (const petal of PETALS) {
        const k = posePetal(matrix, f, petal, o, t);
        petals.current.setMatrixAt(n, matrix);
        info[n * 3] = 0.12 + glow * 0.88;
        info[n * 3 + 1] = petal.ring;
        info[n * 3 + 2] = k;
        n++;
      }
      cores.current.setColorAt(i, color.setRGB(0.25 + glow * 2.6, 0.45 + glow * 1.9, 0.8 + glow * 2.2));
      stamens.current.setColorAt(i, color.setRGB(0.15 + glow * 2.2, 0.3 + glow * 1.5, 0.55 + glow * 1.4));
      const halo = halos.current.children[i];
      halo.material.opacity = 0.03 + glow * 0.13;
      halo.scale.setScalar(f.scale * (1.4 + glow * 2.4));
      assets.sparkle.uniforms.uBloom.value[i] = o;
      assets.sparkle.uniforms.uTravel.value[i] = travel[i];
    });
    petals.current.instanceMatrix.needsUpdate = true;
    assets.info.needsUpdate = true;
    cores.current.instanceColor.needsUpdate = true;
    stamens.current.instanceColor.needsUpdate = true;
    assets.crystal.uniforms.uTime.value = t;
    assets.sparkle.uniforms.uTime.value = t;
    assets.sparkle.uniforms.uScale.value = size.height * viewport.dpr;
    light.current.intensity = 3 + open[0] * 18;
  });

  return (
    <group>
      <instancedMesh ref={pads} args={[undefined, undefined, FLOWERS.length]}>
        <cylinderGeometry args={[0.95, 1.15, 0.08, 11]} />
        <meshStandardMaterial color="#6fa6d8" emissive="#0d3357" roughness={0.25} metalness={0.3} transparent opacity={0.7} />
      </instancedMesh>
      <instancedMesh ref={petals} args={[assets.petal, assets.crystal, FLOWERS.length * PETALS.length]} frustumCulled={false} />
      <instancedMesh ref={cores} args={[undefined, undefined, FLOWERS.length]}>
        <sphereGeometry args={[0.15, 16, 12]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={stamens} args={[assets.stamen, undefined, FLOWERS.length]}>
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <group ref={halos}>
        {FLOWERS.map((f, i) => (
          <sprite key={i} position={[f.x, 0.4 + f.scale * 0.35, f.z]}>
            <spriteMaterial map={softSprite()} color="#8a7cff" transparent depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
        ))}
      </group>
      <points geometry={assets.particles} material={assets.sparkle} frustumCulled={false} />
      <pointLight ref={light} position={[0, 2.6, 0]} color="#a9b8ff" distance={22} decay={1.6} />
    </group>
  );
}
