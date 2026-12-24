import { useState } from 'react';
import { Flower2, Pause, Play, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import MusicPlayer from './MusicPlayer.jsx';
import { setSettings, useSettings } from '../store.js';
import { bloom } from '../animations/bloom.js';

function Slider({ label, value, max, onChange }) {
  return (
    <label className="slider">
      <span>{label}<em>{Math.round(value * 100)}%</em></span>
      <input type="range" min="0" max={max} step="0.01" value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

function Segmented({ label, options, value, onChange }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([id, text]) => (
        <button key={id} className={value === id ? 'on' : ''} aria-pressed={value === id} onClick={() => onChange(id)}>{text}</button>
      ))}
    </div>
  );
}

export default function ControlPanel({ music, detected }) {
  const [open, setOpen] = useState(false);
  const snow = useSettings((s) => s.snow);
  const aurora = useSettings((s) => s.aurora);
  const cameraMode = useSettings((s) => s.cameraMode);
  const quality = useSettings((s) => s.quality);
  const status = useSettings((s) => s.bloom);

  return (
    <>
      <button className="panel-toggle glass" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Controls">
        {open ? <X size={20} /> : <SlidersHorizontal size={20} />}
      </button>
      <aside className={open ? 'panel glass open' : 'panel glass'} inert={!open}>
        <MusicPlayer music={music} />

        <section className="group">
          <h3>Atmosphere</h3>
          <Slider label="Snowfall" value={snow} max={1} onChange={(v) => setSettings({ snow: v })} />
          <Slider label="Aurora" value={aurora} max={1.5} onChange={(v) => setSettings({ aurora: v })} />
        </section>

        <section className="group">
          <h3><Flower2 size={13} /> Bloom</h3>
          <div className="row">
            <button className="pill" onClick={() => bloom.toggle()}>
              {status === 'playing' ? <><Pause size={14} /> Pause</> : <><Play size={14} /> Play</>}
            </button>
            <button className="pill" onClick={() => bloom.replay()}><RotateCcw size={14} /> Replay</button>
            <button className="pill" onClick={() => bloom.close()}>Close</button>
          </div>
        </section>

        <section className="group">
          <h3>Camera</h3>
          <Segmented label="Camera movement" value={cameraMode} onChange={(v) => setSettings({ cameraMode: v })}
            options={[['cinematic', 'Cinematic'], ['still', 'Still'], ['free', 'Free look']]} />
          <button className="pill wide" onClick={() => setSettings({ cameraMode: 'cinematic', tourId: Date.now() })}>
            <RotateCcw size={14} /> Replay the tour
          </button>
        </section>

        <section className="group">
          <h3>Quality</h3>
          <Segmented label="Quality" value={quality} onChange={(v) => setSettings({ quality: v })}
            options={[['auto', 'Auto'], ['low', 'Low'], ['medium', 'Med'], ['high', 'High']]} />
          {quality === 'auto' && <p className="hint">Auto picked {detected} for this device.</p>}
        </section>
      </aside>
    </>
  );
}
