import { useCallback, useState } from 'react';
import Experience from './Experience.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import LoadingScreen from './components/LoadingScreen.jsx';
import LandingScreen from './components/LandingScreen.jsx';
import ControlPanel from './components/ControlPanel.jsx';
import { useMusic } from './hooks/useMusic.js';
import { useDeviceQuality } from './hooks/useDeviceQuality.js';
import { setSettings, useSettings } from './store.js';
import { bloom } from './animations/bloom.js';

export default function App() {
  const [ready, setReady] = useState(false);
  const entered = useSettings((s) => s.entered);
  const music = useMusic();
  const { preset, detected } = useDeviceQuality();
  const onReady = useCallback(() => setReady(true), []);

  const enter = () => {
    music.play(); // inside the click, so autoplay rules are satisfied
    setSettings({ entered: true });
    bloom.start(14); // as the camera approaches the lake
  };

  return (
    <ErrorBoundary>
      <Experience preset={preset} onReady={onReady} />
      <LandingScreen visible={ready && !entered} onEnter={enter} />
      {entered && (
        <>
          <header className="brand">Frost Bloom</header>
          <ControlPanel music={music} detected={detected} />
        </>
      )}
      <LoadingScreen done={ready} />
    </ErrorBoundary>
  );
}
