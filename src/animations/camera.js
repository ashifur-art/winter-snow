/** Camera keyframes: a wide reveal, a glide to the lake, then the flower garden. */
import gsap from 'gsap';

export const VIEWS = {
  landing: { px: 0, py: 17, pz: 64, tx: 0, ty: 13, tz: -30 },
  valley: { px: -17, py: 14, pz: 49, tx: -5, ty: 8, tz: -30 },
  lake: { px: 15, py: 9, pz: 34, tx: -3, ty: 2, tz: -6 },
  garden: { px: 2, py: 5.6, pz: 19, tx: 0, ty: 1.6, tz: -3 },
  cabin: { px: 3, py: 6.5, pz: 17, tx: -17, ty: 3.5, tz: -10 },
  rest: { px: 0, py: 9.5, pz: 33, tx: 0, ty: 4.5, tz: -10 },
};

export function createTour(rig) {
  const ease = 'sine.inOut';
  return gsap
    .timeline()
    .to(rig, { ...VIEWS.valley, duration: 8, ease })
    .to(rig, { ...VIEWS.lake, duration: 8, ease })
    .to(rig, { ...VIEWS.garden, duration: 8, ease })
    .to(rig, { ...VIEWS.cabin, duration: 9, ease }, '+=2')
    .to(rig, { ...VIEWS.rest, duration: 10, ease }, '+=2');
}
