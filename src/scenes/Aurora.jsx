import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSettings } from '../store.js';
import { parseShader } from '../shaders/parse.js';
import auroraSource from '../shaders/aurora.glsl?raw';

const green = new THREE.Color('#2fe0a0');
const violet = new THREE.Color('#6b6cff');

/** Sky dome with stars and aurora, plus the coloured light it casts on the land. */
export default function Aurora({ preset }) {
  const dome = useRef(), glow = useRef(), hemi = useRef();
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        ...parseShader(auroraSource),
        uniforms: { uTime: { value: 0 }, uIntensity: { value: 1 }, uLayers: { value: 3 } },
        side: THREE.BackSide,
        depthWrite: false,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);

  useFrame(({ clock, camera }) => {
    const t = clock.elapsedTime;
    const { aurora } = getSettings();
    material.uniforms.uTime.value = t;
    material.uniforms.uIntensity.value = aurora;
    material.uniforms.uLayers.value = preset.auroraLayers;
    dome.current.position.copy(camera.position);
    const k = 0.5 + 0.5 * Math.sin(t * 0.17);
    glow.current.color.copy(green).lerp(violet, k);
    glow.current.intensity = 0.75 * aurora;
    hemi.current.color.set('#6f9fe8').lerp(glow.current.color, 0.22 * aurora);
  });

  return (
    <>
      <mesh ref={dome} material={material} renderOrder={-1} frustumCulled={false}>
        <sphereGeometry args={[420, 48, 32]} />
      </mesh>
      <directionalLight ref={glow} position={[10, 40, -80]} />
      <hemisphereLight ref={hemi} groundColor="#0a1230" intensity={0.75} />
    </>
  );
}
