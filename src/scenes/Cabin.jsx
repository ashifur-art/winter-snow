import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { CABIN, groundHeight, mulberry32 } from './terrain.js';
import { softSprite } from './sprites.js';

const W = 5.6, D = 4.4, H = 2.7, LOG = 0.17;
const PITCH = 0.66;
const ROOF_RISE = Math.tan(PITCH) * (D / 2);

const WOODS = ['#5a3521', '#4a2a19', '#68402a'];
const snowProps = { color: '#e8f3ff', roughness: 0.8, emissive: '#1b2c4a', emissiveIntensity: 0.25 };

function Logs() {
  const logs = useMemo(() => {
    const rand = mulberry32(5);
    const list = [];
    const rows = Math.floor(H / (LOG * 2));
    for (let i = 0; i < rows; i++) {
      const y = LOG + i * LOG * 2;
      const tone = () => WOODS[Math.floor(rand() * WOODS.length)];
      for (const s of [-1, 1]) {
        list.push({ key: `f${i}${s}`, pos: [0, y, (s * D) / 2], rot: [0, 0, Math.PI / 2], len: W + 0.45, color: tone() });
        list.push({ key: `s${i}${s}`, pos: [(s * W) / 2, y + LOG * 0.5, 0], rot: [Math.PI / 2, 0, 0], len: D + 0.45, color: tone() });
      }
    }
    return list;
  }, []);
  return logs.map((l) => (
    <mesh key={l.key} position={l.pos} rotation={l.rot}>
      <cylinderGeometry args={[LOG * 1.08, LOG * 1.08, l.len, 8]} />
      <meshStandardMaterial color={l.color} roughness={0.85} />
    </mesh>
  ));
}

function Window({ position, rotation = [0, 0, 0], size = [0.95, 0.95] }) {
  const [w, h] = size;
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color={[3.2, 1.6, 0.45]} toneMapped={false} />
      </mesh>
      {[
        [0, h / 2, w + 0.18, 0.1], [0, -h / 2, w + 0.18, 0.1], [-w / 2, 0, 0.1, h], [w / 2, 0, 0.1, h],
        [0, 0, 0.05, h], [0, 0, w, 0.05],
      ].map(([x, y, bw, bh], i) => (
        <mesh key={i} position={[x, y, 0.04]}>
          <boxGeometry args={[bw, bh, 0.08]} />
          <meshStandardMaterial color="#2b180f" roughness={0.8} />
        </mesh>
      ))}
      <RoundedBox args={[w + 0.3, 0.14, 0.24]} radius={0.06} position={[0, -h / 2 - 0.08, 0.08]}>
        <meshStandardMaterial {...snowProps} />
      </RoundedBox>
      <sprite position={[0, 0, 0.3]} scale={[w * 2.6, h * 2.6, 1]}>
        <spriteMaterial map={softSprite()} color="#ff9a3c" transparent opacity={0.32} blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
    </group>
  );
}

function Gable({ x }) {
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-D / 2, 0);
    s.lineTo(D / 2, 0);
    s.lineTo(0, ROOF_RISE);
    s.closePath();
    return s;
  }, []);
  return (
    <mesh position={[x, H - 0.05, 0]} rotation={[0, Math.PI / 2, 0]}>
      <shapeGeometry args={[shape]} />
      <meshStandardMaterial color="#4a2a19" roughness={0.85} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Roof() {
  const slope = (D / 2 + 0.6) / Math.cos(PITCH);
  return [-1, 1].map((s) => (
    <group key={s} position={[0, H + ROOF_RISE, 0]} rotation={[s * PITCH, 0, 0]}>
      <mesh position={[0, 0, (s * slope) / 2]}>
        <boxGeometry args={[W + 1.1, 0.16, slope]} />
        <meshStandardMaterial color="#2e1b12" roughness={0.9} />
      </mesh>
      <RoundedBox args={[W + 1.2, 0.34, slope + 0.06]} radius={0.15} smoothness={3} position={[0, 0.23, (s * slope) / 2]}>
        <meshStandardMaterial {...snowProps} />
      </RoundedBox>
    </group>
  ));
}

function ChimneySmoke() {
  const ref = useRef();
  useFrame(({ clock }) => {
    ref.current.children.forEach((puff, i) => {
      const t = (clock.elapsedTime * 0.11 + i / 7) % 1;
      puff.position.set(Math.sin(t * 5 + i) * 0.3 + t * 1.6, t * 4.2, 0);
      puff.scale.setScalar(0.5 + t * 2);
      puff.material.opacity = 0.2 * Math.sin(Math.PI * t);
    });
  });
  return (
    <group ref={ref} position={[1.7, H + ROOF_RISE + 0.9, -0.7]}>
      {Array.from({ length: 7 }, (_, i) => (
        <sprite key={i}>
          <spriteMaterial map={softSprite()} color="#9db4d8" transparent depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
}

export default function Cabin() {
  const light = useRef();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    light.current.intensity = 34 + Math.sin(t * 7) * 1.5 + Math.sin(t * 13.7) * 1.2;
  });
  const y = groundHeight(CABIN.x, CABIN.z) - 0.05;
  return (
    <group position={[CABIN.x, y, CABIN.z]} rotation={[0, 0.78, 0]} scale={1.3}>
      <Logs />
      <Gable x={-W / 2} />
      <Gable x={W / 2} />
      <Roof />
      {/* chimney */}
      <mesh position={[1.7, H + ROOF_RISE * 0.72, -0.7]}>
        <boxGeometry args={[0.65, 1.9, 0.65]} />
        <meshStandardMaterial color="#3d3a42" roughness={1} />
      </mesh>
      <RoundedBox args={[0.8, 0.2, 0.8]} radius={0.08} position={[1.7, H + ROOF_RISE * 0.72 + 1, -0.7]}>
        <meshStandardMaterial {...snowProps} />
      </RoundedBox>
      <ChimneySmoke />
      {/* door */}
      <mesh position={[0, 1.05, D / 2 + LOG + 0.02]}>
        <boxGeometry args={[1.05, 2.05, 0.12]} />
        <meshStandardMaterial color="#27150c" roughness={0.7} />
      </mesh>
      <mesh position={[0.32, 1, D / 2 + LOG + 0.12]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshStandardMaterial color="#e0b060" metalness={0.8} roughness={0.3} />
      </mesh>
      <Window position={[-1.7, 1.4, D / 2 + LOG + 0.04]} />
      <Window position={[1.7, 1.4, D / 2 + LOG + 0.04]} />
      <Window position={[W / 2 + LOG + 0.04, 1.4, 0]} rotation={[0, Math.PI / 2, 0]} />
      <Window position={[W / 2 + 0.06, H + 0.45, 0]} rotation={[0, Math.PI / 2, 0]} size={[0.6, 0.55]} />
      {/* porch */}
      <mesh position={[0, 0.08, D / 2 + 0.95]}>
        <boxGeometry args={[W, 0.18, 1.5]} />
        <meshStandardMaterial color="#3a2417" roughness={0.9} />
      </mesh>
      {[-W / 2 + 0.2, -0.85, 0.85, W / 2 - 0.2].map((x) => (
        <mesh key={x} position={[x, 1.15, D / 2 + 1.55]}>
          <cylinderGeometry args={[0.09, 0.09, 2.2, 8]} />
          <meshStandardMaterial color="#4a2a19" roughness={0.85} />
        </mesh>
      ))}
      <RoundedBox args={[W + 0.6, 0.26, 1.7]} radius={0.1} position={[0, 2.35, D / 2 + 0.95]} rotation={[0.16, 0, 0]}>
        <meshStandardMaterial {...snowProps} />
      </RoundedBox>
      {/* snow drifts */}
      {[[-3, 0, 1.6, 1.1], [3.1, 0, -1.2, 1.4], [-2.4, 0, -2.3, 1.2], [3.2, 0, 2.6, 0.8]].map(([x, yy, z, s], i) => (
        <mesh key={i} position={[x, yy, z]} scale={[s * 1.4, s * 0.45, s]}>
          <sphereGeometry args={[1, 16, 10]} />
          <meshStandardMaterial {...snowProps} />
        </mesh>
      ))}
      <pointLight ref={light} position={[0, 1.6, D / 2 + 1.6]} color="#ff9440" distance={17} decay={1.7} />
    </group>
  );
}
