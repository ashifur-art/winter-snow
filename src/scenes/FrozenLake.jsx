import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { FLOWERS, MAX_FLOWERS } from '../animations/garden.js';
import { bloomState } from '../animations/bloom.js';
import { getSettings } from '../store.js';
import { LAKE } from './terrain.js';
import { parseShader } from '../shaders/parse.js';
import iceSource from '../shaders/ice.glsl?raw';

function createIce(resolution) {
  // slightly larger than the shoreline so the banks always overlap its edge
  const geometry = new THREE.CircleGeometry(1, 96);
  geometry.scale(LAKE.rx * 1.18, LAKE.rz * 1.18, 1);
  const shader = {
    name: 'IceShader',
    ...parseShader(iceSource),
    uniforms: {
      color: { value: new THREE.Color('#06183a') },
      tDiffuse: { value: null },
      textureMatrix: { value: new THREE.Matrix4() },
      uUseReflection: { value: resolution ? 1 : 0 },
      uTime: { value: 0 },
      uAurora: { value: 1 },
      uFlowers: { value: Array.from({ length: MAX_FLOWERS }, () => new THREE.Vector4(0, 0, 0, 1)) },
    },
  };

  let mesh;
  if (resolution) {
    mesh = new Reflector(geometry, {
      shader,
      color: '#06183a',
      textureWidth: resolution,
      textureHeight: resolution,
      clipBias: 0.003,
      multisample: 0,
    });
  } else {
    mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial(shader));
  }
  mesh.rotation.x = -Math.PI / 2;
  FLOWERS.forEach((f, i) => mesh.material.uniforms.uFlowers.value[i].set(f.x, f.z, 0, f.scale * 2.5));
  return mesh;
}

export default function FrozenLake({ preset }) {
  const ice = useMemo(() => createIce(preset.reflection), [preset.reflection]);

  useEffect(
    () => () => {
      ice.geometry.dispose();
      ice.material.dispose();
      ice.getRenderTarget?.().dispose();
    },
    [ice],
  );

  useFrame(({ clock }) => {
    const u = ice.material.uniforms;
    u.uTime.value = clock.elapsedTime;
    u.uAurora.value = getSettings().aurora;
    bloomState.open.forEach((o, i) => (u.uFlowers.value[i].z = o));
  });

  return <primitive object={ice} />;
}
