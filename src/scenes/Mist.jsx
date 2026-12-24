import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { softSprite } from './sprites.js';
import { mulberry32 } from './terrain.js';

const rand = mulberry32(31);
const PUFFS = Array.from({ length: 26 }, (_, i) => {
  const a = (i / 26) * Math.PI * 2;
  const r = 52 + rand() * 40;
  return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 3 + rand() * 4, s: 26 + rand() * 30 };
});

/** Low drifting mist banks between the forest and the mountains. */
export default function Mist() {
  const group = useRef();
  useFrame(({ clock }) => {
    group.current.children.forEach((c, i) => {
      c.position.x = PUFFS[i].x + Math.sin(clock.elapsedTime * 0.05 + i) * 5;
    });
  });
  return (
    <group ref={group}>
      {PUFFS.map((p, i) => (
        <sprite key={i} position={[p.x, p.y, p.z]} scale={[p.s, p.s * 0.32, 1]}>
          <spriteMaterial map={softSprite()} color="#6e95cf" transparent opacity={0.13} depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
}
