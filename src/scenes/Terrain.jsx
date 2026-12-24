import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { fbm, groundHeight } from './terrain.js';

/** Snow-covered valley floor and shores around the lake. */
export default function Terrain({ preset }) {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(170, 170, preset.terrainSegments, preset.terrainSegments);
    geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    const colors = new Float32Array(p.count * 3);
    const a = new THREE.Color('#c9dcf5'), b = new THREE.Color('#8fadd8'), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, groundHeight(x, z));
      c.copy(a).lerp(b, Math.min(1, Math.max(0, (fbm(x * 0.09, z * 0.09) - 0.35) * 2.5)));
      c.toArray(colors, i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [preset]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial vertexColors roughness={0.85} />
    </mesh>
  );
}
