import Aurora from './Aurora.jsx';
import Mountains from './Mountains.jsx';
import Terrain from './Terrain.jsx';
import PineForest from './PineForest.jsx';
import Cabin from './Cabin.jsx';
import FrozenLake from './FrozenLake.jsx';
import FlowerGarden from './FlowerGarden.jsx';
import Snowfall from './Snowfall.jsx';
import Mist from './Mist.jsx';

export default function WinterScene({ preset }) {
  return (
    <>
      <color attach="background" args={['#040a1a']} />
      <fog attach="fog" args={['#14284f', 55, 330]} />
      {/* moonlight */}
      <directionalLight position={[-40, 50, 25]} intensity={1.25} color="#b9d2ff" />
      <Aurora preset={preset} />
      <Mountains preset={preset} />
      <Terrain preset={preset} />
      <PineForest preset={preset} />
      <Cabin />
      <FrozenLake preset={preset} />
      <FlowerGarden />
      <Mist />
      <Snowfall preset={preset} />
    </>
  );
}
