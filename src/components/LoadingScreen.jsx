export default function LoadingScreen({ done }) {
  return (
    <div className={done ? 'loading done' : 'loading'} role="status" aria-hidden={done}>
      <div className="flake">❄</div>
      <p>Gathering the snow</p>
      <div className="bar"><span /></div>
    </div>
  );
}
