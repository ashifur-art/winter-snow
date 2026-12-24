import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import WinterScene from './scenes/WinterScene.jsx';
import CameraRig from './scenes/CameraRig.jsx';

/** Tells the loading screen once shaders have compiled and frames are flowing. */
function Ready({ onReady }) {
  const frames = useRef(0);
  useFrame(() => {
    if (++frames.current === 4) onReady();
  });
  return null;
}

export default function Experience({ preset, onReady }) {
  return (
    <Canvas
      className="experience"
      dpr={preset.dpr}
      camera={{ position: [0, 17, 64], fov: 46, near: 0.5, far: 600 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
    >
      <WinterScene preset={preset} />
      <CameraRig />
      <Ready onReady={onReady} />
      {preset.post && (
        <EffectComposer multisampling={preset.name === 'high' ? 4 : 0}>
          <Bloom mipmapBlur intensity={0.65} luminanceThreshold={0.8} luminanceSmoothing={0.2} />
          <Vignette offset={0.22} darkness={0.62} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
