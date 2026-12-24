import { ArrowRight } from 'lucide-react';

export default function LandingScreen({ visible, onEnter }) {
  return (
    <main className={visible ? 'landing' : 'landing gone'} inert={!visible}>
      <p className="eyebrow">An interactive winter valley</p>
      <h1>Frost Bloom</h1>
      <p className="subtitle">Where Winter Comes Alive</p>
      <button className="enter glass" onClick={onEnter}>
        Enter the Winter <ArrowRight size={16} />
      </button>
      <p className="note">Sound begins when you enter</p>
    </main>
  );
}
