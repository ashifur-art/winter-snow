import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { VIEWS, createTour } from '../animations/camera.js';
import { useSettings } from '../store.js';

const target = new THREE.Vector3();
const offset = new THREE.Vector3();

export default function CameraRig() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const entered = useSettings((s) => s.entered);
  const mode = useSettings((s) => s.cameraMode);
  const tourId = useSettings((s) => s.tourId);
  const rig = useRef({ ...VIEWS.landing });
  const tour = useRef(null);
  const sway = useRef(1);
  const controls = useRef();
  const freeTarget = useRef(new THREE.Vector3());
  const wasFree = useRef(false);

  // portrait screens need a wider lens to keep the valley in frame
  useEffect(() => {
    const aspect = size.width / size.height;
    camera.fov = aspect < 0.7 ? 68 : aspect < 1 ? 60 : 46;
    camera.updateProjectionMatrix();
  }, [camera, size]);

  useEffect(() => {
    if (!entered) return undefined;
    tour.current = createTour(rig.current);
    return () => tour.current.kill();
  }, [entered, tourId]);

  useEffect(() => {
    let blend;
    const resume = () => mode === 'cinematic' && tour.current?.resume();
    if (mode !== 'cinematic') tour.current?.pause();

    if (mode === 'free') {
      freeTarget.current.set(rig.current.tx, rig.current.ty, rig.current.tz);
      wasFree.current = true;
    } else if (wasFree.current) {
      // glide from wherever the visitor left the camera back to the saved shot
      wasFree.current = false;
      const back = { ...rig.current };
      const t = freeTarget.current;
      const k = size.width < size.height ? 1 / 1.12 : 1;
      Object.assign(rig.current, {
        tx: t.x, ty: t.y, tz: t.z,
        px: t.x + (camera.position.x - t.x) * k,
        py: t.y + (camera.position.y - t.y) * k,
        pz: t.z + (camera.position.z - t.z) * k,
      });
      tour.current?.pause();
      blend = gsap.to(rig.current, { ...back, duration: 2.5, ease: 'sine.inOut', onComplete: resume });
    } else resume();

    const fade = gsap.to(sway, { current: mode === 'cinematic' ? 1 : 0, duration: 1.5 });
    return () => {
      blend?.kill();
      fade.kill();
    };
    // size is read once per mode change on purpose
  }, [camera, mode, tourId, entered]);

  useFrame(({ clock }) => {
    if (mode === 'free') {
      if (controls.current) freeTarget.current.copy(controls.current.target);
      return;
    }
    const r = rig.current;
    const t = clock.elapsedTime;
    const s = sway.current;
    target.set(r.tx, r.ty, r.tz);
    offset.set(r.px, r.py, r.pz).sub(target);
    if (size.width < size.height) offset.multiplyScalar(1.12);
    camera.position.copy(target).add(offset);
    camera.position.x += Math.sin(t * 0.13) * 1.1 * s;
    camera.position.y += Math.sin(t * 0.21) * 0.35 * s;
    camera.lookAt(target);
  });

  return mode === 'free' ? (
    <OrbitControls
      ref={controls}
      enablePan={false}
      enableDamping
      minDistance={10}
      maxDistance={68}
      minPolarAngle={0.6}
      maxPolarAngle={1.52}
      target={[rig.current.tx, rig.current.ty, rig.current.tz]}
    />
  ) : null;
}
