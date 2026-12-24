import { useMemo } from 'react';
import { useSettings } from '../store.js';

export const QUALITY_PRESETS = {
  low: {
    name: 'low', dpr: [0.75, 1], snow: 1600, trees: 260, reflection: 0,
    post: false, terrainSegments: 110, mountainSegments: [200, 46], auroraLayers: 2,
  },
  medium: {
    name: 'medium', dpr: [1, 1.5], snow: 4200, trees: 480, reflection: 512,
    post: true, terrainSegments: 160, mountainSegments: [300, 70], auroraLayers: 3,
  },
  high: {
    name: 'high', dpr: [1, 2], snow: 8500, trees: 720, reflection: 1024,
    post: true, terrainSegments: 220, mountainSegments: [420, 96], auroraLayers: 4,
  },
};

/** Rough one-off capability guess from hardware hints and the GPU name. */
export function detectTier() {
  if (typeof window === 'undefined') return 'medium';
  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 4; // Chromium only
  const mobile = /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent);
  let gpu = '';
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    const info = gl?.getExtension('WEBGL_debug_renderer_info');
    gpu = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    /* ignore: fall through to the hardware hints */
  }
  if (/swiftshader|llvmpipe|software/i.test(gpu)) return 'low';
  if (cores <= 4 || memory <= 3) return 'low';
  if (mobile || cores < 8 || memory < 8 || /Intel.*(HD|UHD)/i.test(gpu)) return 'medium';
  return 'high';
}

export function useDeviceQuality() {
  const choice = useSettings((s) => s.quality);
  const detected = useMemo(detectTier, []);
  return { preset: QUALITY_PRESETS[choice === 'auto' ? detected : choice], detected };
}
