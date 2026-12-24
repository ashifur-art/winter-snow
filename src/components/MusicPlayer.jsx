import { useRef } from 'react';
import { Pause, Play, Repeat, SkipBack, SkipForward, Upload, Volume2, VolumeX, X } from 'lucide-react';

export default function MusicPlayer({ music }) {
  const input = useRef();
  return (
    <section className="group">
      <h3>Music</h3>
      <div className="track" aria-live="polite">
        <span className={music.playing ? 'eq on' : 'eq'} aria-hidden="true"><i /><i /><i /></span>
        <strong>{music.current.name}</strong>
      </div>

      <div className="row">
        <button className="icon" onClick={music.prev} aria-label="Previous track"><SkipBack size={16} /></button>
        <button className="icon primary" onClick={music.toggle} aria-label={music.playing ? 'Pause' : 'Play'}>
          {music.playing ? <Pause size={18} /> : <Play size={18} />}
        </button>
        <button className="icon" onClick={music.next} aria-label="Next track"><SkipForward size={16} /></button>
        <button className={music.loop ? 'icon on' : 'icon'} onClick={() => music.setLoop(!music.loop)} aria-pressed={music.loop} aria-label="Loop track">
          <Repeat size={16} />
        </button>
        <button className="icon" onClick={() => input.current.click()} aria-label="Upload audio files" title="Upload MP3, WAV or OGG">
          <Upload size={16} />
        </button>
        <input
          ref={input}
          type="file"
          accept=".mp3,.wav,.ogg,audio/mpeg,audio/wav,audio/ogg"
          multiple
          hidden
          onChange={(e) => {
            music.upload(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      <div className="row volume">
        <button className="icon" onClick={() => music.setMuted(!music.muted)} aria-label={music.muted ? 'Unmute' : 'Mute'}>
          {music.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
        <input type="range" min="0" max="1" step="0.01" value={music.volume} aria-label="Volume"
          onChange={(e) => { music.setVolume(Number(e.target.value)); music.setMuted(false); }} />
      </div>

      <ul className="tracks">
        {music.tracks.map((t, i) => (
          <li key={t.id}>
            <button className={i === music.index ? 'on' : ''} onClick={() => music.select(i)}>{t.name}</button>
            {t.local && <button className="remove" onClick={() => music.remove(t.id)} aria-label={`Remove ${t.name}`}><X size={14} /></button>}
          </li>
        ))}
      </ul>
      {music.error && <p className="error" role="alert">{music.error}</p>}
      <p className="hint">Uploaded files stay in this tab only and are gone after a refresh.</p>
    </section>
  );
}
