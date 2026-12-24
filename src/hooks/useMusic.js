import { useCallback, useEffect, useRef, useState } from 'react';

const asset = (file) => `${import.meta.env.BASE_URL}audio/${file}`;

export const DEFAULT_TRACKS = [
  { id: 'dawn', name: 'Frozen Dawn', src: asset('frozen-dawn.mp3') },
  { id: 'drift', name: 'Aurora Drift', src: asset('aurora-drift.mp3') },
  { id: 'garden', name: 'Crystal Garden', src: asset('crystal-garden.mp3') },
];

const ACCEPTED = /\.(mp3|wav|ogg)$/i;

/** One <audio> element. Playback only ever starts from a user gesture. */
export function useMusic() {
  const audioRef = useRef(null);
  const tracksRef = useRef(DEFAULT_TRACKS);
  const indexRef = useRef(0);
  const [tracks, setTracks] = useState(DEFAULT_TRACKS);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.6);
  const [muted, setMuted] = useState(false);
  const [loop, setLoop] = useState(true);
  const [error, setError] = useState('');

  const audio = useCallback(() => {
    if (!audioRef.current) {
      const a = new Audio();
      a.preload = 'none';
      a.loop = true;
      a.volume = 0.6;
      audioRef.current = a;
    }
    return audioRef.current;
  }, []);

  const play = useCallback(() => {
    const a = audio();
    if (!a.src) a.src = tracksRef.current[indexRef.current].src;
    setError('');
    a.play().catch((e) => {
      if (e.name !== 'AbortError') setError('This track could not be played.');
    });
  }, [audio]);

  const pause = useCallback(() => audio().pause(), [audio]);

  const select = useCallback(
    (i, autoplay = true) => {
      const list = tracksRef.current;
      const next = (i + list.length) % list.length;
      indexRef.current = next;
      setIndex(next);
      audio().src = list[next].src;
      if (autoplay) play();
    },
    [audio, play],
  );

  const upload = useCallback(
    (fileList) => {
      const files = Array.from(fileList || []);
      const good = files.filter((f) => ACCEPTED.test(f.name));
      if (!good.length) {
        if (files.length) setError('Choose an MP3, WAV or OGG file.');
        return;
      }
      const added = good.map((f) => {
        const src = URL.createObjectURL(f);
        return { id: src, src, name: f.name.replace(ACCEPTED, ''), local: true };
      });
      const first = tracksRef.current.length;
      tracksRef.current = [...tracksRef.current, ...added];
      setTracks(tracksRef.current);
      select(first);
    },
    [select],
  );

  const remove = useCallback(
    (id) => {
      const list = tracksRef.current;
      const i = list.findIndex((t) => t.id === id);
      if (i < 0 || !list[i].local) return;
      const wasCurrent = i === indexRef.current;
      const wasPlaying = !audio().paused;
      tracksRef.current = list.filter((t) => t.id !== id);
      setTracks(tracksRef.current);
      if (wasCurrent) select(0, wasPlaying);
      else if (i < indexRef.current) {
        indexRef.current -= 1;
        setIndex(indexRef.current);
      }
      URL.revokeObjectURL(list[i].src);
    },
    [audio, select],
  );

  useEffect(() => {
    const a = audio();
    a.volume = volume;
    a.muted = muted;
    a.loop = loop;
  }, [audio, volume, muted, loop]);

  useEffect(() => {
    const a = audio();
    const on = () => setPlaying(true);
    const off = () => setPlaying(false);
    const ended = () => select(indexRef.current + 1); // only fires when loop is off
    a.addEventListener('play', on);
    a.addEventListener('pause', off);
    a.addEventListener('ended', ended);
    return () => {
      a.removeEventListener('play', on);
      a.removeEventListener('pause', off);
      a.removeEventListener('ended', ended);
    };
  }, [audio, select]);

  // release the player and every uploaded object URL
  useEffect(
    () => () => {
      audioRef.current?.pause();
      tracksRef.current.filter((t) => t.local).forEach((t) => URL.revokeObjectURL(t.src));
    },
    [],
  );

  return {
    tracks, index, current: tracks[index], playing, volume, muted, loop, error,
    play, pause,
    toggle: () => (playing ? pause() : play()),
    next: () => select(indexRef.current + 1, playing),
    prev: () => select(indexRef.current - 1, playing),
    select, upload, remove, setVolume, setMuted, setLoop,
  };
}
