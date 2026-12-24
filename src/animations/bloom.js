/** One GSAP timeline drives every flower, so play / pause / replay stay in sync. */
import gsap from 'gsap';
import { FLOWERS } from './garden.js';
import { getSettings, setSettings } from '../store.js';

export const bloomState = {
  open: FLOWERS.map(() => 0),
  travel: FLOWERS.map(() => 0),
};

const TRAVEL = 1.2;
let timeline;

function build() {
  const tl = gsap.timeline({ paused: true, onComplete: () => setSettings({ bloom: 'done' }) });
  FLOWERS.forEach((f, i) => {
    const at = f.delay + TRAVEL;
    if (f.parent) tl.to(bloomState.travel, { [i]: 1, duration: TRAVEL, ease: 'sine.inOut' }, at - TRAVEL);
    tl.to(bloomState.open, { [i]: 1, duration: i === 0 ? 4.5 : 3.4, ease: 'power1.inOut' }, f.parent ? at : 0.2);
  });
  return tl;
}

const get = () => (timeline ??= build());

export const bloom = {
  start(delay = 0) {
    const tl = get();
    tl.pause(0);
    gsap.killTweensOf(tl);
    this.pending?.kill();
    this.pending = gsap.delayedCall(delay, () => tl.timeScale(1).play(0));
    setSettings({ bloom: 'playing' });
  },
  toggle() {
    const tl = get();
    this.pending?.kill();
    if (getSettings().bloom === 'playing') {
      tl.pause();
      setSettings({ bloom: 'paused' });
    } else {
      if (tl.progress() >= 1 || tl.reversed()) tl.restart();
      else tl.timeScale(1).play();
      setSettings({ bloom: 'playing' });
    }
  },
  replay() {
    this.pending?.kill();
    get().timeScale(1).restart();
    setSettings({ bloom: 'playing' });
  },
  close() {
    this.pending?.kill();
    get().timeScale(5).reverse();
    setSettings({ bloom: 'idle' });
  },
};
