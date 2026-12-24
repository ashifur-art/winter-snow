/**
 * Tiny external store. React components subscribe with useSettings(selector);
 * the render loop reads getSettings() directly so sliders never re-render the 3D tree.
 */
import { useSyncExternalStore } from 'react';

let state = {
  entered: false,          // "Enter the Winter" pressed
  snow: 0.7,               // 0..1
  aurora: 0.85,            // 0..1.5
  cameraMode: 'cinematic', // 'cinematic' | 'still' | 'free'
  tourId: 0,               // bump to replay the camera tour
  quality: 'auto',         // 'auto' | 'low' | 'medium' | 'high'
  bloom: 'idle',           // 'idle' | 'playing' | 'paused' | 'done'
};

const listeners = new Set();

export const getSettings = () => state;

export function setSettings(patch) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useSettings(selector) {
  return useSyncExternalStore(subscribe, () => selector(state));
}
